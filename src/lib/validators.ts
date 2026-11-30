import { z } from "zod";
import { PROPERTY_CONFIG } from "@/config/property";

/**
 * Remove caracteres não numéricos.
 */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Validação matemática oficial dos dígitos verificadores do CPF brasileiro.
 */
export function isValidCpf(rawCpf: string): boolean {
  const cpf = onlyDigits(rawCpf);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(cpf.charAt(i)) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(cpf.charAt(9))) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(cpf.charAt(i)) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(cpf.charAt(10));
}

export function formatCpfMask(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function formatPhoneMask(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return digits
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2");
}

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const checkoutRequestSchema = z.object({
  startDate: z
    .string()
    .regex(isoDateRegex, "Data de check-in inválida (esperado YYYY-MM-DD)."),
  endDate: z
    .string()
    .regex(isoDateRegex, "Data de check-out inválida (esperado YYYY-MM-DD)."),
  guestsCount: z
    .number()
    .int()
    .min(1, "Informe ao menos 1 hóspede.")
    .max(
      PROPERTY_CONFIG.houseRules.maxGuests,
      `Capacidade máxima do Studio: ${PROPERTY_CONFIG.houseRules.maxGuests} hóspedes.`
    ),
  guestName: z
    .string()
    .trim()
    .min(3, "Informe seu nome completo.")
    .max(120, "Nome muito longo."),
  guestCpf: z
    .string()
    .trim()
    .refine(isValidCpf, "CPF inválido. Necessário para emissão de Pix e portaria."),
  guestEmail: z.string().trim().email("Informe um e-mail válido."),
  guestPhone: z
    .string()
    .trim()
    .refine(
      (v) => onlyDigits(v).length >= 10 && onlyDigits(v).length <= 13,
      "Informe um WhatsApp válido com DDD."
    ),
  paymentMethod: z.enum(["PIX", "CREDIT_CARD"]).default("PIX"),
  notes: z.string().trim().max(500).optional(),
});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;

export const manualBlockSchema = z.object({
  startDate: z.string().regex(isoDateRegex, "Data inicial inválida."),
  endDate: z.string().regex(isoDateRegex, "Data final inválida."),
  reason: z.string().trim().min(2, "Informe o motivo do bloqueio.").max(120),
  notes: z.string().trim().max(500).optional(),
});

/**
 * Gera um código amigável único para a reserva (ex: VC-2611-8F3K).
 */
export function generateReservationCode(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `VC-${yy}${mm}-${suffix}`;
}
