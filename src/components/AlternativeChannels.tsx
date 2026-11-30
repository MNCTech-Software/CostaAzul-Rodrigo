"use client";

import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BadgePercent,
  CalendarSync,
  MessageCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import { PROPERTY_CONFIG, buildWhatsAppUrl } from "@/config/property";

interface AlternativeChannelsProps {
  onFocusDirectBooking?: () => void;
}

export function AlternativeChannels({
  onFocusDirectBooking,
}: AlternativeChannelsProps) {
  const { pricing, externalLinks, identity } = PROPERTY_CONFIG;

  return (
    <motion.section
      id="canais"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
      className="rounded-3xl bg-gradient-to-br from-ocean-900 via-ocean-900 to-ocean-800 text-white p-6 sm:p-8 shadow-md space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-gold-500/20 border border-gold-500/40 text-gold-100 text-xs font-semibold px-3 py-1 rounded-full">
            <BadgePercent className="w-3.5 h-3.5" />
            <span>
              Reserve direto aqui com {pricing.directBookingDiscountPercent}% OFF
            </span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-white">
            Prefere outro canal? Também estamos nas plataformas oficiais
          </h2>
          <p className="text-xs sm:text-sm text-ocean-100/85 max-w-xl">
            Nosso calendário é sincronizado automaticamente via iCal a cada 15 minutos
            entre este site, Airbnb e Booking.com. Reservando direto aqui você evita taxas
            de intermediação e paga via Pix ou Cartão com confirmação imediata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (onFocusDirectBooking) {
              onFocusDirectBooking();
            } else {
              document
                .getElementById("motor-reservas")
                ?.scrollIntoView({ behavior: "smooth" });
            }
          }}
          className="shrink-0 bg-gold-500 hover:bg-gold-600 text-ocean-950 font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition cursor-pointer"
        >
          Aproveitar {pricing.directBookingDiscountPercent}% OFF Direto
        </button>
      </div>

      {/* Cards dos Canais Alternativos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Airbnb */}
        <a
          href={externalLinks.airbnbListingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-4 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-200 block">
              Anúncio Oficial
            </span>
            <span className="font-bold text-base text-white block mt-0.5">
              Airbnb
            </span>
            <span className="text-[11px] text-ocean-100/80 inline-flex items-center gap-1 mt-1">
              <CalendarSync className="w-3 h-3" /> Calendário sincronizado
            </span>
          </div>
          <ArrowUpRight className="w-5 h-5 text-white/70 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
        </a>

        {/* Booking.com */}
        <a
          href={externalLinks.bookingListingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-4 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-200 block">
              Anúncio Oficial
            </span>
            <span className="font-bold text-base text-white block mt-0.5">
              Booking.com
            </span>
            <span className="text-[11px] text-ocean-100/80 inline-flex items-center gap-1 mt-1">
              <ShieldCheck className="w-3 h-3" /> Disponibilidade integrada
            </span>
          </div>
          <ArrowUpRight className="w-5 h-5 text-white/70 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
        </a>

        {/* WhatsApp */}
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="group bg-lagoon-600/30 hover:bg-lagoon-600/45 border border-lagoon-500/40 rounded-2xl p-4 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-lagoon-100 block">
              Atendimento Direto
            </span>
            <span className="font-bold text-base text-white block mt-0.5">
              WhatsApp
            </span>
            <span className="text-[11px] text-lagoon-100 inline-flex items-center gap-1 mt-1">
              <MessageCircle className="w-3 h-3" /> Fale com o anfitrião
            </span>
          </div>
          <ArrowUpRight className="w-5 h-5 text-lagoon-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
        </a>
      </div>

      {/* Nota Google */}
      <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-ocean-100/80 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 fill-gold-500 text-gold-500" />
          Nota {identity.socialProof.googleRating.toFixed(1).replace(".", ",")} no Google (
          {identity.socialProof.googleReviewCount} avaliações iniciais verificadas)
        </span>
        <span>Pagamento protegido via Pix ou Cartão de Crédito</span>
      </div>
    </motion.section>
  );
}
