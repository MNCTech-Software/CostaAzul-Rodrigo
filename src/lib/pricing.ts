import { PROPERTY_CONFIG, PropertyPricing } from "@/config/property";

export interface StayPriceBreakdown {
  nights: number;
  weekdayNights: number;
  weekendNights: number;
  baseNightlyRate: number;
  weekendNightlyRate: number;
  averageNightlyRate: number;
  nightsSubtotal: number;
  cleaningFee: number;
  directDiscountPercent: number;
  directDiscountAmount: number;
  totalAmount: number;
  /** Estimativa do valor em OTAs (sem desconto direto + ~14% de taxa de serviço ao hóspede) */
  estimatedOtaTotal: number;
  estimatedSavingsVsOta: number;
}

/**
 * Converte uma string YYYY-MM-DD para Date em UTC 00:00:00, evitando desvios de fuso horário.
 */
export function parseIsoDateToUtc(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new Error(`Data inválida: "${isoDate}". Use o formato YYYY-MM-DD.`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
}

/**
 * Formata um Date (UTC) para YYYY-MM-DD.
 */
export function formatDateToIso(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formata um Date local (vindo do react-day-picker) para YYYY-MM-DD sem deslocamento de timezone.
 */
export function formatLocalDateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converte YYYY-MM-DD para Date local (meio-dia) para renderização segura no react-day-picker.
 */
export function parseIsoToLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

/**
 * Calcula detalhamento completo de diárias (dias úteis vs. sexta/sábado),
 * taxa de limpeza e desconto exclusivo de reserva direta.
 */
export function calculateStayPrice(
  startDateIso: string,
  endDateIso: string,
  pricing: PropertyPricing = PROPERTY_CONFIG.pricing
): StayPriceBreakdown {
  const start = parseIsoDateToUtc(startDateIso);
  const end = parseIsoDateToUtc(endDateIso);

  const msPerDay = 24 * 60 * 60 * 1000;
  const nights = Math.round((end.getTime() - start.getTime()) / msPerDay);

  if (nights <= 0) {
    throw new Error("A data de check-out deve ser posterior à data de check-in.");
  }

  let weekdayNights = 0;
  let weekendNights = 0;

  for (let i = 0; i < nights; i++) {
    const nightDate = new Date(start.getTime() + i * msPerDay);
    const dayOfWeek = nightDate.getUTCDay(); // 5 = Sexta, 6 = Sábado
    if (dayOfWeek === 5 || dayOfWeek === 6) {
      weekendNights += 1;
    } else {
      weekdayNights += 1;
    }
  }

  const baseNightlyRate = pricing.baseNightlyRate;
  const weekendNightlyRate = roundCurrency(
    pricing.baseNightlyRate * pricing.weekendMultiplier
  );

  const nightsSubtotal = roundCurrency(
    weekdayNights * baseNightlyRate + weekendNights * weekendNightlyRate
  );
  const cleaningFee = roundCurrency(pricing.cleaningFee);
  const directDiscountPercent = pricing.directBookingDiscountPercent;
  const directDiscountAmount = roundCurrency(
    nightsSubtotal * (directDiscountPercent / 100)
  );
  const totalAmount = roundCurrency(
    nightsSubtotal + cleaningFee - directDiscountAmount
  );

  // Comparativo transparente com plataformas de intermediação (~14% taxa de serviço média)
  const estimatedOtaTotal = roundCurrency((nightsSubtotal + cleaningFee) * 1.14);
  const estimatedSavingsVsOta = roundCurrency(
    Math.max(0, estimatedOtaTotal - totalAmount)
  );

  return {
    nights,
    weekdayNights,
    weekendNights,
    baseNightlyRate,
    weekendNightlyRate,
    averageNightlyRate: roundCurrency(nightsSubtotal / nights),
    nightsSubtotal,
    cleaningFee,
    directDiscountPercent,
    directDiscountAmount,
    totalAmount,
    estimatedOtaTotal,
    estimatedSavingsVsOta,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatDateBR(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}
