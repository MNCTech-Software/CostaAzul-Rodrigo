import { BookingSource, ReservationStatus } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { formatDateToIso, parseIsoDateToUtc } from "@/lib/pricing";

export interface BlockedRangeDTO {
  id: string;
  startDate: string; // YYYY-MM-DD (inclusivo)
  endDate: string; // YYYY-MM-DD (check-out, exclusivo da noite)
  source: BookingSource;
  status: ReservationStatus;
}

/**
 * Expira automaticamente travas de checkout (`PENDING_PAYMENT`) com mais de 30 minutos
 * que não receberam confirmação de pagamento.
 */
export async function expireStalePendingReservations(): Promise<number> {
  if (!isDatabaseConfigured()) return 0;

  const result = await prisma.reservation.updateMany({
    where: {
      status: ReservationStatus.PENDING_PAYMENT,
      expiresAt: {
        lte: new Date(),
      },
    },
    data: {
      status: ReservationStatus.EXPIRED,
    },
  });

  return result.count;
}

/**
 * Retorna todos os intervalos atualmente indisponíveis (reservas confirmadas,
 * eventos importados do Airbnb/Booking, bloqueios manuais e travas ativas de 30 min).
 */
export async function getActiveBlockedRanges(): Promise<BlockedRangeDTO[]> {
  if (!isDatabaseConfigured()) return [];

  await expireStalePendingReservations();

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const reservations = await prisma.reservation.findMany({
    where: {
      endDate: { gt: todayUtc },
      OR: [
        { status: ReservationStatus.CONFIRMED },
        {
          status: ReservationStatus.PENDING_PAYMENT,
          expiresAt: { gt: now },
        },
      ],
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      source: true,
      status: true,
    },
    orderBy: { startDate: "asc" },
  });

  return reservations.map((r) => ({
    id: r.id,
    startDate: formatDateToIso(r.startDate),
    endDate: formatDateToIso(r.endDate),
    source: r.source,
    status: r.status,
  }));
}

/**
 * Verifica se há sobreposição entre [startIso, endIso) e qualquer reserva/bloqueio ativo.
 * Nota: check-out no mesmo dia do novo check-in É PERMITIDO (startA < endB && endA > startB).
 */
export async function hasDateOverlap(
  startIso: string,
  endIso: string,
  excludeReservationId?: string
): Promise<boolean> {
  const start = parseIsoDateToUtc(startIso);
  const end = parseIsoDateToUtc(endIso);
  const now = new Date();

  const conflict = await prisma.reservation.findFirst({
    where: {
      id: excludeReservationId ? { not: excludeReservationId } : undefined,
      startDate: { lt: end },
      endDate: { gt: start },
      OR: [
        { status: ReservationStatus.CONFIRMED },
        {
          status: ReservationStatus.PENDING_PAYMENT,
          expiresAt: { gt: now },
        },
      ],
    },
    select: { id: true },
  });

  return Boolean(conflict);
}
