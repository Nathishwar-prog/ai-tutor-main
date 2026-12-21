import { sameOrigin } from "./lib/auth/origin.mjs";
import { NextResponse } from "next/server";
import { database } from "./lib/auth/database.mjs";
import { cookieName, session } from "./lib/auth/session.mjs";

const open = new Set(["/", "/api/auth", "/api/ai-brain-health", "/api/recommendations", "/api/weak-concepts"]);

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  if (open.has(pathname) || /^\/(sign-in|sign-up|hub|security)(\/|$)/.test(pathname)) return NextResponse.next();
  const api = pathname.startsWith("/api/");
  if (api && !["GET","HEAD","OPTIONS"].includes(request.method) &&
      (request.headers.get("sec-fetch-site") === "cross-site" ||
       (request.headers.has("origin") && !sameOrigin(request)))) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const user = await session(database, request.cookies.get(cookieName)?.value);
  if (user) return NextResponse.next();
  if (api) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc|workspace|admin|course)(.*)",
  ],
};
