import { MercadoPagoAdapter } from "./mercadopago";
import { MockPaymentAdapter } from "./mock";
import { StripeAdapter } from "./stripe";
import { PaymentGatewayAdapter, SupportedPaymentProvider } from "./types";

export function resolvePaymentProvider(
  override?: string | null
): SupportedPaymentProvider {
  const configured = (override || process.env.PAYMENT_PROVIDER || "")
    .trim()
    .toLowerCase();

  if (configured === "mercadopago" && process.env.MERCADOPAGO_ACCESS_TOKEN) {
    return "mercadopago";
  }
  if (configured === "stripe" && process.env.STRIPE_SECRET_KEY) {
    return "stripe";
  }
  if (configured === "mock") {
    return "mock";
  }

  // Autodetecção inteligente priorizando Mercado Pago (Pix nativo no Brasil)
  if (process.env.MERCADOPAGO_ACCESS_TOKEN) return "mercadopago";
  if (process.env.STRIPE_SECRET_KEY) return "stripe";
  return "mock";
}

export function getPaymentGateway(
  providerOverride?: string | null
): PaymentGatewayAdapter {
  const provider = resolvePaymentProvider(providerOverride);
  switch (provider) {
    case "mercadopago":
      return new MercadoPagoAdapter();
    case "stripe":
      return new StripeAdapter();
    default:
      return new MockPaymentAdapter();
  }
}

export * from "./types";
