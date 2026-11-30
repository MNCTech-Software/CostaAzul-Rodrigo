import { NextResponse } from "next/server";
import { ReservationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params;
    const body = await request.json();
    const status = body?.status as ReservationStatus;

    if (
      status !== ReservationStatus.CONFIRMED &&
      status !== ReservationStatus.CANCELLED
    ) {
      return NextResponse.json(
        { error: "Status inválido. Use CONFIRMED ou CANCELLED." },
        { status: 400 }
      );
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: {
        status,
        expiresAt: status === ReservationStatus.CONFIRMED ? null : undefined,
      },
    });

    revalidatePath("/api/ical/export");
    revalidatePath("/api/ical/export.ics");
    revalidatePath("/api/availability");

    return NextResponse.json({ ok: true, id: updated.id, status: updated.status });
  } catch (error) {
    console.error("[PATCH /api/admin/reservations/[id]] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar a reserva." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params;
    await prisma.reservation.delete({ where: { id } });

    revalidatePath("/api/ical/export");
    revalidatePath("/api/ical/export.ics");
    revalidatePath("/api/availability");

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/admin/reservations/[id]] Erro:", error);
    return NextResponse.json(
      { error: "Não foi possível remover o registro." },
      { status: 500 }
    );
  }
}
