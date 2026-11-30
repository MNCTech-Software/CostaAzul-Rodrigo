"use client";

import Link from "next/link";
import { CalendarCheck2, MessageCircle, Waves } from "lucide-react";
import { PROPERTY_CONFIG, buildWhatsAppUrl } from "@/config/property";

interface HeaderProps {
  onOpenBooking?: () => void;
}

export function Header({ onOpenBooking }: HeaderProps) {
  const { identity, pricing } = PROPERTY_CONFIG;

  return (
    <header className="sticky top-0 z-40 bg-sand-50/90 backdrop-blur-md border-b border-sand-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Identidade */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-ocean-900 text-sand-50 flex items-center justify-center shadow-sm group-hover:bg-ocean-800 transition-colors">
            <Waves className="w-5 h-5 text-lagoon-100" />
          </div>
          <div>
            <span className="font-serif font-bold text-base sm:text-lg tracking-tight text-ocean-900 block leading-tight">
              {identity.name}
            </span>
            <span className="text-[11px] uppercase tracking-[0.18em] text-lagoon-600 font-semibold block">
              {identity.city} • {identity.state}
            </span>
          </div>
        </Link>

        {/* Navegação Desktop */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-sand-800">
          <a href="#galeria" className="hover:text-ocean-900 transition-colors">
            Galeria
          </a>
          <a href="#comodidades" className="hover:text-ocean-900 transition-colors">
            Comodidades
          </a>
          <a href="#localizacao" className="hover:text-ocean-900 transition-colors">
            Localização
          </a>
          <a href="#regras" className="hover:text-ocean-900 transition-colors">
            Regras
          </a>
          <a href="#canais" className="hover:text-ocean-900 transition-colors">
            Canais Oficiais
          </a>
        </nav>

        {/* Ações Rápidas */}
        <div className="flex items-center gap-2.5">
          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sand-200 bg-white hover:border-lagoon-600/40 hover:bg-lagoon-50 text-xs sm:text-sm font-semibold text-sand-900 transition"
          >
            <MessageCircle className="w-4 h-4 text-lagoon-600" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => {
              if (onOpenBooking) {
                onOpenBooking();
              } else {
                document
                  .getElementById("motor-reservas")
                  ?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="inline-flex items-center gap-2 bg-ocean-900 hover:bg-ocean-800 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition active:scale-[0.98] cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4 text-gold-100" />
            <span>Reservar</span>
            <span className="hidden lg:inline-block text-[10px] font-bold uppercase bg-gold-500 text-ocean-950 px-1.5 py-0.5 rounded-md">
              -{pricing.directBookingDiscountPercent}%
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
