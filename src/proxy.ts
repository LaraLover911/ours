import { NextResponse, type NextRequest } from "next/server";
import { CLOSED } from "@/lib/closed";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  if (CLOSED) {
    const { pathname } = request.nextUrl;
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "gone" }, { status: 410 });
    if (pathname === "/closed") return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/closed";
    url.search = "";
    return NextResponse.rewrite(url);
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except Next internals, the PWA manifest and public icons.
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest|sw.js|robots.txt).*)",
  ],
};
