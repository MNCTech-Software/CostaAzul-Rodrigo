export type SupportedPaymentProvider = "mercadopago" | "stripe" | "mock";

export interface CreatePaymentInput {
  reservationId: string;
  reservationCode: string;
  amount: number;
  description: string;
  paymentMethod: "PIX" | "CREDIT_CARD";
  expiresAt: Date;
  guest: {
    name: string;
    email: string;
    cpf: string;
    phone: string;
  };
  appBaseUrl: string;
}

export interface CreatePaymentResult {
  provider: SupportedPaymentProvider;
  paymentId: string;
  paymentUrl?: string;
  pixQrCode?: string;
  pixQrCodeBase64?: string;
  isSandbox?: boolean;
}

export interface PaymentWebhookResult {
  verified: boolean;
  provider: SupportedPaymentProvider;
  paymentId?: string;
  reservationId?: string;
  normalizedStatus?: "CONFIRMED" | "CANCELLED" | "PENDING";
  rawStatus?: string;
  reason?: string;
}

export interface PaymentGatewayAdapter {
  readonly provider: SupportedPaymentProvider;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  verifyAndParseWebhook(
    request: Request,
    rawBody: string
  ): Promise<PaymentWebhookResult>;
}
