"use client";

import { motion } from "framer-motion";
import {
  Wifi,
  Wind,
  Tv,
  UtensilsCrossed,
  Coffee,
  KeyRound,
  Waves,
  Palmtree,
  ShieldCheck,
  Car,
  Sparkles,
  Sun,
  Bath,
  BedDouble,
  Refrigerator,
  Umbrella,
  Clock,
  LogOut,
  Users,
  PawPrint,
  CigaretteOff,
  CheckCircle2,
  Info,
  ClipboardList,
} from "lucide-react";
import { AmenityIconName, PROPERTY_CONFIG } from "@/config/property";

const ICON_MAP: Record<AmenityIconName, React.ComponentType<{ className?: string }>> = {
  Wifi,
  Wind,
  Tv,
  UtensilsCrossed,
  Coffee,
  KeyRound,
  Waves,
  Palmtree,
  ShieldCheck,
  Car,
  Sparkles,
  Sun,
  Bath,
  BedDouble,
  Refrigerator,
  Umbrella,
};

export function AmenitiesAndRules() {
  const { identity, amenities, houseRules } = PROPERTY_CONFIG;

  return (
    <div className="space-y-10">
      {/* Sobre o Studio */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-200/80 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-100 pb-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-lagoon-600">
              {identity.type}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ocean-900 mt-1">
              Conforto de Resort no Coração de Carneiros
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold text-ocean-900">
            <span className="bg-sand-100 border border-sand-200 px-3 py-1.5 rounded-xl">
              {identity.specs.bedroomsLabel}
            </span>
            <span className="bg-sand-100 border border-sand-200 px-3 py-1.5 rounded-xl">
              Até {houseRules.maxGuests} hóspedes
            </span>
            <span className="bg-sand-100 border border-sand-200 px-3 py-1.5 rounded-xl">
              {identity.specs.bathroomsLabel}
            </span>
          </div>
        </div>

        <div className="space-y-3 text-sm sm:text-base text-sand-800 leading-relaxed">
          <p>{identity.description}</p>
          <p className="text-sand-700">{identity.secondaryDescription}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {identity.socialProof.highlights.map((highlight) => (
            <div
              key={highlight}
              className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-ocean-50/70 border border-ocean-100"
            >
              <CheckCircle2 className="w-4 h-4 text-lagoon-600 shrink-0 mt-0.5" />
              <span className="text-xs font-medium text-ocean-900 leading-snug">
                {highlight}
              </span>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Comodidades Categorizadas */}
      <motion.section
        id="comodidades"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-200/80 shadow-xs space-y-7"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-lagoon-600">
            Comodidades & Estrutura
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ocean-900 mt-1">
            O que o Studio & Condomínio oferecem
          </h2>
        </div>

        <div className="space-y-7">
          {amenities.map((category) => (
            <div key={category.id} className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-sand-100 pb-2">
                <h3 className="font-serif text-lg font-bold text-ocean-900">
                  {category.title}
                </h3>
                <span className="text-xs text-sand-700">{category.subtitle}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {category.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] || Sparkles;
                  return (
                    <div
                      key={item.label}
                      className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-sand-50/80 border border-sand-200/70 hover:border-ocean-900/20 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-ocean-900/8 text-ocean-900 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-sand-900 block">
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="text-xs text-sand-700 block mt-0.5">
                            {item.description}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Regras da Casa */}
      <motion.section
        id="regras"
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45 }}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-200/80 shadow-xs space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ocean-900 text-white flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-lagoon-600 block">
              Convivência & Segurança
            </span>
            <h2 className="font-serif text-2xl font-bold text-ocean-900">
              Regras da Casa e do Condomínio
            </h2>
          </div>
        </div>

        {/* Grade de Horários e Limites */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200/80">
            <div className="flex items-center gap-1.5 text-xs text-sand-700 mb-1">
              <Clock className="w-3.5 h-3.5 text-ocean-900" />
              <span>Check-in</span>
            </div>
            <span className="text-sm font-bold text-ocean-900">
              {houseRules.checkIn}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200/80">
            <div className="flex items-center gap-1.5 text-xs text-sand-700 mb-1">
              <LogOut className="w-3.5 h-3.5 text-ocean-900" />
              <span>Check-out</span>
            </div>
            <span className="text-sm font-bold text-ocean-900">
              {houseRules.checkOut}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200/80">
            <div className="flex items-center gap-1.5 text-xs text-sand-700 mb-1">
              <Users className="w-3.5 h-3.5 text-ocean-900" />
              <span>Capacidade</span>
            </div>
            <span className="text-sm font-bold text-ocean-900">
              Até {houseRules.maxGuests} pessoas
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200/80">
            <div className="flex items-center gap-1.5 text-xs text-sand-700 mb-1">
              <PawPrint className="w-3.5 h-3.5 text-ocean-900" />
              <span>Pets & Fumo</span>
            </div>
            <span className="text-xs font-bold text-ocean-900 block">
              {houseRules.petsAllowed ? "Pets permitidos" : "Não aceita pets"} •{" "}
              {houseRules.smokingAllowed ? "Permitido fumar" : "Proibido fumar"}
            </span>
          </div>
        </div>

        {/* Lista de Regras */}
        <ul className="space-y-2.5 text-sm text-sand-800">
          {!houseRules.smokingAllowed && (
            <li className="flex items-start gap-2.5">
              <CigaretteOff className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                Proibido fumar no interior do Studio e nas áreas fechadas do condomínio.
              </span>
            </li>
          )}
          {houseRules.customRules.map((rule) => (
            <li key={rule} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-lagoon-600 shrink-0 mt-2" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        {/* Aviso discreto quando ainda estiver usando regras padrão */}
        {houseRules.isDefaultPlaceholder && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-gold-100/70 border border-gold-500/30 text-xs text-sand-800">
            <Info className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
            <span>
              <strong>Orientações padrão do condomínio:</strong> detalhes adicionais de
              portaria, pulseiras de identificação e acesso às piscinas são enviados no
              comprovante logo após a confirmação da sua reserva.
            </span>
          </div>
        )}
      </motion.section>
    </div>
  );
}
