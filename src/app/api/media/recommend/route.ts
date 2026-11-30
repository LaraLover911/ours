import { NextResponse, type NextRequest } from "next/server";
import { requireMember } from "@/lib/server/member";
import { integrationStatus, rateLimited } from "@/lib/server/integrations";
import { MEDIA_NOTICE, tmdbRecommendations } from "@/lib/server/media";

/** Titles similar to one on your list, from TMDB (only when TMDB is set up on the server). */
export async function GET(req: NextRequest) {
  const auth = await requireMember();
  if ("error" in auth) return auth.error;
  const status = integrationStatus().tmdb;
  if (!status.configured) return NextResponse.json({ error: "TMDB ist auf dem Server nicht eingerichtet", missing: status.missing }, { status: 503 });
  const id = (req.nextUrl.searchParams.get("id") ?? "").trim();
  if (!/^(movie|tv):\d{1,10}$/.test(id)) return NextResponse.json({ error: "Ungültige ID" }, { status: 400 });
  if (rateLimited(`media:${auth.uid}`, 40)) return NextResponse.json({ error: "Zu viele Anfragen, kurz warten" }, { status: 429 });
  try {
    return NextResponse.json({ items: await tmdbRecommendations(id), notice: MEDIA_NOTICE.tmdb });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "TMDB nicht erreichbar" }, { status: 502 });
  }
}
