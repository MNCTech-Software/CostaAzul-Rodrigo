import ical, { ICalCalendarMethod } from "ical-generator";
import { BookingSource, ReservationStatus } from "@prisma/client";
import { PROPERTY_CONFIG } from "@/config/property";
import { prisma, isDatabaseConfigured } from "@/lib/prisma";
import { formatDateToIso } from "@/lib/pricing";

/**
 * Gera o feed iCalendar (RFC 5545) contendo todas as reservas CONFIRMED
 * originadas no site direto (`DIRECT_SITE`) e bloqueios manuais (`MANUAL_BLOCK`).
 *
 * IMPORTANTE: Não re-exportamos eventos importados do Airbnb ou da Booking
 * para evitar loops infinitos de sincronização entre canais.
 */
export async function generateExportIcal(): Promise<string> {
  const calendar = ical({
    name: `${PROPERTY_CONFIG.identity.name} — Disponibilidade Oficial`,
    description: `Calendário oficial de reservas diretas e bloqueios do ${PROPERTY_CONFIG.identity.name} (${PROPERTY_CONFIG.identity.city}/${PROPERTY_CONFIG.identity.state})`,
    prodId: {
      company: "Costa Azul - Villa Carneiros",
      product: "Channel Manager iCal",
      language: "PT",
    },
    method: ICalCalendarMethod.PUBLISH,
    ttl: 900, // 15 minutos
  });

  if (!isDatabaseConfigured()) {
    return calendar.toString();
  }

  const reservations = await prisma.reservation.findMany({
    where: {
      source: {
        in: [BookingSource.DIRECT_SITE, BookingSource.MANUAL_BLOCK],
      },
      status: ReservationStatus.CONFIRMED,
    },
    orderBy: { startDate: "asc" },
  });

  for (const res of reservations) {
    const startIso = formatDateToIso(res.startDate);
    const endIso = formatDateToIso(res.endDate);

    // Eventos all-day (VALUE=DATE) seguem a convenção padrão do Airbnb/Booking:
    // DTSTART = data de check-in, DTEND = data de check-out (exclusiva).
    calendar.createEvent({
      id: `${res.id}@villacarneiros.local`,
      start: res.startDate,
      end: res.endDate,
      allDay: true,
      summary:
        res.source === BookingSource.MANUAL_BLOCK
          ? `Bloqueado (Proprietário) - ${PROPERTY_CONFIG.identity.shortName}`
          : `Reservado (Site Oficial) - ${res.code}`,
      description:
        res.source === BookingSource.MANUAL_BLOCK
          ? `Bloqueio manual (${startIso} a ${endIso})`
          : `Reserva confirmada via Site Direto • Código: ${res.code} (${startIso} a ${endIso})`,
      location: `${PROPERTY_CONFIG.identity.name}, ${PROPERTY_CONFIG.identity.city} - ${PROPERTY_CONFIG.identity.state}`,
    });
  }

  return calendar.toString();
}
