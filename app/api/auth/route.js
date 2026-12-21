import { sameOrigin } from "../../../lib/auth/origin.mjs";
import { NextResponse } from "next/server";
import { database } from "../../../lib/auth/database.mjs";
import { handleAuth } from "../../../lib/auth/service.mjs";
import { AuthError } from "../../../lib/auth/credentials.mjs";
import { cookieName } from "../../../lib/auth/session.mjs";
import { sendCode } from "../../../lib/auth/mail.mjs";

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request) {
  try {
    if (!sameOrigin(request) || request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return json({ error: "Invalid request origin." }, 403);
    const raw = await request.text();
    if (raw.length > 210000) return json({ error: "Request too large." }, 413);
    const input = JSON.parse(raw);
    if (!input || typeof input.action !== "string") return json({ error: "Invalid request." }, 400);
    const { cookie, clear, ...data } = await handleAuth(database, sendCode,
      request.cookies.get(cookieName)?.value, input, request.headers.get("user-agent") || undefined);
    const response = json(data);
    if (cookie || clear) {
      response.cookies.set(cookieName, cookie?.token ?? "", {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
        path: "/", maxAge: cookie?.maxAge ?? 0,
      });
    }
    return response;
  } catch (error) {
    if (error instanceof AuthError) return json({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return json({ error: "Invalid request." }, 400);
    if (error.code === "23505") return json({ error: "Account unavailable." }, 409);
    console.error("Authentication failed", error.code || error.name);
    return json({ error: "Unable to complete this request. Please try again." }, 500);
  }
}
