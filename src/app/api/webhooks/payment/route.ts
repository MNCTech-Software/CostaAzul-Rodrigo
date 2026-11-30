import { NextResponse } from "next/server";
import { ReservationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { getPaymentGateway } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "Database not configured" },
        { status: 503 }
      );
    }

    const rawBody = await request.text();
    const url = new URL(request.url);

    let providerParam = url.searchParams.get("provider");
    if (!providerParam) {
      if (request.headers.get("stripe-signature")) {
        providerParam = "stripe";
      } else if (request.headers.get("x-signature")) {
        providerParam = "mercadopago";
      }
    }

    const gateway = getPaymentGateway(providerParam);
    const result = await gateway.verifyAndParseWebhook(request, rawBody);

    if (!result.verified) {
      console.warn(
        `[POST /api/webhooks/payment] Assinatura inválida (${result.provider}):`,
        result.reason
      );
      return NextResponse.json(
        { error: result.reason || "Assinatura inválida." },
        { status: 401 }
      );
    }

    if (!result.reservationId && !result.paymentId) {
      return NextResponse.json({
        received: true,
        ignored: true,
        reason: result.reason || "Evento sem identificador de reserva.",
      });
    }

    const reservation = await prisma.reservation.findFirst({
      where: {
        OR: [
          ...(result.reservationId ? [{ id: result.reservationId }] : []),
          ...(result.paymentId ? [{ paymentId: result.paymentId }] : []),
        ],
      },
    });

    if (!reservation) {
      return NextResponse.json({
        received: true,
        matched: false,
        reason: "Reserva não encontrada para este pagamento.",
      });
    }

    let nextStatus: ReservationStatus | null = null;
    if (result.normalizedStatus === "CONFIRMED") {
      nextStatus = ReservationStatus.CONFIRMED;
    } else if (
      result.normalizedStatus === "CANCELLED" &&
      reservation.status !== ReservationStatus.CONFIRMED
    ) {
      nextStatus = ReservationStatus.CANCELLED;
    }

    if (nextStatus && nextStatus !== reservation.status) {
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: {
          status: nextStatus,
          paymentId: result.paymentId || reservation.paymentId,
          expiresAt:
            nextStatus === ReservationStatus.CONFIRMED
              ? null
              : reservation.expiresAt,
        },
      });

      // Atualiza imediatamente o feed iCal e a disponibilidade pública
      revalidatePath("/api/ical/export");
      revalidatePath("/api/ical/export.ics");
      revalidatePath("/api/availability");
    }

    return NextResponse.json({
      received: true,
      matched: true,
      reservationCode: reservation.code,
      status: nextStatus || reservation.status,
      provider: result.provider,
    });
  } catch (error) {
    console.error("[POST /api/webhooks/payment] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao processar webhook de pagamento." },
      { status: 500 }
    );
  }
}
