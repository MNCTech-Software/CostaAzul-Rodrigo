import crypto from "crypto";
import {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGatewayAdapter,
  PaymentWebhookResult,
} from "./types";

const STRIPE_API_BASE = "https://api.stripe.com/v1";

export class StripeAdapter implements PaymentGatewayAdapter {
  readonly provider = "stripe" as const;

  private get secretKey(): string {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error("STRIPE_SECRET_KEY não configurada nas variáveis de ambiente.");
    }
    return key;
  }

  private get webhookSecret(): string | undefined {
    return process.env.STRIPE_WEBHOOK_SECRET;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const amountInCents = Math.round(input.amount * 100);
    // Stripe exige no mínimo 30 minutos para expires_at de Checkout Session
    const expiresAtUnix = Math.max(
      Math.floor(input.expiresAt.getTime() / 1000),
      Math.floor(Date.now() / 1000) + 1860
    );

    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("client_reference_id", input.reservationId);
    params.append("customer_email", input.guest.email);
    params.append("expires_at", String(expiresAtUnix));
    params.append(
      "success_url",
      `${input.appBaseUrl}/reserva/${input.reservationCode}?status=success`
    );
    params.append(
      "cancel_url",
      `${input.appBaseUrl}/reserva/${input.reservationCode}?status=failure`
    );
    params.append("line_items[0][quantity]", "1");
    params.append("line_items[0][price_data][currency]", "brl");
    params.append(
      "line_items[0][price_data][unit_amount]",
      String(amountInCents)
    );
    params.append(
      "line_items[0][price_data][product_data][name]",
      input.description
    );
    params.append("metadata[reservation_id]", input.reservationId);
    params.append("metadata[reservation_code]", input.reservationCode);

    if (input.paymentMethod === "PIX") {
      params.append("payment_method_types[0]", "pix");
      params.append("payment_method_types[1]", "card");
    } else {
      params.append("payment_method_types[0]", "card");
    }

    const response = await fetch(`${STRIPE_API_BASE}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `stripe-${input.reservationId}`,
      },
      body: params.toString(),
    });

    const session = await response.json();
    if (!response.ok) {
      throw new Error(
        `Stripe Checkout erro (${response.status}): ${session?.error?.message || JSON.stringify(session)}`
      );
    }

    return {
      provider: this.provider,
      paymentId: String(session.id),
      paymentUrl: session.url,
    };
  }

  async verifyAndParseWebhook(
    request: Request,
    rawBody: string
  ): Promise<PaymentWebhookResult> {
    if (this.webhookSecret) {
      const sigHeader = request.headers.get("stripe-signature") || "";
      const parts = Object.fromEntries(
        sigHeader.split(",").map((p) => {
          const [k, v] = p.trim().split("=");
          return [k, v];
        })
      );

      if (!parts.t || !parts.v1) {
        return {
          verified: false,
          provider: this.provider,
          reason: "Header stripe-signature ausente ou malformado.",
        };
      }

      const signedPayload = `${parts.t}.${rawBody}`;
      const expectedSig = crypto
        .createHmac("sha256", this.webhookSecret)
        .update(signedPayload)
        .digest("hex");

      const expectedBuf = Buffer.from(expectedSig);
      const receivedBuf = Buffer.from(parts.v1);
      if (
        expectedBuf.length !== receivedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, receivedBuf)
      ) {
        return {
          verified: false,
          provider: this.provider,
          reason: "Assinatura Stripe inválida.",
        };
      }
    }

    const event = JSON.parse(rawBody);
    const obj = event?.data?.object;
    const reservationId =
      obj?.client_reference_id || obj?.metadata?.reservation_id;

    let normalizedStatus: "CONFIRMED" | "CANCELLED" | "PENDING" = "PENDING";
    if (
      event.type === "checkout.session.completed" &&
      obj?.payment_status === "paid"
    ) {
      normalizedStatus = "CONFIRMED";
    } else if (event.type === "checkout.session.async_payment_succeeded") {
      normalizedStatus = "CONFIRMED";
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "checkout.session.async_payment_failed"
    ) {
      normalizedStatus = "CANCELLED";
    }

    return {
      verified: true,
      provider: this.provider,
      paymentId: obj?.id ? String(obj.id) : undefined,
      reservationId: reservationId ? String(reservationId) : undefined,
      normalizedStatus,
      rawStatus: String(event.type || ""),
    };
  }
}
