import { NextResponse } from "next/server";
import {
  BookingSource,
  PaymentMethod,
  Prisma,
  ReservationStatus,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { PROPERTY_CONFIG } from "@/config/property";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  calculateStayPrice,
  formatDateBR,
  parseIsoDateToUtc,
} from "@/lib/pricing";
import {
  checkoutRequestSchema,
  generateReservationCode,
  onlyDigits,
} from "@/lib/validators";
import { getPaymentGateway } from "@/lib/payments";

export const dynamic = "force-dynamic";

function resolveAppBaseUrl(request: Request): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "Banco de dados ainda não configurado (DATABASE_URL ausente). Configure o PostgreSQL (Neon/Supabase) no arquivo .env para processar reservas reais.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = checkoutRequestSchema.safeParse(body);

    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Dados da reserva inválidos.";
      return NextResponse.json(
        { error: firstError, issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const startDate = parseIsoDateToUtc(data.startDate);
    const endDate = parseIsoDateToUtc(data.endDate);

    // Impede check-in no passado
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    if (startDate.getTime() < todayUtc.getTime()) {
      return NextResponse.json(
        { error: "A data de check-in não pode estar no passado." },
        { status: 400 }
      );
    }

    const breakdown = calculateStayPrice(data.startDate, data.endDate);
    if (breakdown.nights < PROPERTY_CONFIG.pricing.minNights) {
      return NextResponse.json(
        {
          error: `A estadia mínima é de ${PROPERTY_CONFIG.pricing.minNights} noites.`,
        },
        { status: 400 }
      );
    }

    const holdMinutes = PROPERTY_CONFIG.pricing.holdExpirationMinutes || 30;
    const expiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

    // ------------------------------------------------------------------------
    // TRANSAÇÃO SERIALIZÁVEL: TRAVA DE CONCORRÊNCIA DE 30 MINUTOS
    // Garante atomicamente que dois hóspedes não reservem o mesmo período.
    // ------------------------------------------------------------------------
    const reservation = await prisma.$transaction(
      async (tx) => {
        // 1. Libera travas expiradas antes de checar conflitos
        await tx.reservation.updateMany({
          where: {
            status: ReservationStatus.PENDING_PAYMENT,
            expiresAt: { lte: now },
          },
          data: {
            status: ReservationStatus.EXPIRED,
          },
        });

        // 2. Verifica qualquer sobreposição com CONFIRMED ou PENDING_PAYMENT ativo
        const conflict = await tx.reservation.findFirst({
          where: {
            startDate: { lt: endDate },
            endDate: { gt: startDate },
            OR: [
              { status: ReservationStatus.CONFIRMED },
              {
                status: ReservationStatus.PENDING_PAYMENT,
                expiresAt: { gt: now },
              },
            ],
          },
          select: { id: true, status: true },
        });

        if (conflict) {
          throw new Error("DATE_CONFLICT");
        }

        // 3. Cria reserva em PENDING_PAYMENT bloqueando imediatamente o período
        return tx.reservation.create({
          data: {
            code: generateReservationCode(),
            startDate,
            endDate,
            source: BookingSource.DIRECT_SITE,
            status: ReservationStatus.PENDING_PAYMENT,
            guestName: data.guestName,
            guestEmail: data.guestEmail.toLowerCase(),
            guestPhone: onlyDigits(data.guestPhone),
            guestCpf: onlyDigits(data.guestCpf),
            guestsCount: data.guestsCount,
            nightsCount: breakdown.nights,
            subtotalAmount: new Prisma.Decimal(breakdown.nightsSubtotal),
            cleaningFee: new Prisma.Decimal(breakdown.cleaningFee),
            discountAmount: new Prisma.Decimal(breakdown.directDiscountAmount),
            totalAmount: new Prisma.Decimal(breakdown.totalAmount),
            paymentMethod:
              data.paymentMethod === "PIX"
                ? PaymentMethod.PIX
                : PaymentMethod.CREDIT_CARD,
            expiresAt,
            notes: data.notes || null,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    // ------------------------------------------------------------------------
    // INTEGRAÇÃO COM O GATEWAY DE PAGAMENTO (ADAPTER PATTERN)
    // ------------------------------------------------------------------------
    const gateway = getPaymentGateway();
    const appBaseUrl = resolveAppBaseUrl(request);

    try {
      const payment = await gateway.createPayment({
        reservationId: reservation.id,
        reservationCode: reservation.code,
        amount: breakdown.totalAmount,
        description: `${PROPERTY_CONFIG.identity.name} (${formatDateBR(data.startDate)} a ${formatDateBR(data.endDate)})`,
        paymentMethod: data.paymentMethod,
        expiresAt,
        guest: {
          name: data.guestName,
          email: data.guestEmail.toLowerCase(),
          cpf: data.guestCpf,
          phone: data.guestPhone,
        },
        appBaseUrl,
      });

      await prisma.reservation.update({
        where: { id: reservation.id },
        data: {
          paymentProvider: payment.provider,
          paymentId: payment.paymentId,
          paymentUrl: payment.paymentUrl || null,
          pixQrCode: payment.pixQrCode || null,
          pixQrCodeBase64: payment.pixQrCodeBase64 || null,
        },
      });

      revalidatePath("/api/availability");

      return NextResponse.json(
        {
          reservationId: reservation.id,
          reservationCode: reservation.code,
          status: reservation.status,
          expiresAt: expiresAt.toISOString(),
          breakdown,
          payment: {
            provider: payment.provider,
            method: data.paymentMethod,
            paymentId: payment.paymentId,
            paymentUrl: payment.paymentUrl,
            pixQrCode: payment.pixQrCode,
            pixQrCodeBase64: payment.pixQrCodeBase64,
            isSandbox: Boolean(payment.isSandbox),
          },
        },
        { status: 201 }
      );
    } catch (gatewayError) {
      // Se o gateway falhar, liberamos imediatamente a trava de datas
      await prisma.reservation.update({
        where: { id: reservation.id },
        data: { status: ReservationStatus.CANCELLED },
      });
      console.error("[POST /api/checkout] Erro no gateway:", gatewayError);
      return NextResponse.json(
        {
          error:
            gatewayError instanceof Error
              ? gatewayError.message
              : "Falha ao iniciar o pagamento. Nenhuma cobrança foi realizada.",
        },
        { status: 502 }
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message === "DATE_CONFLICT") {
      return NextResponse.json(
        {
          error:
            "Ops! Uma ou mais datas selecionadas acabaram de ser reservadas ou estão em checkout por outro hóspede. Atualize o calendário e tente outro período.",
        },
        { status: 409 }
      );
    }

    // Erro de serialização concorrente do PostgreSQL (P2034)
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        {
          error:
            "Alta demanda nessas datas. Outro hóspede iniciou uma reserva no mesmo instante. Tente novamente.",
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/checkout] Erro inesperado:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar sua reserva." },
      { status: 500 }
    );
  }
}
