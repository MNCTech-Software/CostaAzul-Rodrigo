import { NextResponse } from "next/server";
import { PROPERTY_CONFIG } from "@/config/property";
import { getActiveBlockedRanges } from "@/lib/ical/availability";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dbReady = isDatabaseConfigured();
    const blockedRanges = dbReady ? await getActiveBlockedRanges() : [];

    return NextResponse.json(
      {
        blockedRanges,
        pricing: PROPERTY_CONFIG.pricing,
        maxGuests: PROPERTY_CONFIG.houseRules.maxGuests,
        databaseConfigured: dbReady,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/availability] Erro:", error);
    return NextResponse.json(
      {
        error: "Não foi possível consultar a disponibilidade no momento.",
        blockedRanges: [],
        pricing: PROPERTY_CONFIG.pricing,
        maxGuests: PROPERTY_CONFIG.houseRules.maxGuests,
      },
      { status: 500 }
    );
  }
}
