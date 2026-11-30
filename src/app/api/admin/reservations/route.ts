import { NextResponse } from "next/server";
import { BookingSource, ReservationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { expireStalePendingReservations, hasDateOverlap } from "@/lib/ical/availability";
import { formatDateToIso, parseIsoDateToUtc } from "@/lib/pricing";
import { generateReservationCode, manualBlockSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error: "DATABASE_URL não configurada.",
          reservations: [],
          syncLogs: [],
        },
        { status: 503 }
      );
    }

    await expireStalePendingReservations();

    const [reservations, syncLogs] = await Promise.all([
      prisma.reservation.findMany({
        orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
        take: 200,
      }),
      prisma.syncLog.findMany({
        orderBy: { syncedAt: "desc" },
        take: 20,
      }),
    ]);

    return NextResponse.json({
      reservations: reservations.map((r) => ({
        id: r.id,
        code: r.code,
        startDate: formatDateToIso(r.startDate),
        endDate: formatDateToIso(r.endDate),
        source: r.source,
        status: r.status,
        guestName: r.guestName,
        guestEmail: r.guestEmail,
        guestPhone: r.guestPhone,
        guestCpf: r.guestCpf,
        guestsCount: r.guestsCount,
        nightsCount: r.nightsCount,
        totalAmount: Number(r.totalAmount),
        paymentProvider: r.paymentProvider,
        paymentMethod: r.paymentMethod,
        paymentId: r.paymentId,
        expiresAt: r.expiresAt?.toISOString() || null,
        notes: r.notes,
        createdAt: r.createdAt.toISOString(),
      })),
      syncLogs: syncLogs.map((l) => ({
        id: l.id,
        source: l.source,
        status: l.status,
        eventsFound: l.eventsFound,
        eventsUpserted: l.eventsUpserted,
        eventsRemoved: l.eventsRemoved,
        message: l.message,
        syncedAt: l.syncedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("[GET /api/admin/reservations] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao carregar painel administrativo." },
      { status: 500 }
    );
  }
}

/**
 * Cria um bloqueio manual de datas (`MANUAL_BLOCK`), que é exportado automaticamente
 * no feed iCal para bloquear o período também no Airbnb e na Booking.com.
 */
export async function POST(request: Request) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "DATABASE_URL não configurada." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = manualBlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { startDate: startIso, endDate: endIso, reason, notes } = parsed.data;
    const startDate = parseIsoDateToUtc(startIso);
    const endDate = parseIsoDateToUtc(endIso);

    if (endDate.getTime() <= startDate.getTime()) {
      return NextResponse.json(
        { error: "A data final deve ser posterior à data inicial." },
        { status: 400 }
      );
    }

    await expireStalePendingReservations();
    const conflict = await hasDateOverlap(startIso, endIso);
    if (conflict) {
      return NextResponse.json(
        {
          error:
            "Já existe uma reserva ou bloqueio ativo nesse período. Cancele ou ajuste o conflito antes.",
        },
        { status: 409 }
      );
    }

    const nightsCount = Math.round(
      (endDate.getTime() - startDate.getTime()) / 86400000
    );

    const created = await prisma.reservation.create({
      data: {
        code: generateReservationCode(),
        startDate,
        endDate,
        nightsCount,
        source: BookingSource.MANUAL_BLOCK,
        status: ReservationStatus.CONFIRMED,
        guestName: reason,
        guestsCount: 1,
        notes: notes || null,
      },
    });

    revalidatePath("/api/ical/export");
    revalidatePath("/api/ical/export.ics");
    revalidatePath("/api/availability");

    return NextResponse.json({ ok: true, id: created.id, code: created.code }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/reservations] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao criar bloqueio manual." },
      { status: 500 }
    );
  }
}
