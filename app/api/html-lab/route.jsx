import { currentUser } from "@/lib/session";
import { database } from "../../../lib/auth/database.mjs";
import { saveProgress } from "../../../lib/learning/activity.mjs";
import { courseId, maxLength } from "../../../lib/html/check.mjs";
import { successResponse, errorResponse } from "../../../lib/api-utils";

export async function GET(request) {
  const user = await currentUser();
  if (!user) return errorResponse("Sign in to load your work.", 401);
  const chapter = Number(request.nextUrl.searchParams.get("chapter"));
  if (!Number.isSafeInteger(chapter) || chapter < 0 || chapter > 1000)
    return errorResponse("Invalid chapter");
  const {
    rows: [row],
  } = await database.query(
    `SELECT a.code FROM "enrollCourse" e
    LEFT JOIN html_attempts a ON a.cid=e.cid AND a.user_id=$1 AND a.chapter=$2
    WHERE e.cid=$3 AND e."userEmail"=$4`,
    [user.id, chapter, courseId, user.ownerEmail],
  );
  return row
    ? successResponse(row)
    : errorResponse("Enroll before opening this lab.", 403);
}

export async function POST(request) {
  const user = await currentUser();
  if (!user) return errorResponse("Sign in to check your work.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return errorResponse("Expected JSON", 415);
  const reader = request.body?.getReader();
  if (!reader) return errorResponse("Missing submission");
  const decoder = new TextDecoder();
  let raw = "",
    size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxLength * 6 + 200) {
      await reader.cancel();
      return errorResponse("Submission is too large.", 413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  let submission;
  try {
    submission = JSON.parse(raw + decoder.decode());
  } catch {
    return errorResponse("Invalid JSON");
  }
  const result = await saveProgress(database, user, courseId, [], submission);
  if (!result) return errorResponse("Check your enrollment and chapter.", 403);
  return result.error ? errorResponse(result.error) : successResponse(result);
}
