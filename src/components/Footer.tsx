import Link from "next/link";
import { Lock, MapPin, Waves } from "lucide-react";
import { PROPERTY_CONFIG } from "@/config/property";

export function Footer() {
  const { identity } = PROPERTY_CONFIG;

  return (
    <footer className="bg-ocean-950 text-ocean-100 border-t border-ocean-900 mt-16 pb-24 lg:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Waves className="w-5 h-5 text-lagoon-500" />
            <span className="font-serif font-bold text-lg text-white">
              {identity.name}
            </span>
          </div>
          <p className="text-xs text-ocean-100/75 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-lagoon-500" />
            <span>
              {identity.complexName} • {identity.city}/{identity.state} • CEP{" "}
              {identity.zipCode}
            </span>
          </p>
          <p className="text-[11px] text-ocean-100/60">
            Motor de reservas próprio com sincronização bidirecional iCal (Airbnb &
            Booking.com) e pagamento seguro via Pix e Cartão.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-ocean-100/70 hover:text-white transition"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Painel do Anfitrião</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
