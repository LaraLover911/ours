import { NextResponse, type NextRequest } from "next/server";
import { requireMember } from "@/lib/server/member";
import { getJson, rateLimited } from "@/lib/server/integrations";

type Daily = { time: string[]; weather_code: number[]; temperature_2m_max: number[]; precipitation_probability_max: (number | null)[] };

/**
 * Three-day forecast for a place you picked yourself (Open-Meteo, no key).
 * Coordinates are rounded to ~1 km, not stored and not logged.
 */
export async function GET(req: NextRequest) {
  const auth = await requireMember();
  if ("error" in auth) return auth.error;
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Ungültiger Ort" }, { status: 400 });
  }
  if (rateLimited(`weather:${auth.uid}`, 20)) return NextResponse.json({ error: "Zu viele Anfragen, kurz warten" }, { status: 429 });
  try {
    const r = await getJson<{ daily?: Daily }>(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=auto&forecast_days=3`,
      undefined,
      "Open-Meteo",
    );
    const d = r.daily;
    if (!d?.time?.length) throw new Error("Keine Wetterdaten");
    return NextResponse.json({
      days: d.time.map((t, i) => ({ date: t, code: d.weather_code[i], tmax: d.temperature_2m_max[i], rain: d.precipitation_probability_max[i] ?? null })),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Wetter nicht erreichbar" }, { status: 502 });
  }
}
