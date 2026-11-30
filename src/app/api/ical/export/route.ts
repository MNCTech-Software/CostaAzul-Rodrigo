import { NextResponse } from "next/server";
import { PROPERTY_CONFIG } from "@/config/property";
import { generateExportIcal } from "@/lib/ical/export";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const expectedSecret = (
      process.env.ICAL_EXPORT_SECRET ||
      PROPERTY_CONFIG.icalFeeds.exportSecretToken ||
      ""
    ).trim();

    if (expectedSecret) {
      const url = new URL(request.url);
      const token = url.searchParams.get("token") || "";
      if (token !== expectedSecret) {
        return NextResponse.json(
          { error: "Token de exportação iCal inválido ou ausente." },
          { status: 401 }
        );
      }
    }

    const icsContent = await generateExportIcal();

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition":
          'inline; filename="costa-azul-villa-carneiros.ics"',
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    console.error("[GET /api/ical/export] Erro:", error);
    return NextResponse.json(
      { error: "Erro ao gerar calendário iCal." },
      { status: 500 }
    );
  }
}
