import ical, { VEvent } from "node-ical";
import { BookingSource, ReservationStatus, SyncStatus } from "@prisma/client";
import { PROPERTY_CONFIG } from "@/config/property";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { generateReservationCode } from "@/lib/validators";

export interface ChannelSyncSummary {
  source: BookingSource;
  status: SyncStatus;
  eventsFound: number;
  eventsUpserted: number;
  eventsRemoved: number;
  message: string;
}

function toUtcDateOnly(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function normalizeIcalRange(startRaw: Date, endRaw?: Date): { start: Date; end: Date } {
  const start = toUtcDateOnly(startRaw);
  let end = endRaw ? toUtcDateOnly(endRaw) : new Date(start.getTime() + 86400000);
  if (end.getTime() <= start.getTime()) {
    end = new Date(start.getTime() + 86400000);
  }
  return { start, end };
}

/**
 * Sincroniza um único canal externo (AIRBNB ou BOOKING) de forma idempotente:
 * - Insere/atualiza todos os VEVENTs válidos com base no `externalUid`.
 * - Cancela eventos antigos daquele canal que foram removidos do feed `.ics`.
 * - Registra o resultado na tabela `SyncLog`.
 */
async function syncSingleChannel(
  source: BookingSource,
  feedUrl: string
): Promise<ChannelSyncSummary> {
  const trimmedUrl = feedUrl.trim();

  if (!trimmedUrl) {
    const summary: ChannelSyncSummary = {
      source,
      status: SyncStatus.SKIPPED,
      eventsFound: 0,
      eventsUpserted: 0,
      eventsRemoved: 0,
      message: `URL iCal para ${source} ainda não configurada.`,
    };

    await prisma.syncLog.create({
      data: {
        source,
        status: summary.status,
        eventsFound: 0,
        eventsUpserted: 0,
        eventsRemoved: 0,
        message: summary.message,
      },
    });
    return summary;
  }

  try {
    const response = await fetch(trimmedUrl, {
      headers: {
        "User-Agent": "CostaAzulVillaCarneiros-ChannelManager/1.0",
        Accept: "text/calendar, text/plain, */*",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ao baixar feed iCal.`);
    }

    const icsText = await response.text();
    const parsed = ical.sync.parseICS(icsText);

    const activeExternalUids = new Set<string>();
    let eventsFound = 0;
    let eventsUpserted = 0;

    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    for (const key of Object.keys(parsed)) {
      const item = parsed[key];
      if (!item || item.type !== "VEVENT") continue;

      const event = item as VEvent;
      if (!event.start) continue;

      const { start, end } = normalizeIcalRange(
        new Date(event.start),
        event.end ? new Date(event.end) : undefined
      );

      // Ignora eventos totalmente no passado
      if (end.getTime() < todayUtc.getTime()) continue;

      eventsFound += 1;

      const rawUid =
        (typeof event.uid === "string" && event.uid.trim()) ||
        `${start.toISOString()}_${end.toISOString()}`;
      const externalUid = `${source}::${rawUid}`;
      activeExternalUids.add(externalUid);

      const nightsCount = Math.max(
        1,
        Math.round((end.getTime() - start.getTime()) / 86400000)
      );

      const summaryText =
        typeof event.summary === "string" && event.summary.trim()
          ? event.summary.trim()
          : `Reserva ${source === BookingSource.AIRBNB ? "Airbnb" : "Booking.com"}`;

      const descriptionText =
        typeof event.description === "string" ? event.description.trim() : null;

      await prisma.reservation.upsert({
        where: { externalUid },
        update: {
          startDate: start,
          endDate: end,
          nightsCount,
          status: ReservationStatus.CONFIRMED,
          guestName: summaryText,
          notes: descriptionText,
        },
        create: {
          code: generateReservationCode(),
          startDate: start,
          endDate: end,
          nightsCount,
          source,
          status: ReservationStatus.CONFIRMED,
          externalUid,
          guestName: summaryText,
          notes: descriptionText,
        },
      });

      eventsUpserted += 1;
    }

    // Remove/cancela eventos futuros importados desse canal que não existem mais no feed
    const staleResult = await prisma.reservation.updateMany({
      where: {
        source,
        status: ReservationStatus.CONFIRMED,
        endDate: { gte: todayUtc },
        externalUid: {
          notIn: Array.from(activeExternalUids),
        },
      },
      data: {
        status: ReservationStatus.CANCELLED,
      },
    });

    const summary: ChannelSyncSummary = {
      source,
      status: SyncStatus.SUCCESS,
      eventsFound,
      eventsUpserted,
      eventsRemoved: staleResult.count,
      message: `Sincronizado com sucesso: ${eventsUpserted} evento(s) ativo(s), ${staleResult.count} cancelamento(s) removido(s).`,
    };

    await prisma.syncLog.create({
      data: {
        source,
        status: summary.status,
        eventsFound: summary.eventsFound,
        eventsUpserted: summary.eventsUpserted,
        eventsRemoved: summary.eventsRemoved,
        message: summary.message,
      },
    });

    return summary;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Erro desconhecido ao sincronizar iCal.";

    await prisma.syncLog.create({
      data: {
        source,
        status: SyncStatus.ERROR,
        eventsFound: 0,
        eventsUpserted: 0,
        eventsRemoved: 0,
        message: errorMessage,
      },
    });

    return {
      source,
      status: SyncStatus.ERROR,
      eventsFound: 0,
      eventsUpserted: 0,
      eventsRemoved: 0,
      message: errorMessage,
    };
  }
}

/**
 * Executa a sincronização completa dos feeds externos (Airbnb + Booking.com).
 */
export async function syncAllExternalCalendars(): Promise<ChannelSyncSummary[]> {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL não configurada. Conecte o banco Neon/Supabase primeiro.");
  }

  const airbnbUrl =
    process.env.AIRBNB_ICAL_URL || PROPERTY_CONFIG.icalFeeds.airbnbImportUrl || "";
  const bookingUrl =
    process.env.BOOKING_ICAL_URL || PROPERTY_CONFIG.icalFeeds.bookingImportUrl || "";

  const [airbnbSummary, bookingSummary] = await Promise.all([
    syncSingleChannel(BookingSource.AIRBNB, airbnbUrl),
    syncSingleChannel(BookingSource.BOOKING, bookingUrl),
  ]);

  return [airbnbSummary, bookingSummary];
}
