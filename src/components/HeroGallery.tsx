"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  MapPin,
  Share2,
  Star,
  X,
  Check,
  Navigation,
} from "lucide-react";
import { PROPERTY_CONFIG } from "@/config/property";
import { withBasePath } from "@/lib/base-path";

export function HeroGallery() {
  const { identity, photos, externalLinks } = PROPERTY_CONFIG;

  const sortedPhotos = [...photos].sort((a, b) =>
    a.isCover === b.isCover ? 0 : a.isCover ? -1 : 1
  );
  const coverPhoto = sortedPhotos[0];
  const secondaryPhotos = sortedPhotos.slice(1, 5);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);

  const nextPhoto = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? 0 : (prev + 1) % sortedPhotos.length
    );
  }, [sortedPhotos.length]);

  const prevPhoto = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null
        ? 0
        : (prev - 1 + sortedPhotos.length) % sortedPhotos.length
    );
  }, [sortedPhotos.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") nextPhoto();
      if (e.key === "ArrowLeft") prevPhoto();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex, nextPhoto, prevPhoto]);

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: identity.name,
          text: identity.tagline,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {
      // Usuário cancelou compartilhamento
    }
  };

  return (
    <section id="galeria" className="pt-6 sm:pt-8 pb-4">
      {/* Cabeçalho do Hero */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-3 mb-5"
      >
        {/* Badge de Prova Social Google */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 bg-white border border-gold-500/40 text-ocean-900 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-xs">
            <Star className="w-3.5 h-3.5 fill-gold-500 text-gold-500" />
            <span>{identity.socialProof.googleRatingLabel}</span>
            <span className="text-sand-700 font-normal">
              ({identity.socialProof.googleReviewCount} avaliações iniciais)
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 bg-lagoon-50 border border-lagoon-600/20 text-lagoon-600 px-3 py-1.5 rounded-full text-xs font-semibold">
            Studio Exclusivo • Reserva Direta Segura
          </span>
        </div>

        {/* Título + Ações Rápidas */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-ocean-900 tracking-tight leading-tight">
              {identity.name}
            </h1>
            <p className="text-sm sm:text-base text-sand-700 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-medium text-sand-900">
                <MapPin className="w-4 h-4 text-lagoon-600 shrink-0" />
                {identity.neighborhood} • {identity.city}/{identity.state} (CEP{" "}
                {identity.zipCode})
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={externalLinks.googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-sand-200 hover:border-ocean-900/30 text-xs sm:text-sm font-medium text-sand-900 transition"
            >
              <Navigation className="w-3.5 h-3.5 text-ocean-900" />
              <span>Como Chegar</span>
            </a>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-sand-200 hover:border-ocean-900/30 text-xs sm:text-sm font-medium text-sand-900 transition cursor-pointer"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5 text-lagoon-600" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-ocean-900" />
                  <span>Compartilhar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Grid Estilo Airbnb (1 Foto Principal + 4 Secundárias) */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.08 }}
        className="relative rounded-3xl overflow-hidden shadow-md border border-sand-200/80 bg-sand-200"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-1.5 sm:gap-2 h-[320px] sm:h-[420px] lg:h-[480px]">
          {/* Foto Principal (Capa) */}
          {coverPhoto && (
            <button
              type="button"
              onClick={() => openLightbox(0)}
              className="relative md:col-span-2 md:row-span-2 overflow-hidden group text-left cursor-pointer focus:outline-none"
            >
              <img
                src={withBasePath(coverPhoto.url)}
                alt={coverPhoto.alt}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ocean-950/45 via-transparent to-transparent" />
              <span className="absolute top-4 left-4 bg-ocean-950/70 backdrop-blur-md text-white text-[11px] font-semibold px-3 py-1 rounded-full">
                {coverPhoto.category}
              </span>
              {coverPhoto.caption && (
                <span className="absolute bottom-4 left-4 right-16 text-white text-xs sm:text-sm font-medium drop-shadow-sm line-clamp-1">
                  {coverPhoto.caption}
                </span>
              )}
            </button>
          )}

          {/* 4 Fotos Secundárias (visíveis em md+) */}
          {secondaryPhotos.map((photo, idx) => (
            <button
              key={photo.url + idx}
              type="button"
              onClick={() => openLightbox(idx + 1)}
              className="hidden md:block relative overflow-hidden group cursor-pointer focus:outline-none"
            >
              <img
                src={withBasePath(photo.url)}
                alt={photo.alt}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-ocean-950/0 group-hover:bg-ocean-950/15 transition-colors" />
              <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-ocean-900 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                {photo.category}
              </span>
            </button>
          ))}
        </div>

        {/* Botão Flutuante "Ver todas as fotos" */}
        <button
          type="button"
          onClick={() => openLightbox(0)}
          className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-ocean-900 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-sand-200 flex items-center gap-2 transition active:scale-95 cursor-pointer"
        >
          <Grid2X2 className="w-4 h-4 text-ocean-900" />
          <span>Ver todas as {sortedPhotos.length} fotos</span>
        </button>
      </motion.div>

      {/* Miniaturas rápidas no Mobile */}
      <div className="flex md:hidden gap-2 overflow-x-auto no-scrollbar pt-2.5">
        {sortedPhotos.map((photo, idx) => (
          <button
            key={photo.url + "-mob-" + idx}
            type="button"
            onClick={() => openLightbox(idx)}
            className="shrink-0 w-24 h-18 rounded-xl overflow-hidden border border-sand-200 relative"
          >
            <img
              src={withBasePath(photo.url)}
              alt={photo.alt}
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-1 left-1 bg-ocean-950/75 text-white text-[9px] px-1.5 py-0.5 rounded">
              {photo.category}
            </span>
          </button>
        ))}
      </div>

      {/* Modal Lightbox Fullscreen */}
      <AnimatePresence>
        {lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ocean-950/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
            onClick={closeLightbox}
          >
            {/* Topo do Lightbox */}
            <div
              className="flex items-center justify-between text-white max-w-6xl w-full mx-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <span className="text-xs sm:text-sm font-semibold bg-white/10 px-3 py-1 rounded-full">
                  {lightboxIndex + 1} / {sortedPhotos.length}
                </span>
                <span className="text-xs sm:text-sm text-sand-200 font-medium">
                  {sortedPhotos[lightboxIndex]?.category}
                </span>
              </div>

              <button
                type="button"
                onClick={closeLightbox}
                aria-label="Fechar galeria"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Foto Central */}
            <div
              className="relative flex-1 flex items-center justify-center max-w-6xl w-full mx-auto my-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Foto anterior"
                className="absolute left-0 sm:left-2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <motion.img
                key={sortedPhotos[lightboxIndex]?.url}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                src={withBasePath(sortedPhotos[lightboxIndex]?.url || "")}
                alt={sortedPhotos[lightboxIndex]?.alt}
                className="max-h-[70vh] max-w-full rounded-2xl object-contain shadow-2xl"
              />

              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Próxima foto"
                className="absolute right-0 sm:right-2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Legenda + Miniaturas */}
            <div
              className="max-w-4xl w-full mx-auto space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-center text-xs sm:text-sm text-sand-100">
                {sortedPhotos[lightboxIndex]?.caption ||
                  sortedPhotos[lightboxIndex]?.alt}
              </p>
              <div className="flex justify-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {sortedPhotos.map((p, idx) => (
                  <button
                    key={p.url + "-lb-" + idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                      idx === lightboxIndex
                        ? "border-gold-500 opacity-100"
                        : "border-transparent opacity-50 hover:opacity-80"
                    }`}
                  >
                    <img
                      src={withBasePath(p.url)}
                      alt={p.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
