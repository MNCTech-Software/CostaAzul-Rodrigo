import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  isAdminAuthenticated,
  isCronOrAdminHeaderValid,
} from "@/lib/admin-auth";
import { syncAllExternalCalendars } from "@/lib/ical/sync";

export const dynamic = "force-dynamic";

async function authorizeSync(request: Request): Promise<boolean> {
  if (isCronOrAdminHeaderValid(request)) return true;
  if (await isAdminAuthenticated()) return true;
  // Permite Vercel Cron local em dev caso CRON_SECRET não tenha sido definido
  if (process.env.NODE_ENV === "development" && !process.env.CRON_SECRET) {
    return true;
  }
  return false;
}

async function handleSync(request: Request) {
  try {
    const allowed = await authorizeSync(request);
    if (!allowed) {
      return NextResponse.json(
        { error: "Não autorizado para disparar sincronização iCal." },
        { status: 401 }
      );
    }

    const results = await syncAllExternalCalendars();
    revalidatePath("/api/availability");

    return NextResponse.json({
      ok: true,
      syncedAt: new Date().toISOString(),
      results,
    });
  } catch (error) {
    console.error("[/api/ical/sync] Erro:", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Erro ao sincronizar calendários externos.",
      },
      { status: 500 }
    );
  }
}

// Vercel Cron utiliza GET por padrão
export async function GET(request: Request) {
  return handleSync(request);
}

// Botão manual no painel /admin utiliza POST
export async function POST(request: Request) {
  return handleSync(request);
}
