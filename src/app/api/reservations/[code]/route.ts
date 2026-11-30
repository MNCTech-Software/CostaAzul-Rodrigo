import { NextResponse } from "next/server";
import { ReservationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { formatDateToIso } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Banco de dados não configurado." },
        { status: 503 }
      );
    }

    const { code } = await context.params;
    const reservation = await prisma.reservation.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reserva não encontrada." },
        { status: 404 }
      );
    }

    // Expira sob demanda se já passou dos 30 minutos
    let currentStatus = reservation.status;
    if (
      currentStatus === ReservationStatus.PENDING_PAYMENT &&
      reservation.expiresAt &&
      reservation.expiresAt.getTime() <= Date.now()
    ) {
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: { status: ReservationStatus.EXPIRED },
      });
      currentStatus = ReservationStatus.EXPIRED;
    }

    return NextResponse.json({
      reservation: {
        code: reservation.code,
        status: currentStatus,
        source: reservation.source,
        startDate: formatDateToIso(reservation.startDate),
        endDate: formatDateToIso(reservation.endDate),
        nightsCount: reservation.nightsCount,
        guestsCount: reservation.guestsCount,
        guestName: reservation.guestName,
        subtotalAmount: Number(reservation.subtotalAmount),
        cleaningFee: Number(reservation.cleaningFee),
        discountAmount: Number(reservation.discountAmount),
        totalAmount: Number(reservation.totalAmount),
        paymentProvider: reservation.paymentProvider,
        paymentMethod: reservation.paymentMethod,
        paymentUrl: reservation.paymentUrl,
        pixQrCode: reservation.pixQrCode,
        pixQrCodeBase64: reservation.pixQrCodeBase64,
        expiresAt: reservation.expiresAt?.toISOString() || null,
        createdAt: reservation.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("[GET /api/reservations/[code]] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao consultar reserva." },
      { status: 500 }
    );
  }
}

/**
 * Permite simular a aprovação instantânea APENAS quando o pagamento foi gerado
 * pelo adapter de demonstração (`paymentProvider === "mock"`).
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Banco de dados não configurado." },
        { status: 503 }
      );
    }

    const { code } = await context.params;
    const reservation = await prisma.reservation.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reserva não encontrada." },
        { status: 404 }
      );
    }

    if (reservation.paymentProvider !== "mock") {
      return NextResponse.json(
        {
          error:
            "Simulação permitida apenas em modo Sandbox (mock). Em produção, a confirmação ocorre exclusivamente via Webhook assinado.",
        },
        { status: 403 }
      );
    }

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: {
        status: ReservationStatus.CONFIRMED,
        expiresAt: null,
      },
    });

    revalidatePath("/api/ical/export");
    revalidatePath("/api/ical/export.ics");
    revalidatePath("/api/availability");

    return NextResponse.json({
      ok: true,
      code: updated.code,
      status: updated.status,
    });
  } catch (error) {
    console.error("[POST /api/reservations/[code]] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao confirmar reserva sandbox." },
      { status: 500 }
    );
  }
}
