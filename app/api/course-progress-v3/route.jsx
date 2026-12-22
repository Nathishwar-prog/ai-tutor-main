import { currentUser } from "@/lib/session";
import { database } from "../../../lib/auth/database.mjs";
import { advance } from "../../../lib/learning/v3.mjs";
import { announce } from "../../../lib/learning/live.mjs";
export async function POST(req) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  const a = await req.json().catch(() => null);
  if (typeof a?.cid !== "string")
    return Response.json({ error: "Invalid course" }, { status: 400 });
  const result = await database.transaction(async (tx) => {
    const {
      rows: [row],
    } = await tx.query(
      'SELECT e.id,d.document FROM "enrollCourse" e JOIN course_documents d ON d.cid=e.cid WHERE e.cid=$1 AND e."userEmail"=$2 FOR UPDATE OF e',
      [a.cid, user.ownerEmail],
    );
    if (!row)
      return Response.json({ error: "Enrollment required" }, { status: 403 });
    const c = row.document.course;
    if (c.settings?.enableProgressTracking === false)
      return Response.json({ error: "Tracking disabled" }, { status: 400 });
    const {
      rows: [saved],
    } = await tx.query(
      "SELECT state FROM course_progress_v3 WHERE enrollment_id=$1",
      [row.id],
    );
    const state = saved?.state || {},
      complete = state.complete;
    let indices;
    try {
      indices = advance(c, state, a);
    } catch (e) {
      return Response.json({ error: e.message }, { status: 400 });
    }
    await tx.query(
      "INSERT INTO course_progress_v3(enrollment_id,state) VALUES($1,$2) ON CONFLICT(enrollment_id) DO UPDATE SET state=excluded.state",
      [row.id, JSON.stringify(state)],
    );
    await tx.query(
      'UPDATE "enrollCourse" SET "completedChapters"=$1,"lastActivityAt"=now() WHERE id=$2',
      [JSON.stringify(indices), row.id],
    );
    if (!complete && state.complete)
      await tx.query(
        'INSERT INTO user_activity("userEmail","actionType",title,"entityId","entityType") VALUES($1,$2,$3,$4,$5)',
        [
          user.ownerEmail,
          "course_complete",
          "Completed course: " + c.title,
          c.id,
          "course",
        ],
      );
    return Response.json({ state });
  });
  if (result.ok) announce(user.id);
  return result;
}
