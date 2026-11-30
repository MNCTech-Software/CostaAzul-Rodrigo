"use client";

import { motion } from "framer-motion";
import { Compass, ExternalLink, MapPin, Navigation } from "lucide-react";
import { PROPERTY_CONFIG } from "@/config/property";

export function LocationSection() {
  const { identity, externalLinks, locationHighlights } = PROPERTY_CONFIG;

  return (
    <motion.section
      id="localizacao"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
      className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-200/80 shadow-xs space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-lagoon-600">
            Localização Privilegiada
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ocean-900 mt-1">
            {identity.city}, {identity.state} • Praia dos Carneiros
          </h2>
          <p className="text-sm text-sand-700 mt-1 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-lagoon-600 shrink-0" />
            <span>
              {identity.complexName} — CEP {identity.zipCode}
            </span>
          </p>
        </div>

        <a
          href={externalLinks.googleMapsDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-ocean-900 hover:bg-ocean-800 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-xs transition shrink-0"
        >
          <Navigation className="w-4 h-4 text-lagoon-100" />
          <span>Como Chegar (Google Maps)</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
        </a>
      </div>

      {/* Mapa Interativo Google Maps Embutido */}
      <div className="relative rounded-2xl overflow-hidden border border-sand-200 bg-sand-100 h-[300px] sm:h-[360px]">
        <iframe
          title={`Mapa de localização - ${identity.name}`}
          src={externalLinks.googleMapsEmbedUrl}
          className="w-full h-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>

      {/* Pontos de Interesse */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {locationHighlights.map((spot) => (
          <div
            key={spot.title}
            className="p-4 rounded-2xl bg-sand-50/80 border border-sand-200/70 flex items-start gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-lagoon-50 text-lagoon-600 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-ocean-900">
                  {spot.title}
                </span>
                <span className="text-[11px] font-semibold text-lagoon-600 bg-lagoon-50 px-2 py-0.5 rounded-full">
                  {spot.distance}
                </span>
              </div>
              <p className="text-xs text-sand-700 mt-1 leading-relaxed">
                {spot.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </motion.section>
  );
}
