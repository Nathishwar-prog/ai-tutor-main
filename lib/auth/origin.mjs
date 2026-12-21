export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  if (process.env.AUTH_ORIGIN) return origin === new URL(process.env.AUTH_ORIGIN).origin;
  // Next can normalize 127.0.0.1 to localhost. Compare with the actual HTTP Host.
  const host = request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.slice(0, -1);
  return !!host && ["http", "https"].includes(protocol) && origin === protocol + "://" + host;
}
