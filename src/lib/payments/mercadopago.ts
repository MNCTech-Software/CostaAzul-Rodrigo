import crypto from "crypto";
import { onlyDigits } from "@/lib/validators";
import {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentGatewayAdapter,
  PaymentWebhookResult,
} from "./types";

const MP_API_BASE = "https://api.mercadopago.com";

export class MercadoPagoAdapter implements PaymentGatewayAdapter {
  readonly provider = "mercadopago" as const;

  private get accessToken(): string {
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!token) {
      throw new Error(
        "MERCADOPAGO_ACCESS_TOKEN não configurado nas variáveis de ambiente."
      );
    }
    return token;
  }

  private get webhookSecret(): string | undefined {
    return process.env.MERCADOPAGO_WEBHOOK_SECRET;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const notificationUrl = `${input.appBaseUrl}/api/webhooks/payment?provider=mercadopago`;

    // 1) Fluxo PIX Transparente (gera QR Code e Copia-e-Cola instantâneos)
    if (input.paymentMethod === "PIX") {
      const nameParts = input.guest.name.trim().split(/\s+/);
      const firstName = nameParts[0] || "Hóspede";
      const lastName = nameParts.slice(1).join(" ") || "Villa Carneiros";

      const response = await fetch(`${MP_API_BASE}/v1/payments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
          "X-Idempotency-Key": `pix-${input.reservationId}`,
        },
        body: JSON.stringify({
          transaction_amount: Number(input.amount.toFixed(2)),
          description: input.description,
          payment_method_id: "pix",
          external_reference: input.reservationId,
          date_of_expiration: input.expiresAt.toISOString(),
          notification_url: notificationUrl,
          payer: {
            email: input.guest.email,
            first_name: firstName,
            last_name: lastName,
            identification: {
              type: "CPF",
              number: onlyDigits(input.guest.cpf),
            },
          },
          metadata: {
            reservation_code: input.reservationCode,
            property: "Costa Azul - Villa Carneiros",
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          `Mercado Pago PIX erro (${response.status}): ${data?.message || JSON.stringify(data)}`
        );
      }

      const txData = data?.point_of_interaction?.transaction_data;
      return {
        provider: this.provider,
        paymentId: String(data.id),
        paymentUrl: txData?.ticket_url,
        pixQrCode: txData?.qr_code,
        pixQrCodeBase64: txData?.qr_code_base64,
      };
    }

    // 2) Fluxo Cartão de Crédito / Checkout Pro (com parcelamento e Pix também disponíveis)
    const prefResponse = await fetch(`${MP_API_BASE}/checkout/preferences`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        external_reference: input.reservationId,
        notification_url: notificationUrl,
        expires: true,
        expiration_date_from: new Date().toISOString(),
        expiration_date_to: input.expiresAt.toISOString(),
        items: [
          {
            id: input.reservationCode,
            title: input.description,
            quantity: 1,
            currency_id: "BRL",
            unit_price: Number(input.amount.toFixed(2)),
          },
        ],
        payer: {
          name: input.guest.name,
          email: input.guest.email,
          identification: {
            type: "CPF",
            number: onlyDigits(input.guest.cpf),
          },
        },
        back_urls: {
          success: `${input.appBaseUrl}/reserva/${input.reservationCode}?status=success`,
          pending: `${input.appBaseUrl}/reserva/${input.reservationCode}?status=pending`,
          failure: `${input.appBaseUrl}/reserva/${input.reservationCode}?status=failure`,
        },
        auto_return: "approved",
      }),
    });

    const prefData = await prefResponse.json();
    if (!prefResponse.ok) {
      throw new Error(
        `Mercado Pago Preference erro (${prefResponse.status}): ${prefData?.message || JSON.stringify(prefData)}`
      );
    }

    return {
      provider: this.provider,
      paymentId: String(prefData.id),
      paymentUrl: prefData.init_point || prefData.sandbox_init_point,
    };
  }

  /**
   * Valida a assinatura HMAC-SHA256 enviada pelo Mercado Pago nos headers
   * (`x-signature` + `x-request-id`) e consulta a API oficial para confirmar o status.
   */
  async verifyAndParseWebhook(
    request: Request,
    rawBody: string
  ): Promise<PaymentWebhookResult> {
    const url = new URL(request.url);
    let parsedBody: Record<string, unknown> = {};
    try {
      parsedBody = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      return {
        verified: false,
        provider: this.provider,
        reason: "Payload JSON inválido.",
      };
    }

    const dataObj = parsedBody.data as Record<string, unknown> | undefined;
    const dataId =
      url.searchParams.get("data.id") ||
      (dataObj?.id ? String(dataObj.id) : undefined) ||
      (parsedBody.id ? String(parsedBody.id) : undefined);

    if (!dataId) {
      return {
        verified: true,
        provider: this.provider,
        normalizedStatus: "PENDING",
        reason: "Evento sem data.id (possível ping/teste de webhook).",
      };
    }

    // Validação de assinatura HMAC (obrigatória quando MERCADOPAGO_WEBHOOK_SECRET está configurado)
    if (this.webhookSecret) {
      const xSignature = request.headers.get("x-signature") || "";
      const xRequestId = request.headers.get("x-request-id") || "";

      const parts = Object.fromEntries(
        xSignature.split(",").map((part) => {
          const [k, v] = part.trim().split("=");
          return [k, v];
        })
      );

      if (!parts.ts || !parts.v1) {
        return {
          verified: false,
          provider: this.provider,
          reason: "Header x-signature ausente ou malformado.",
        };
      }

      const manifest = `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${parts.ts};`;
      const expectedHash = crypto
        .createHmac("sha256", this.webhookSecret)
        .update(manifest)
        .digest("hex");

      const expectedBuf = Buffer.from(expectedHash);
      const receivedBuf = Buffer.from(parts.v1);

      if (
        expectedBuf.length !== receivedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, receivedBuf)
      ) {
        return {
          verified: false,
          provider: this.provider,
          reason: "Assinatura HMAC do Mercado Pago inválida.",
        };
      }
    }

    // Consulta o pagamento diretamente na API do Mercado Pago (fonte da verdade)
    const paymentRes = await fetch(`${MP_API_BASE}/v1/payments/${dataId}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
      cache: "no-store",
    });

    if (!paymentRes.ok) {
      return {
        verified: false,
        provider: this.provider,
        reason: `Falha ao consultar pagamento ${dataId} no Mercado Pago (${paymentRes.status}).`,
      };
    }

    const payment = await paymentRes.json();
    const rawStatus = String(payment.status || "");

    let normalizedStatus: "CONFIRMED" | "CANCELLED" | "PENDING" = "PENDING";
    if (rawStatus === "approved") {
      normalizedStatus = "CONFIRMED";
    } else if (
      ["rejected", "cancelled", "refunded", "charged_back"].includes(rawStatus)
    ) {
      normalizedStatus = "CANCELLED";
    }

    return {
      verified: true,
      provider: this.provider,
      paymentId: String(payment.id),
      reservationId: payment.external_reference
        ? String(payment.external_reference)
        : undefined,
      normalizedStatus,
      rawStatus,
    };
  }
}
