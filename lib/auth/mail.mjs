import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

export async function sendCode(email, code, purpose) {
  const action = { signup: "verify your email", reset: "set a new password", email: "change your sign-in email" }[purpose];
  const text = `Use ${code} to ${action} on KnowGrow. This code expires in 10 minutes. Never share it. If you didn't request this, ignore this message.`;
  const from = process.env.AUTH_FROM;
  const testSender = from?.endsWith("@resend.dev>") || from?.endsWith("@resend.dev");
  const allowed = !testSender || process.env.AUTH_TEST_EMAIL?.toLowerCase() === email;
  if (process.env.RESEND_API_KEY && from && allowed) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email], subject: "Your KnowGrow verification code", text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Mail delivery failed");
  } else if (process.env.NODE_ENV === "development" && process.env.AUTH_LOCAL_MAIL === "true") {
    await mkdir(".auth-mail", { recursive: true, mode: 0o700 });
    await writeFile(`.auth-mail/${randomUUID()}.txt`, email + "\n" + text, { mode: 0o600 });
  } else throw new Error("Configure Resend");
}
