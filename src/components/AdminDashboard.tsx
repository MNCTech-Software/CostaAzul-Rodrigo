"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CalendarOff,
  CalendarSync,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Waves,
  XCircle,
} from "lucide-react";
import { PROPERTY_CONFIG } from "@/config/property";
import { IS_STATIC_PREVIEW } from "@/lib/base-path";
import { formatBRL, formatDateBR } from "@/lib/pricing";

interface AdminReservation {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  source: "DIRECT_SITE" | "AIRBNB" | "BOOKING" | "MANUAL_BLOCK";
  status: "PENDING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
  guestName: string;
  guestEmail: string | null;
  guestPhone: string | null;
  guestCpf: string | null;
  guestsCount: number;
  nightsCount: number;
  totalAmount: number;
  paymentProvider: string | null;
  paymentMethod: string | null;
  notes: string | null;
  createdAt: string;
}

interface AdminSyncLog {
  id: string;
  source: string;
  status: "SUCCESS" | "ERROR" | "SKIPPED";
  eventsFound: number;
  eventsUpserted: number;
  eventsRemoved: number;
  message: string | null;
  syncedAt: string;
}

const SOURCE_LABELS: Record<AdminReservation["source"], string> = {
  DIRECT_SITE: "Site Oficial",
  AIRBNB: "Airbnb",
  BOOKING: "Booking.com",
  MANUAL_BLOCK: "Bloqueio Manual",
};

const SOURCE_BADGES: Record<AdminReservation["source"], string> = {
  DIRECT_SITE: "bg-ocean-100 text-ocean-900 border-ocean-900/20",
  AIRBNB: "bg-rose-50 text-rose-700 border-rose-200",
  BOOKING: "bg-sky-50 text-sky-800 border-sky-200",
  MANUAL_BLOCK: "bg-sand-200/80 text-sand-900 border-sand-300",
};

const STATUS_BADGES: Record<AdminReservation["status"], string> = {
  CONFIRMED: "bg-lagoon-50 text-lagoon-600 border-lagoon-500/30",
  PENDING_PAYMENT: "bg-amber-50 text-amber-800 border-amber-300",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  EXPIRED: "bg-sand-100 text-sand-700 border-sand-300",
};

const STATUS_LABELS: Record<AdminReservation["status"], string> = {
  CONFIRMED: "Confirmada",
  PENDING_PAYMENT: "Aguardando Pgto",
  CANCELLED: "Cancelada",
  EXPIRED: "Expirada",
};

