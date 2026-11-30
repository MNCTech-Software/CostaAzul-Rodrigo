"use client";

import { useState } from "react";
import { Header } from "./Header";
import { HeroGallery } from "./HeroGallery";
import { AmenitiesAndRules } from "./AmenitiesAndRules";
import { LocationSection } from "./LocationSection";
import { AlternativeChannels } from "./AlternativeChannels";
import { BookingWidget } from "./BookingWidget";
import { Footer } from "./Footer";

export function LandingClient() {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleOpenBooking = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDrawerOpen(true);
    } else {
      document
        .getElementById("motor-reservas")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header onOpenBooking={handleOpenBooking} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <HeroGallery />

        {/* Layout 2 Colunas no Desktop: Conteúdo (8 cols) + Motor de Reservas Sticky (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 mt-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8 space-y-10">
            <AmenitiesAndRules />
            <LocationSection />
            <AlternativeChannels onFocusDirectBooking={handleOpenBooking} />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <BookingWidget
              mobileDrawerOpen={mobileDrawerOpen}
              onMobileDrawerChange={setMobileDrawerOpen}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
