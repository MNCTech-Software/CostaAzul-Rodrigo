import {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGatewayAdapter,
  PaymentWebhookResult,
} from "./types";

/**
 * Adapter de Sandbox/Demonstração utilizado automaticamente quando nenhuma
 * chave real de Mercado Pago ou Stripe estiver configurada no `.env`.
 * Permite testar todo o fluxo de reserva, trava de 30 min e confirmação.
 */
export class MockPaymentAdapter implements PaymentGatewayAdapter {
  readonly provider = "mock" as const;

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const paymentId = `mock_${input.reservationCode}_${Date.now()}`;
    const amountFormatted = input.amount.toFixed(2);

    // Payload ilustrativo no formato visual EMV Pix (apenas demonstração / sandbox)
    const demoPixPayload =
      `00020126580014BR.GOV.BCB.PIX0136costa-azul-villa-carneiros-sandbox` +
      `520400005303986540${amountFormatted.length}${amountFormatted}` +
      `5802BR5925COSTA AZUL VILLA CARNEIRO6009TAMANDARE` +
      `62150511${input.reservationCode.replace(/-/g, "")}6304DEMO`;

    return {
      provider: this.provider,
      paymentId,
      paymentUrl: `${input.appBaseUrl}/reserva/${input.reservationCode}?sandbox=1`,
      pixQrCode: input.paymentMethod === "PIX" ? demoPixPayload : undefined,
      isSandbox: true,
    };
  }

  async verifyAndParseWebhook(
    _request: Request,
    rawBody: string
  ): Promise<PaymentWebhookResult> {
    try {
      const payload = JSON.parse(rawBody || "{}");
      const status =
        payload.status === "approved"
          ? "CONFIRMED"
          : payload.status === "cancelled"
            ? "CANCELLED"
            : "PENDING";

      return {
        verified: true,
        provider: this.provider,
        paymentId: payload.paymentId,
        reservationId: payload.reservationId,
        normalizedStatus: status,
        rawStatus: payload.status,
      };
    } catch {
      return {
        verified: false,
        provider: this.provider,
        reason: "Payload JSON inválido no webhook sandbox.",
      };
    }
  }
}
