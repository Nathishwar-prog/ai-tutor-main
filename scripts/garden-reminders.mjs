// Run periodically from a trusted scheduler only after configuring Resend.
import "dotenv/config";
import { database } from "../lib/auth/database.mjs";
import { local, deliver, planner } from "../lib/garden/schedule.mjs";
const { RESEND_API_KEY, AUTH_FROM, AUTH_TEST_EMAIL } = process.env;
if (!RESEND_API_KEY || !AUTH_FROM || !process.argv.includes("--send"))
  throw Error("Configure Resend and pass --send to enable email delivery.");
let cursor = 0;
while (true) {
  const { rows } = await database.query(
    "SELECT owner FROM garden_preferences WHERE email_reminders AND owner>$1 ORDER BY owner LIMIT 100",
    [cursor],
  );
  if (!rows.length) break;
  for (const { owner } of rows) {
    cursor = owner;
    try {
      await database.transaction(async (tx) => {
        const query = async (text, ...args) =>
          (await tx.query(text, [owner, ...args])).rows;
        const [prefs] = await query(
          "SELECT p.*,a.email FROM garden_preferences p JOIN auth_accounts a ON a.user_id=p.owner WHERE p.owner=$1 AND p.email_reminders AND a.verified_at IS NOT NULL FOR UPDATE OF p",
        );
        if (
          !prefs ||
          (/@resend\.dev/i.test(AUTH_FROM) &&
            AUTH_TEST_EMAIL?.toLowerCase() !== prefs.email.toLowerCase())
        )
          return;
        const clock = local(new Date(), prefs.zone);
        if (clock.time < prefs.study_time) return;
        const plan = await planner(query, prefs, clock.day);
        await deliver(query, prefs, clock, plan, "email", async (day) => {
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + RESEND_API_KEY,
              "Content-Type": "application/json",
              "Idempotency-Key": "garden-" + owner + "-" + day,
            },
            signal: AbortSignal.timeout(10000),
            body: JSON.stringify({
              from: AUTH_FROM,
              to: [prefs.email],
              subject: "Your KnowGrow review is ready",
              text: "Open Knowledge Garden for a short review. To stop reminders, uncheck email reminders in Study preferences.",
            }),
          });
          if (!response.ok) throw Error();
        });
      });
    } catch {
      process.exitCode = 1;
      console.error(
        "Reminder delivery failed. Retry on the next scheduled run.",
      );
    }
  }
}
