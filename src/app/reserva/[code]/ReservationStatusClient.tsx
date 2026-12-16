"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  QrCode,
  XCircle,
} from "lucide-react";
import { PROPERTY_CONFIG, buildWhatsAppUrl } from "@/config/property";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { formatBRL, formatDateBR } from "@/lib/pricing";

interface ReservationDetail {
  code: string;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
  startDate: string;
  endDate: string;
  nightsCount: number;
  guestsCount: number;
  guestName: string;
  subtotalAmount: number;
  cleaningFee: number;
  discountAmount: number;
  totalAmount: number;
  paymentProvider?: string;
  paymentMethod?: string;
  paymentUrl?: string;
  pixQrCode?: string;
  pixQrCodeBase64?: string;
  expiresAt?: string | null;
}

export function ReservationStatusClient() {
  const params = useParams<{ code: string }>();
  const code = params?.code || "";

  const [reservation, setReservation] = useState<ReservationDetail | null>(null);
  const [loading, setLoading] = useState(!IS_STATIC_PREVIEW);
  const [error, setError] = useState<string | null>(
    IS_STATIC_PREVIEW
      ? "Esta é uma prévia estática no GitHub Pages. A consulta de comprovantes em tempo real fica ativa na versão full-stack com banco de dados."
      : null
  );
  const [copiedPix, setCopiedPix] = useState(false);
  const [confirmingSandbox, setConfirmingSandbox] = useState(false);

  const loadReservation = useCallback(async () => {
    if (!code || IS_STATIC_PREVIEW) return;
    try {
      const res = await fetch(`/api/reservations/${code}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Reserva não encontrada.");
        return;
      }
      setReservation(data.reservation);
      setError(null);
    } catch {
      setError("Erro ao consultar os dados da reserva.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    loadReservation();
  }, [loadReservation]);

  useEffect(() => {
    if (IS_STATIC_PREVIEW || !reservation || reservation.status !== "PENDING_PAYMENT") return;
    const interval = setInterval(loadReservation, 5000);
    return () => clearInterval(interval);
  }, [reservation, loadReservation]);

  const handleCopyPix = async () => {
    if (!reservation?.pixQrCode) return;
    await navigator.clipboard.writeText(reservation.pixQrCode);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  const handleSandboxConfirm = async () => {
    if (IS_STATIC_PREVIEW) return;
    setConfirmingSandbox(true);
    try {
      const res = await fetch(`/api/reservations/${code}`, { method: "POST" });
      if (res.ok) {
        await loadReservation();
      }
    } finally {
      setConfirmingSandbox(false);
    }
  };

  const { identity, houseRules, externalLinks } = PROPERTY_CONFIG;

  return (
    <div className="min-h-screen bg-sand-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ocean-900 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar para {identity.name}</span>
        </Link>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 border border-sand-200 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-ocean-900 mx-auto" />
            <p className="text-sm text-sand-700">
              Carregando status da reserva {code}...
            </p>
          </div>
        ) : error || !reservation ? (
          <div className="bg-white rounded-3xl p-8 border border-sand-200 text-center space-y-3">
            <XCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <h1 className="font-serif text-2xl font-bold text-ocean-900">
              {IS_STATIC_PREVIEW ? "Prévia Estática" : "Reserva não encontrada"}
            </h1>
            <p className="text-sm text-sand-700">{error}</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
            {/* Cabeçalho de Status */}
            <div
              className={`p-6 sm:p-8 text-white ${
                reservation.status === "CONFIRMED"
                  ? "bg-gradient-to-r from-ocean-900 to-lagoon-600"
                  : reservation.status === "PENDING_PAYMENT"
                    ? "bg-ocean-900"
                    : "bg-sand-800"
              }`}
            >
              <div className="flex items-center justify-between flex-wrap gap-3">
                <span className="text-xs font-bold uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full">
                  Código {reservation.code}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  {reservation.status === "CONFIRMED" && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-lagoon-100" />
                      Confirmada
                    </>
                  )}
                  {reservation.status === "PENDING_PAYMENT" && (
                    <>
                      <Clock className="w-4 h-4 text-gold-100" />
                      Aguardando Pagamento
                    </>
                  )}
                  {(reservation.status === "CANCELLED" ||
                    reservation.status === "EXPIRED") && (
                    <>
                      <XCircle className="w-4 h-4 text-rose-200" />
                      {reservation.status === "EXPIRED"
                        ? "Expirada"
                        : "Cancelada"}
                    </>
                  )}
                </span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-4">
                {reservation.status === "CONFIRMED"
                  ? `Sua estadia está confirmada, ${reservation.guestName.split(" ")[0]}!`
                  : reservation.status === "PENDING_PAYMENT"
                    ? "Finalize o pagamento para confirmar sua estadia"
                    : "Esta solicitação de reserva não está mais ativa"}
              </h1>
              <p className="text-xs sm:text-sm text-ocean-100 mt-1">
                {identity.name} • {identity.city}/{identity.state} (CEP{" "}
                {identity.zipCode})
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Datas & Resumo */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[11px] font-semibold uppercase text-sand-700 block">
                    Check-in
                  </span>
                  <span className="font-bold text-ocean-900 text-sm block mt-0.5">
                    {formatDateBR(reservation.startDate)}
                  </span>
                  <span className="text-[11px] text-sand-700">
                    {houseRules.checkIn}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[11px] font-semibold uppercase text-sand-700 block">
                    Check-out
                  </span>
                  <span className="font-bold text-ocean-900 text-sm block mt-0.5">
                    {formatDateBR(reservation.endDate)}
                  </span>
                  <span className="text-[11px] text-sand-700">
                    {houseRules.checkOut}
                  </span>
                </div>

                <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[11px] font-semibold uppercase text-sand-700 block">
                    Estadia
                  </span>
                  <span className="font-bold text-ocean-900 text-sm block mt-0.5">
                    {reservation.nightsCount}{" "}
                    {reservation.nightsCount === 1 ? "noite" : "noites"}
                  </span>
                  <span className="text-[11px] text-sand-700">
                    {reservation.guestsCount}{" "}
                    {reservation.guestsCount === 1 ? "hóspede" : "hóspedes"}
                  </span>
                </div>
              </div>

              {/* Resumo Financeiro */}
              <div className="rounded-2xl bg-ocean-50/70 border border-ocean-100 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-sand-800">
                  <span>Diárias ({reservation.nightsCount} noites)</span>
                  <span>{formatBRL(reservation.subtotalAmount)}</span>
                </div>
                <div className="flex justify-between text-sand-800">
                  <span>Taxa de limpeza</span>
                  <span>{formatBRL(reservation.cleaningFee)}</span>
                </div>
                {reservation.discountAmount > 0 && (
                  <div className="flex justify-between text-lagoon-600 font-semibold">
                    <span>Desconto reserva direta</span>
                    <span>- {formatBRL(reservation.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-ocean-900 text-base pt-2 border-t border-ocean-900/15">
                  <span>Total</span>
                  <span>{formatBRL(reservation.totalAmount)}</span>
                </div>
              </div>

              {/* Bloco de Pagamento Pendente */}
              {reservation.status === "PENDING_PAYMENT" && (
                <div className="rounded-2xl border border-sand-200 bg-sand-50 p-5 space-y-4">
                  {reservation.pixQrCode && (
                    <div className="space-y-3 text-center">
                      {reservation.pixQrCodeBase64 ? (
                        <img
                          src={`data:image/png;base64,${reservation.pixQrCodeBase64}`}
                          alt="QR Code Pix"
                          className="w-44 h-44 mx-auto rounded-xl bg-white p-2 border border-sand-200"
                        />
                      ) : (
                        <QrCode className="w-12 h-12 text-ocean-900 mx-auto" />
                      )}
                      <div className="p-2.5 rounded-xl bg-white border border-sand-200 text-xs font-mono break-all text-left">
                        {reservation.pixQrCode}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPix}
                        className="w-full bg-lagoon-600 hover:bg-lagoon-500 text-white font-semibold text-sm py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {copiedPix ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Pix Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>Copiar Código Pix</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {reservation.paymentUrl &&
                    reservation.paymentMethod !== "PIX" && (
                      <a
                        href={reservation.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-ocean-900 hover:bg-ocean-800 text-white font-bold text-sm py-3.5 rounded-xl flex items-center justify-center gap-2"
                      >
                        <span>Abrir Checkout de Pagamento</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                  {reservation.paymentProvider === "mock" && (
                    <button
                      type="button"
                      disabled={confirmingSandbox}
                      onClick={handleSandboxConfirm}
                      className="w-full bg-gold-500 hover:bg-gold-600 text-ocean-950 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                    >
                      {confirmingSandbox
                        ? "Confirmando..."
                        : "Simular Aprovação Sandbox (Teste)"}
                    </button>
                  )}
                </div>
              )}

              {/* Ações Úteis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <a
                  href={externalLinks.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-sand-200 hover:border-ocean-900/40 text-sm font-semibold text-ocean-900 transition"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Como Chegar no Maps</span>
                </a>

                <a
                  href={buildWhatsAppUrl(
                    `Olá! Tenho a reserva ${reservation.code} no ${identity.name} (${formatDateBR(reservation.startDate)} a ${formatDateBR(reservation.endDate)}) e gostaria de falar com o anfitrião.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-lagoon-600 hover:bg-lagoon-500 text-white text-sm font-semibold transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Falar no WhatsApp</span>
                </a>
              </div>

              <div className="text-xs text-sand-700 flex items-start gap-2 pt-2 border-t border-sand-100">
                <MapPin className="w-4 h-4 text-lagoon-600 shrink-0 mt-0.5" />
                <span>
                  {identity.complexName}, {identity.city} - {identity.state}, CEP{" "}
                  {identity.zipCode}. Em caso de dúvidas sobre cadastro na portaria,
                  envie seu código de reserva ({reservation.code}) pelo WhatsApp.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
