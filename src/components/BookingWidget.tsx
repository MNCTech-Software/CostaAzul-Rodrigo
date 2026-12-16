"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DayPicker, DateRange } from "react-day-picker";
import { ptBR } from "date-fns/locale";
import {
  AlertCircle,
  BadgePercent,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { PROPERTY_CONFIG } from "@/config/property";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import {
  calculateStayPrice,
  formatBRL,
  formatDateBR,
  formatLocalDateToIso,
  parseIsoToLocalDate,
} from "@/lib/pricing";
import { formatCpfMask, formatPhoneMask, isValidCpf } from "@/lib/validators";

interface BlockedRange {
  id: string;
  startDate: string;
  endDate: string;
  source: string;
  status: string;
}

interface CheckoutSuccessState {
  reservationCode: string;
  expiresAt: string;
  totalAmount: number;
  startDate: string;
  endDate: string;
  nights: number;
  payment: {
    provider: string;
    method: "PIX" | "CREDIT_CARD";
    paymentUrl?: string;
    pixQrCode?: string;
    pixQrCodeBase64?: string;
    isSandbox?: boolean;
  };
  confirmed?: boolean;
}

interface BookingWidgetProps {
  mobileDrawerOpen: boolean;
  onMobileDrawerChange: (open: boolean) => void;
}

export function BookingWidget({
  mobileDrawerOpen,
  onMobileDrawerChange,
}: BookingWidgetProps) {
  const { pricing, houseRules } = PROPERTY_CONFIG;

  // Disponibilidade em tempo real (Site + Airbnb + Booking + Bloqueios Manuais)
  const [blockedRanges, setBlockedRanges] = useState<BlockedRange[]>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);

  // Seleção de datas e etapas
  const [range, setRange] = useState<DateRange | undefined>(undefined);
  const [dateWarning, setDateWarning] = useState<string | null>(null);
  const [step, setStep] = useState<"dates" | "guest" | "payment">("dates");

  // Formulário do hóspede
  const [guestsCount, setGuestsCount] = useState(2);
  const [guestName, setGuestName] = useState("");
  const [guestCpf, setGuestCpf] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");

  // Submissão & Checkout
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [checkoutData, setCheckoutData] = useState<CheckoutSuccessState | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [simulatingSandbox, setSimulatingSandbox] = useState(false);

  const fetchAvailability = useCallback(async () => {
    if (IS_STATIC_PREVIEW) {
      setLoadingAvailability(false);
      return;
    }
    setLoadingAvailability(true);
    try {
      const res = await fetch("/api/availability", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setBlockedRanges(data.blockedRanges || []);
        setDbConfigured(data.databaseConfigured !== false);
      }
    } catch {
      // Silencioso no client; usuário pode tentar atualizar novamente
    } finally {
      setLoadingAvailability(false);
    }
  }, []);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  // Conjunto de todas as noites ocupadas (YYYY-MM-DD)
  const blockedNightsSet = useMemo(() => {
    const set = new Set<string>();
    for (const r of blockedRanges) {
      const cur = parseIsoToLocalDate(r.startDate);
      const end = parseIsoToLocalDate(r.endDate);
      while (cur < end) {
        set.add(formatLocalDateToIso(cur));
        cur.setDate(cur.getDate() + 1);
      }
    }
    return set;
  }, [blockedRanges]);

  const blockedDatesArray = useMemo(
    () => Array.from(blockedNightsSet).map((iso) => parseIsoToLocalDate(iso)),
    [blockedNightsSet]
  );

  const todayLocal = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  // Verifica se algum dia entre from (inclusivo) e to (exclusivo) está ocupado
  const rangeHasBlockedNight = useCallback(
    (from: Date, to: Date): boolean => {
      const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
      const end = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 12);
      while (cur < end) {
        if (blockedNightsSet.has(formatLocalDateToIso(cur))) {
          return true;
        }
        cur.setDate(cur.getDate() + 1);
      }
      return false;
    },
    [blockedNightsSet]
  );

  // Permite que o hóspede selecione um dia de check-out que coincide com o check-in de outra reserva
  const isDayDisabled = useCallback(
    (day: Date) => {
      const normalizedDay = new Date(day.getFullYear(), day.getMonth(), day.getDate());
      if (normalizedDay < todayLocal) return true;

      const iso = formatLocalDateToIso(normalizedDay);
      if (!blockedNightsSet.has(iso)) return false;

      // Se já existe data de check-in selecionada (sem check-out ainda), permite
      // clicar no primeiro dia bloqueado subsequente como data de CHECK-OUT
      if (range?.from && !range?.to && normalizedDay > range.from) {
        if (!rangeHasBlockedNight(range.from, normalizedDay)) {
          return false;
        }
      }
      return true;
    },
    [todayLocal, blockedNightsSet, range, rangeHasBlockedNight]
  );

  const handleRangeSelect = (nextRange: DateRange | undefined) => {
    setDateWarning(null);
    setFormError(null);

    if (!nextRange?.from) {
      setRange(undefined);
      return;
    }

    if (nextRange.from && nextRange.to) {
      const fromIso = formatLocalDateToIso(nextRange.from);
      const toIso = formatLocalDateToIso(nextRange.to);

      if (fromIso === toIso) {
        setRange({ from: nextRange.from, to: undefined });
        return;
      }

      if (rangeHasBlockedNight(nextRange.from, nextRange.to)) {
        setDateWarning(
          "O período selecionado cruza datas já reservadas. Escolha um intervalo livre."
        );
        setRange({ from: nextRange.from, to: undefined });
        return;
      }

      const calc = calculateStayPrice(fromIso, toIso);
      if (calc.nights < pricing.minNights) {
        setDateWarning(
          `A estadia mínima neste Studio é de ${pricing.minNights} noites.`
        );
      }
    }

    setRange(nextRange);
  };

  // Cálculo em tempo real
  const priceBreakdown = useMemo(() => {
    if (!range?.from || !range?.to) return null;
    const startIso = formatLocalDateToIso(range.from);
    const endIso = formatLocalDateToIso(range.to);
    if (startIso === endIso) return null;
    try {
      return calculateStayPrice(startIso, endIso);
    } catch {
      return null;
    }
  }, [range]);

  const canProceedToGuest =
    Boolean(priceBreakdown) &&
    (priceBreakdown?.nights || 0) >= pricing.minNights &&
    !dateWarning;

  // Contador regressivo de 30 minutos durante a etapa de pagamento
  useEffect(() => {
    if (!checkoutData || checkoutData.confirmed) return;

    const updateCountdown = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(checkoutData.expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(diff);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [checkoutData]);

  // Polling leve a cada 5s para detectar confirmação instantânea de Pix via Webhook
  useEffect(() => {
    if (IS_STATIC_PREVIEW || !checkoutData || checkoutData.confirmed) return;

    const poll = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/reservations/${checkoutData.reservationCode}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data?.reservation?.status === "CONFIRMED") {
          setCheckoutData((prev) => (prev ? { ...prev, confirmed: true } : prev));
          fetchAvailability();
        }
      } catch {
        // Ignora erro transitório de rede no polling
      }
    }, 5000);

    return () => clearInterval(poll);
  }, [checkoutData, fetchAvailability]);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!range?.from || !range?.to || !priceBreakdown) {
      setFormError("Selecione as datas de check-in e check-out.");
      return;
    }

    if (!isValidCpf(guestCpf)) {
      setFormError(
        "CPF inválido. Informe um CPF válido (obrigatório para Pix e portaria do Villa Carneiros)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const startIso = formatLocalDateToIso(range.from);
      const endIso = formatLocalDateToIso(range.to);

      if (IS_STATIC_PREVIEW) {
        const previewCode = `VC-DEMO-${Math.random()
          .toString(36)
          .slice(2, 6)
          .toUpperCase()}`;
        const expiresAt = new Date(
          Date.now() + (pricing.holdExpirationMinutes || 30) * 60 * 1000
        ).toISOString();

        setCheckoutData({
          reservationCode: previewCode,
          expiresAt,
          totalAmount: priceBreakdown.totalAmount,
          startDate: startIso,
          endDate: endIso,
          nights: priceBreakdown.nights,
          payment: {
            provider: "preview",
            method: paymentMethod,
            pixQrCode:
              paymentMethod === "PIX"
                ? `00020126580014BR.GOV.BCB.PIX0136COSTA-AZUL-VILLA-CARNEIROS-PREVIEW5204000053039865802BR5925COSTA AZUL VILLA CARNEIROS6009TAMANDARE62070503${previewCode}6304DEMO`
                : undefined,
            isSandbox: true,
          },
        });
        setStep("payment");
        return;
      }

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: startIso,
          endDate: endIso,
          guestsCount,
          guestName,
          guestCpf,
          guestEmail,
          guestPhone,
          paymentMethod,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setFormError(data.error || "Não foi possível iniciar o pagamento.");
        if (response.status === 409) {
          fetchAvailability();
        }
        return;
      }

      setCheckoutData({
        reservationCode: data.reservationCode,
        expiresAt: data.expiresAt,
        totalAmount: data.breakdown.totalAmount,
        startDate: startIso,
        endDate: endIso,
        nights: data.breakdown.nights,
        payment: data.payment,
      });
      setStep("payment");
      fetchAvailability();
    } catch {
      setFormError("Falha de conexão com o servidor. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPix = async () => {
    if (!checkoutData?.payment.pixQrCode) return;
    try {
      await navigator.clipboard.writeText(checkoutData.payment.pixQrCode);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      // Fallback silencioso
    }
  };

  const handleSimulateSandboxApproval = async () => {
    if (!checkoutData) return;
    if (IS_STATIC_PREVIEW) {
      setCheckoutData((prev) => (prev ? { ...prev, confirmed: true } : prev));
      return;
    }
    setSimulatingSandbox(true);
    try {
      const res = await fetch(`/api/reservations/${checkoutData.reservationCode}`, {
        method: "POST",
      });
      if (res.ok) {
        setCheckoutData((prev) => (prev ? { ...prev, confirmed: true } : prev));
        fetchAvailability();
      }
    } finally {
      setSimulatingSandbox(false);
    }
  };

  const resetBookingFlow = () => {
    setCheckoutData(null);
    setRange(undefined);
    setStep("dates");
    setFormError(null);
    setDateWarning(null);
  };

  const formattedCountdown = `${String(Math.floor(remainingSeconds / 60)).padStart(
    2,
    "0"
  )}:${String(remainingSeconds % 60).padStart(2, "0")}`;

  // Conteúdo compartilhado entre o Card Sticky (Desktop) e o Drawer (Mobile)
  const widgetContent = (
    <div className="space-y-5">
      {/* Cabeçalho de Preço */}
      <div className="flex items-start justify-between gap-3 border-b border-sand-200/80 pb-4">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif text-2xl sm:text-3xl font-bold text-ocean-900">
              {formatBRL(pricing.baseNightlyRate)}
            </span>
            <span className="text-xs text-sand-700 font-medium">/ noite</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-lagoon-600 mt-1">
            <BadgePercent className="w-3.5 h-3.5" />
            {pricing.directBookingDiscountPercent}% OFF reservando direto aqui
          </span>
        </div>

        <button
          type="button"
          onClick={fetchAvailability}
          title="Atualizar disponibilidade em tempo real"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-sand-700 hover:text-ocean-900 bg-sand-100 hover:bg-sand-200/70 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
        >
          <RefreshCw
            className={`w-3 h-3 ${loadingAvailability ? "animate-spin" : ""}`}
          />
          <span>Sync</span>
        </button>
      </div>

      {/* ETAPA 1: CALENDÁRIO & SIMULAÇÃO */}
      {step === "dates" && (
        <div className="space-y-4">
          {/* Resumo das Datas Selecionadas */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-sand-50 border border-sand-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sand-700 block">
                Check-in
              </span>
              <span className="text-sm font-semibold text-ocean-900">
                {range?.from
                  ? formatDateBR(formatLocalDateToIso(range.from))
                  : "Selecione"}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-sand-50 border border-sand-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sand-700 block">
                Check-out
              </span>
              <span className="text-sm font-semibold text-ocean-900">
                {range?.to
                  ? formatDateBR(formatLocalDateToIso(range.to))
                  : "Selecione"}
              </span>
            </div>
          </div>

          {/* Calendário react-day-picker */}
          <div className="rounded-2xl border border-sand-200 bg-white p-3 flex flex-col items-center">
            <DayPicker
              mode="range"
              locale={ptBR}
              selected={range}
              onSelect={handleRangeSelect}
              disabled={isDayDisabled}
              modifiers={{ blockedNight: blockedDatesArray }}
              modifiersClassNames={{ blockedNight: "rdp-blocked-night" }}
              startMonth={todayLocal}
              className="rdp-villa"
              showOutsideDays={false}
            />

            <div className="w-full flex items-center justify-between text-[11px] text-sand-700 pt-2.5 mt-1 border-t border-sand-100 px-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-sand-100 border border-sand-300 inline-block" />
                Ocupado (Site / Airbnb / Booking)
              </span>
              <span>Mín. {pricing.minNights} noites</span>
            </div>
          </div>

          {dateWarning && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{dateWarning}</span>
            </div>
          )}

          {/* Seletor de Hóspedes */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-sand-50 border border-sand-200">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-ocean-900" />
              <span className="text-xs font-semibold text-sand-900">
                Hóspedes (máx. {houseRules.maxGuests})
              </span>
            </div>
            <select
              value={guestsCount}
              onChange={(e) => setGuestsCount(Number(e.target.value))}
              className="bg-white border border-sand-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-ocean-900 focus:outline-none focus:border-ocean-900"
            >
              {Array.from({ length: houseRules.maxGuests }, (_, i) => i + 1).map(
                (n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Hóspede" : "Hóspedes"}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Detalhamento de Valores em Tempo Real */}
          {priceBreakdown && (
            <div className="rounded-2xl bg-ocean-50/80 border border-ocean-100 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-sand-800">
                <span>
                  {priceBreakdown.nights}{" "}
                  {priceBreakdown.nights === 1 ? "noite" : "noites"} (média{" "}
                  {formatBRL(priceBreakdown.averageNightlyRate)})
                </span>
                <span className="font-semibold">
                  {formatBRL(priceBreakdown.nightsSubtotal)}
                </span>
              </div>

              {priceBreakdown.weekendNights > 0 && (
                <div className="text-[11px] text-sand-700 pl-2 border-l-2 border-ocean-900/20">
                  {priceBreakdown.weekdayNights > 0 && (
                    <span>
                      {priceBreakdown.weekdayNights}x semana (
                      {formatBRL(priceBreakdown.baseNightlyRate)}) •{" "}
                    </span>
                  )}
                  <span>
                    {priceBreakdown.weekendNights}x fim de semana (
                    {formatBRL(priceBreakdown.weekendNightlyRate)})
                  </span>
                </div>
              )}

              <div className="flex justify-between text-sand-800">
                <span>Taxa única de limpeza e enxoval</span>
                <span className="font-semibold">
                  {formatBRL(priceBreakdown.cleaningFee)}
                </span>
              </div>

              <div className="flex justify-between text-lagoon-600 font-semibold">
                <span>
                  Desconto Reserva Direta ({priceBreakdown.directDiscountPercent}%)
                </span>
                <span>- {formatBRL(priceBreakdown.directDiscountAmount)}</span>
              </div>

              <div className="flex justify-between items-baseline pt-2.5 border-t border-ocean-900/15 text-sm font-bold text-ocean-900">
                <span>Total Final</span>
                <span className="text-lg">{formatBRL(priceBreakdown.totalAmount)}</span>
              </div>

              {priceBreakdown.estimatedSavingsVsOta > 0 && (
                <div className="flex items-center gap-1.5 text-[11px] text-lagoon-600 bg-white/90 rounded-lg px-2.5 py-1.5 font-medium">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Economia estimada de{" "}
                    <strong>{formatBRL(priceBreakdown.estimatedSavingsVsOta)}</strong>{" "}
                    frente a taxas de Airbnb/Booking!
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!canProceedToGuest}
            onClick={() => setStep("guest")}
            className="w-full bg-ocean-900 hover:bg-ocean-800 disabled:bg-sand-300 disabled:text-sand-700 text-white font-bold py-3.5 px-4 rounded-2xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            <CalendarDays className="w-4 h-4" />
            <span>
              {canProceedToGuest
                ? "Continuar para Dados do Hóspede"
                : `Selecione ao menos ${pricing.minNights} noites`}
            </span>
          </button>

          {!dbConfigured && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              Aviso técnico: configure <code>DATABASE_URL</code> no <code>.env</code>{" "}
              para habilitar gravação de reservas e sincronização iCal em produção.
            </p>
          )}
        </div>
      )}

      {/* ETAPA 2: FORMULÁRIO DO HÓSPEDE & FORMA DE PAGAMENTO */}
      {step === "guest" && priceBreakdown && range?.from && range?.to && (
        <form onSubmit={handleCheckoutSubmit} className="space-y-4">
          <div className="flex items-center justify-between bg-ocean-50 border border-ocean-100 rounded-xl px-3.5 py-2.5 text-xs">
            <div>
              <span className="font-bold text-ocean-900 block">
                {formatDateBR(formatLocalDateToIso(range.from))} →{" "}
                {formatDateBR(formatLocalDateToIso(range.to))}
              </span>
              <span className="text-sand-700">
                {priceBreakdown.nights} noites • {guestsCount}{" "}
                {guestsCount === 1 ? "hóspede" : "hóspedes"} •{" "}
                <strong className="text-ocean-900">
                  {formatBRL(priceBreakdown.totalAmount)}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep("dates")}
              className="text-ocean-900 font-semibold underline cursor-pointer"
            >
              Alterar
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-sand-800 mb-1">
                Nome completo *
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ex: Maria Clara Oliveira"
                className="w-full rounded-xl border border-sand-300 bg-sand-50/70 px-3.5 py-2.5 text-sm text-sand-900 focus:outline-none focus:border-ocean-900 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-sand-800 mb-1">
                  CPF * <span className="font-normal text-sand-700">(Pix & Portaria)</span>
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={guestCpf}
                  onChange={(e) => setGuestCpf(formatCpfMask(e.target.value))}
                  placeholder="000.000.000-00"
                  className="w-full rounded-xl border border-sand-300 bg-sand-50/70 px-3.5 py-2.5 text-sm text-sand-900 focus:outline-none focus:border-ocean-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-sand-800 mb-1">
                  WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  inputMode="tel"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(formatPhoneMask(e.target.value))}
                  placeholder="(81) 99999-9999"
                  className="w-full rounded-xl border border-sand-300 bg-sand-50/70 px-3.5 py-2.5 text-sm text-sand-900 focus:outline-none focus:border-ocean-900 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-sand-800 mb-1">
                E-mail *
              </label>
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="voce@email.com"
                className="w-full rounded-xl border border-sand-300 bg-sand-50/70 px-3.5 py-2.5 text-sm text-sand-900 focus:outline-none focus:border-ocean-900 focus:bg-white"
              />
            </div>

            {/* Seleção do Método de Pagamento */}
            <div>
              <span className="block text-xs font-semibold text-sand-800 mb-1.5">
                Forma de pagamento
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("PIX")}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    paymentMethod === "PIX"
                      ? "border-ocean-900 bg-ocean-50 ring-1 ring-ocean-900"
                      : "border-sand-200 bg-white hover:border-sand-300"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs text-ocean-900">
                    <QrCode className="w-4 h-4 text-lagoon-600" />
                    <span>Pix Instantâneo</span>
                  </div>
                  <span className="text-[11px] text-sand-700 block mt-0.5">
                    QR Code imediato
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CREDIT_CARD")}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    paymentMethod === "CREDIT_CARD"
                      ? "border-ocean-900 bg-ocean-50 ring-1 ring-ocean-900"
                      : "border-sand-200 bg-white hover:border-sand-300"
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs text-ocean-900">
                    <CreditCard className="w-4 h-4 text-ocean-900" />
                    <span>Cartão de Crédito</span>
                  </div>
                  <span className="text-[11px] text-sand-700 block mt-0.5">
                    Checkout seguro
                  </span>
                </button>
              </div>
            </div>
          </div>

          {formError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-ocean-900 hover:bg-ocean-800 disabled:opacity-60 text-white font-bold py-3.5 px-4 rounded-2xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Travando datas e gerando pagamento...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-gold-100" />
                <span>
                  Reservar e Pagar {formatBRL(priceBreakdown.totalAmount)}
                </span>
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-sand-700 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-lagoon-600" />
            <span>
              Suas datas ficam bloqueadas exclusivamente por{" "}
              {pricing.holdExpirationMinutes} min durante o pagamento.
            </span>
          </p>
        </form>
      )}

      {/* ETAPA 3: PAGAMENTO PENDENTE (TRAVA 30 MIN) OU CONFIRMADO */}
      {step === "payment" && checkoutData && (
        <div className="space-y-4">
          {checkoutData.confirmed ? (
            <div className="rounded-2xl bg-lagoon-50 border border-lagoon-500/40 p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-lagoon-600 text-white flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-lagoon-600">
                  Pagamento Confirmado
                </span>
                <h3 className="font-serif text-xl font-bold text-ocean-900 mt-0.5">
                  Reserva {checkoutData.reservationCode} Garantida!
                </h3>
                <p className="text-xs text-sand-700 mt-1">
                  {formatDateBR(checkoutData.startDate)} a{" "}
                  {formatDateBR(checkoutData.endDate)} ({checkoutData.nights}{" "}
                  noites). Suas datas já foram bloqueadas no site e no feed iCal
                  Airbnb/Booking.
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href={
                    IS_STATIC_PREVIEW
                      ? "/reserva/demo"
                      : `/reserva/${checkoutData.reservationCode}`
                  }
                  className="w-full bg-ocean-900 hover:bg-ocean-800 text-white font-semibold text-xs py-3 rounded-xl transition text-center"
                >
                  Ver Comprovante Completo
                </Link>
                <button
                  type="button"
                  onClick={resetBookingFlow}
                  className="text-xs text-sand-700 hover:text-ocean-900 underline cursor-pointer"
                >
                  Fazer outra simulação
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Banner de Trava de 30 Minutos */}
              <div className="rounded-2xl bg-ocean-900 text-white p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-gold-100">
                    Código: {checkoutData.reservationCode}
                  </span>
                  <span className="inline-flex items-center gap-1 bg-white/15 px-2.5 py-0.5 rounded-full font-mono font-bold">
                    <Clock className="w-3 h-3 text-gold-100" />
                    {formattedCountdown}
                  </span>
                </div>
                <p className="text-xs text-ocean-100">
                  Suas datas ({formatDateBR(checkoutData.startDate)} a{" "}
                  {formatDateBR(checkoutData.endDate)}) estão{" "}
                  <strong>reservadas provisoriamente</strong> aguardando pagamento.
                </p>
              </div>

              {/* PIX QR CODE & COPIA E COLA */}
              {checkoutData.payment.method === "PIX" &&
                checkoutData.payment.pixQrCode && (
                  <div className="rounded-2xl border border-sand-200 bg-sand-50 p-4 space-y-3 text-center">
                    {checkoutData.payment.pixQrCodeBase64 ? (
                      <img
                        src={`data:image/png;base64,${checkoutData.payment.pixQrCodeBase64}`}
                        alt="QR Code Pix para pagamento da reserva"
                        className="w-44 h-44 mx-auto rounded-xl border border-sand-200 bg-white p-2"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-2xl bg-ocean-900/10 text-ocean-900 flex items-center justify-center mx-auto">
                        <QrCode className="w-10 h-10" />
                      </div>
                    )}

                    <div className="text-left space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sand-700 block">
                        Pix Copia e Cola ({formatBRL(checkoutData.totalAmount)})
                      </span>
                      <div className="p-2.5 rounded-xl bg-white border border-sand-200 text-[11px] font-mono text-sand-800 break-all max-h-20 overflow-y-auto">
                        {checkoutData.payment.pixQrCode}
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPix}
                        className="w-full bg-lagoon-600 hover:bg-lagoon-500 text-white font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedPix ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Código Pix copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>Copiar Código Pix</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

              {/* LINK DE CHECKOUT EXTERNO (CARTÃO OU TICKET URL) */}
              {checkoutData.payment.paymentUrl &&
                checkoutData.payment.method === "CREDIT_CARD" && (
                  <a
                    href={checkoutData.payment.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-ocean-900 hover:bg-ocean-800 text-white font-bold text-sm py-3.5 px-4 rounded-2xl transition flex items-center justify-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Ir para Pagamento Seguro</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

              {/* Modo Sandbox / Demonstração */}
              {checkoutData.payment.isSandbox && (
                <div className="rounded-xl bg-gold-100 border border-gold-500/40 p-3 space-y-2 text-xs text-sand-900">
                  <p className="font-semibold">
                    Modo Sandbox Ativo (Gateway ainda sem chave real no .env)
                  </p>
                  <p className="text-[11px] text-sand-800">
                    Você pode simular a confirmação do webhook agora para testar o
                    bloqueio definitivo e a exportação iCal.
                  </p>
                  <button
                    type="button"
                    disabled={simulatingSandbox}
                    onClick={handleSimulateSandboxApproval}
                    className="w-full bg-ocean-900 hover:bg-ocean-800 text-white font-semibold py-2 rounded-lg transition cursor-pointer"
                  >
                    {simulatingSandbox
                      ? "Confirmando..."
                      : "Simular Pagamento Aprovado (Sandbox)"}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <Link
                  href={
                    IS_STATIC_PREVIEW
                      ? "/reserva/demo"
                      : `/reserva/${checkoutData.reservationCode}`
                  }
                  className="text-ocean-900 font-semibold underline"
                >
                  Acompanhar página da reserva
                </Link>
                <button
                  type="button"
                  onClick={resetBookingFlow}
                  className="text-sand-700 hover:text-ocean-900 cursor-pointer"
                >
                  Nova busca
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Widget */}
      <aside
        id="motor-reservas"
        className="hidden lg:block lg:sticky lg:top-24 bg-white rounded-3xl p-6 border border-sand-200/90 shadow-lg shadow-ocean-900/5"
      >
        {widgetContent}
      </aside>

      {/* Mobile Floating Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-sand-200 px-4 py-3 shadow-[0_-8px_24px_rgba(15,44,89,0.08)]">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-xl font-bold text-ocean-900">
                {priceBreakdown
                  ? formatBRL(priceBreakdown.totalAmount)
                  : formatBRL(pricing.baseNightlyRate)}
              </span>
              <span className="text-xs text-sand-700">
                {priceBreakdown
                  ? `• ${priceBreakdown.nights} noites`
                  : "/ noite"}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-lagoon-600 block">
              {pricing.directBookingDiscountPercent}% OFF na reserva direta
            </span>
          </div>

          <button
            type="button"
            onClick={() => onMobileDrawerChange(true)}
            className="bg-ocean-900 hover:bg-ocean-800 text-white text-sm font-bold px-5 py-3 rounded-xl shadow-sm active:scale-95 transition cursor-pointer"
          >
            {priceBreakdown ? "Concluir Reserva" : "Ver Datas"}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Modal */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-ocean-950/60 backdrop-blur-xs flex items-end"
            onClick={() => onMobileDrawerChange(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl p-5 pb-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-lagoon-600 block">
                    Motor de Reservas Oficial
                  </span>
                  <h3 className="font-serif text-lg font-bold text-ocean-900">
                    Costa Azul - Villa Carneiros
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onMobileDrawerChange(false)}
                  aria-label="Fechar reservas"
                  className="w-9 h-9 rounded-full bg-sand-100 text-ocean-900 flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {widgetContent}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
