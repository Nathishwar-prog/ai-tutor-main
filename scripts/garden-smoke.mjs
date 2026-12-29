// Deliberate opt-in only. No database or learner input.
import "dotenv/config";
import { gemini } from "../lib/garden/ai.mjs";
if (!process.argv.includes("--live") || !process.env.GEMINI_API_KEY)
  throw Error("Set GEMINI_API_KEY and pass --live to contact Gemini.");
const passage =
  "A Python tuple is immutable. Its elements cannot be reassigned after creation.";
try {
  const result = await gemini(
    "Suggest one concept. Return {name,excerpt:exact supporting quote}.",
    { passage },
    AbortSignal.timeout(20000),
  );
  if (
    !result.name?.trim() ||
    !result.excerpt?.trim() ||
    !passage.includes(result.excerpt)
  )
    throw Error();
  console.log("Synthetic suggestion included an exact quote.");
} catch (e) {
  console.error(
    "Live suggestion unavailable or unsupported",
    e.status || e.name,
  );
  process.exitCode = 1;
}