export function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [syncLogs, setSyncLogs] = useState<AdminSyncLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filtros
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");

  // Sincronização manual iCal
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [copiedIcal, setCopiedIcal] = useState(false);

  // Bloqueio manual
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockReason, setBlockReason] = useState("Bloqueio do Proprietário");
  const [blockNotes, setBlockNotes] = useState("");
  const [creatingBlock, setCreatingBlock] = useState(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch("/api/admin/reservations", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setDataError(data.error || "Erro ao carregar dados.");
        return;
      }
      setReservations(data.reservations || []);
      setSyncLogs(data.syncLogs || []);
    } catch {
      setDataError("Erro de conexão ao carregar o painel.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (IS_STATIC_PREVIEW) {
      setAuthChecked(true);
      return;
    }
    const checkSession = async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        setAuthenticated(Boolean(data.authenticated));
        setAdminConfigured(data.adminConfigured !== false);
        if (data.authenticated) {
          loadDashboardData();
        }
      } catch {
        // Servidor de API indisponível
      } finally {
        setAuthChecked(true);
      }
    };
    checkSession();
  }, [loadDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Senha inválida.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await loadDashboardData();
    } catch {
      setAuthError("Erro ao autenticar.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const handleForceSync = async () => {
    setSyncing(true);
    setSyncFeedback(null);
    try {
      const res = await fetch("/api/ical/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSyncFeedback(`Erro na sincronização: ${data.error}`);
      } else {
        const details = (data.results || [])
          .map((r: { source: string; message: string }) => `${r.source}: ${r.message}`)
          .join(" | ");
        setSyncFeedback(`Sincronização concluída! ${details}`);
        await loadDashboardData();
      }
    } catch {
      setSyncFeedback("Falha de rede ao acionar /api/ical/sync.");
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateManualBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingBlock(true);
    setBlockError(null);
    try {
      const res = await fetch("/api/admin/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: blockStart,
          endDate: blockEnd,
          reason: blockReason,
          notes: blockNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBlockError(data.error || "Não foi possível criar o bloqueio.");
        return;
      }
      setBlockStart("");
      setBlockEnd("");
      setBlockNotes("");
      await loadDashboardData();
    } catch {
      setBlockError("Erro de conexão ao salvar bloqueio.");
    } finally {
      setCreatingBlock(false);
    }
  };

  const handleUpdateStatus = async (
    id: string,
    status: "CONFIRMED" | "CANCELLED"
  ) => {
    await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadDashboardData();
  };

  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm("Deseja remover permanentemente este registro?")) return;
    await fetch(`/api/admin/reservations/${id}`, { method: "DELETE" });
    await loadDashboardData();
  };

  const exportIcalUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/ical/export.ics`
      : "/api/ical/export.ics";

  const handleCopyIcalUrl = async () => {
    await navigator.clipboard.writeText(exportIcalUrl);
    setCopiedIcal(true);
    setTimeout(() => setCopiedIcal(false), 2500);
  };

  const filteredReservations = useMemo(() => {
    if (sourceFilter === "ALL") return reservations;
    return reservations.filter((r) => r.source === sourceFilter);
  }, [reservations, sourceFilter]);

  const metrics = useMemo(() => {
    const confirmedDirect = reservations.filter(
      (r) => r.source === "DIRECT_SITE" && r.status === "CONFIRMED"
    );
    const pending = reservations.filter((r) => r.status === "PENDING_PAYMENT");
    const otaActive = reservations.filter(
      (r) =>
        (r.source === "AIRBNB" || r.source === "BOOKING") &&
        r.status === "CONFIRMED"
    );
    const directRevenue = confirmedDirect.reduce(
      (acc, r) => acc + r.totalAmount,
      0
    );
    return {
      confirmedCount: confirmedDirect.length,
      pendingCount: pending.length,
      otaCount: otaActive.length,
      directRevenue,
    };
  }, [reservations]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-sand-50 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-ocean-900" />
      </div>
    );
  }

  // Tela de aviso na prévia estática (GitHub Pages)
  if (IS_STATIC_PREVIEW) {
    return (
      <div className="min-h-screen bg-sand-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-sand-200 shadow-lg p-7 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-ocean-900 text-white flex items-center justify-center">
              <Lock className="w-5 h-5 text-gold-100" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-lagoon-600 block">
                Prévia Estática • GitHub Pages
              </span>
              <h1 className="font-serif text-xl font-bold text-ocean-900">
                {PROPERTY_CONFIG.identity.name}
              </h1>
            </div>
          </div>

          <p className="text-sm text-sand-700 leading-relaxed">
            O <strong>Painel do Anfitrião</strong> depende do backend full-stack
            (autenticação, banco PostgreSQL e sincronização iCal) e fica
            disponível quando o projeto é publicado com servidor Node/Vercel.
          </p>

          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 bg-ocean-900 hover:bg-ocean-800 text-white font-semibold text-sm py-3 px-4 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a prévia do site</span>
          </Link>
        </div>
      </div>
    );
  }

  // Tela de Login Protegida por ADMIN_PASSWORD
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-sand-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-sand-200 shadow-lg p-7 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-ocean-900 text-white flex items-center justify-center">
              <Lock className="w-5 h-5 text-gold-100" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-lagoon-600 block">
                Painel Administrativo
              </span>
              <h1 className="font-serif text-xl font-bold text-ocean-900">
                {PROPERTY_CONFIG.identity.name}
              </h1>
            </div>
          </div>

          {!adminConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Defina a variável de ambiente <code>ADMIN_PASSWORD</code> no{" "}
              <code>.env</code> (ou na Vercel) para liberar o acesso ao painel.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-sand-800 mb-1.5">
                Senha do Anfitrião
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Digite a ADMIN_PASSWORD"
                className="w-full rounded-xl border border-sand-300 bg-sand-50 px-4 py-3 text-sm focus:outline-none focus:border-ocean-900 focus:bg-white"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn || !adminConfigured}
              className="w-full bg-ocean-900 hover:bg-ocean-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition cursor-pointer"
            >
              {loggingIn ? "Verificando..." : "Entrar no Painel"}
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-700 hover:text-ocean-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para o site público</span>
          </Link>
        </div>
      </div>
    );
  }

  // Dashboard Autenticado
  return (
    <div className="min-h-screen bg-sand-50 pb-16">
      <header className="bg-ocean-900 text-white border-b border-ocean-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Waves className="w-5 h-5 text-lagoon-500" />
            <div>
              <span className="font-serif font-bold text-base sm:text-lg block leading-none">
                Gestor de Reservas & Channel Manager
              </span>
              <span className="text-[11px] text-ocean-100/80">
                {PROPERTY_CONFIG.identity.name} • Tamandaré/PE
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="text-xs font-semibold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition"
            >
              Ver Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 hover:bg-rose-500/80 px-3 py-2 rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 space-y-7">
        {dataError && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>{dataError}</span>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-sand-200">
            <span className="text-xs font-semibold text-sand-700">
              Reservas Diretas Confirmadas
            </span>
            <p className="font-serif text-3xl font-bold text-ocean-900 mt-1">
              {metrics.confirmedCount}
            </p>
            <span className="text-xs text-lagoon-600 font-semibold">
              {formatBRL(metrics.directRevenue)} acumulados
            </span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-sand-200">
            <span className="text-xs font-semibold text-sand-700">
              Travas Ativas (Aguardando Pgto)
            </span>
            <p className="font-serif text-3xl font-bold text-amber-700 mt-1">
              {metrics.pendingCount}
            </p>
            <span className="text-xs text-sand-700">Janela de 30 min</span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-sand-200">
            <span className="text-xs font-semibold text-sand-700">
              Eventos Airbnb / Booking
            </span>
            <p className="font-serif text-3xl font-bold text-ocean-900 mt-1">
              {metrics.otaCount}
            </p>
            <span className="text-xs text-sand-700">Importados via iCal</span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-sand-200 flex flex-col justify-between">
            <span className="text-xs font-semibold text-sand-700">
              Sincronização Bidirecional
            </span>
            <button
              type="button"
              disabled={syncing}
              onClick={handleForceSync}
              className="mt-2 w-full bg-ocean-900 hover:bg-ocean-800 disabled:opacity-60 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`}
              />
              <span>
                {syncing ? "Sincronizando..." : "Sincronizar Calendários Agora"}
              </span>
            </button>
          </div>
        </div>

        {syncFeedback && (
          <div className="p-4 rounded-2xl bg-ocean-50 border border-ocean-100 text-xs sm:text-sm text-ocean-900 flex items-center justify-between gap-3">
            <span>{syncFeedback}</span>
            <button
              type="button"
              onClick={() => setSyncFeedback(null)}
              className="text-xs font-bold underline cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Linha 2: Channel Manager iCal + Bloqueio Manual */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Feed iCal de Exportação & Logs */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-sand-200 space-y-5">
            <div className="flex items-center gap-2.5">
              <CalendarSync className="w-5 h-5 text-lagoon-600" />
              <div>
                <h2 className="font-serif text-xl font-bold text-ocean-900">
                  Channel Manager 3 Vias (Site ↔ Airbnb ↔ Booking)
                </h2>
                <p className="text-xs text-sand-700">
                  Cron automático a cada 15 minutos na Vercel. Cole a URL abaixo no
                  Airbnb e na Booking.com para exportar suas reservas diretas e
                  bloqueios manuais.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sand-700 block">
                URL de Exportação iCal (.ics) deste Site
              </span>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-white border border-sand-200 rounded-xl px-3 py-2 text-ocean-900 truncate">
                  {exportIcalUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyIcalUrl}
                  className="shrink-0 bg-ocean-900 hover:bg-ocean-800 text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedIcal ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
                <a
                  href="/api/ical/export.ics"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Testar download do feed .ics"
                  className="shrink-0 bg-white border border-sand-200 hover:border-ocean-900/40 text-ocean-900 p-2 rounded-xl"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Últimos Logs de Sincronização */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sand-700">
                Histórico Recente de Sincronizações
              </h3>
              {syncLogs.length === 0 ? (
                <p className="text-xs text-sand-700 italic">
                  Nenhuma sincronização registrada ainda. Clique em &quot;Sincronizar
                  Calendários Agora&quot;.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-sand-100 border border-sand-200 rounded-2xl">
                  {syncLogs.slice(0, 8).map((log) => (
                    <div
                      key={log.id}
                      className="px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-ocean-900">
                          {log.source}
                        </span>{" "}
                        <span
                          className={`font-semibold ${
                            log.status === "SUCCESS"
                              ? "text-lagoon-600"
                              : log.status === "ERROR"
                                ? "text-rose-600"
                                : "text-sand-700"
                          }`}
                        >
                          ({log.status})
                        </span>
                        <p className="text-sand-700 mt-0.5">{log.message}</p>
                      </div>
                      <span className="text-[11px] text-sand-700 shrink-0">
                        {new Date(log.syncedAt).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bloqueio Manual de Datas */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-sand-200 space-y-4">
            <div className="flex items-center gap-2.5">
              <CalendarOff className="w-5 h-5 text-ocean-900" />
              <div>
                <h2 className="font-serif text-xl font-bold text-ocean-900">
                  Bloquear Datas Manualmente
                </h2>
                <p className="text-xs text-sand-700">
                  Bloqueia no site e propaga automaticamente para Airbnb e Booking via
                  iCal.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateManualBlock} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sand-800 mb-1">
                    Início (Check-in)
                  </label>
                  <input
                    type="date"
                    required
                    value={blockStart}
                    onChange={(e) => setBlockStart(e.target.value)}
                    className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sand-800 mb-1">
                    Fim (Check-out)
                  </label>
                  <input
                    type="date"
                    required
                    value={blockEnd}
                    onChange={(e) => setBlockEnd(e.target.value)}
                    className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-sand-800 mb-1">
                  Motivo / Identificação
                </label>
                <input
                  type="text"
                  required
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Ex: Uso da família / Manutenção"
                  className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-sand-800 mb-1">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  value={blockNotes}
                  onChange={(e) => setBlockNotes(e.target.value)}
                  placeholder="Detalhes internos"
                  className="w-full rounded-xl border border-sand-300 bg-sand-50 px-3 py-2 text-sm"
                />
              </div>

              {blockError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {blockError}
                </div>
              )}

              <button
                type="submit"
                disabled={creatingBlock}
                className="w-full bg-ocean-900 hover:bg-ocean-800 disabled:opacity-60 text-white font-bold text-sm py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {creatingBlock ? "Salvando..." : "Adicionar Bloqueio"}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Tabela de Reservas e Bloqueios */}
        <div className="bg-white rounded-3xl border border-sand-200 overflow-hidden">
          <div className="p-6 border-b border-sand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-ocean-900">
                Reservas & Calendário Consolidado
              </h2>
              <p className="text-xs text-sand-700">
                Visualize todas as reservas diretas, eventos do Airbnb/Booking e
                bloqueios manuais.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["ALL", "DIRECT_SITE", "AIRBNB", "BOOKING", "MANUAL_BLOCK"].map(
                (src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      sourceFilter === src
                        ? "bg-ocean-900 text-white border-ocean-900"
                        : "bg-sand-50 text-sand-800 border-sand-200 hover:border-ocean-900/30"
                    }`}
                  >
                    {src === "ALL"
                      ? "Todos"
                      : SOURCE_LABELS[src as AdminReservation["source"]]}
                  </button>
                )
              )}
            </div>
          </div>

          {loadingData ? (
            <div className="p-10 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-ocean-900 mx-auto" />
            </div>
          ) : filteredReservations.length === 0 ? (
            <div className="p-10 text-center text-sm text-sand-700">
              Nenhuma reserva ou bloqueio encontrado para este filtro.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-sand-50 text-sand-700 uppercase text-[11px] font-bold">
                  <tr>
                    <th className="px-5 py-3.5">Código / Origem</th>
                    <th className="px-5 py-3.5">Período</th>
                    <th className="px-5 py-3.5">Hóspede / Motivo</th>
                    <th className="px-5 py-3.5">Valor</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {filteredReservations.map((r) => (
                    <tr key={r.id} className="hover:bg-sand-50/60">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-ocean-900 block text-xs">
                          {r.code}
                        </span>
                        <span
                          className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            SOURCE_BADGES[r.source]
                          }`}
                        >
                          {SOURCE_LABELS[r.source]}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-semibold text-sand-900 block">
                          {formatDateBR(r.startDate)} → {formatDateBR(r.endDate)}
                        </span>
                        <span className="text-xs text-sand-700">
                          {r.nightsCount}{" "}
                          {r.nightsCount === 1 ? "noite" : "noites"} •{" "}
                          {r.guestsCount} hósp.
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-sand-900 block">
                          {r.guestName}
                        </span>
                        {r.guestCpf && (
                          <span className="text-xs text-sand-700 block">
                            CPF: {r.guestCpf}
                          </span>
                        )}
                        {(r.guestPhone || r.guestEmail) && (
                          <span className="text-xs text-sand-700 block">
                            {[r.guestPhone, r.guestEmail]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap font-semibold text-ocean-900">
                        {r.totalAmount > 0 ? formatBRL(r.totalAmount) : "—"}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                            STATUS_BADGES[r.status]
                          }`}
                        >
                          {r.status === "CONFIRMED" && (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          {r.status === "PENDING_PAYMENT" && (
                            <Clock className="w-3 h-3" />
                          )}
                          {STATUS_LABELS[r.status]}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {r.status !== "CONFIRMED" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStatus(r.id, "CONFIRMED")
                              }
                              title="Marcar como confirmada"
                              className="p-1.5 rounded-lg bg-lagoon-50 text-lagoon-600 hover:bg-lagoon-100 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          {r.status !== "CANCELLED" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateStatus(r.id, "CANCELLED")
                              }
                              title="Cancelar reserva / liberar datas"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(r.id)}
                            title="Excluir registro"
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
