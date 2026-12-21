import { streakFor } from "./progress.mjs";

const awards = [
  ["first_course","First Steps","Enrolled in your first course",10],
  ["quiz_master","Quiz Master","Completed five different quizzes",25],
  ["course_completed","Course Conqueror","Completed your first course",75],
  ["streak_7","Week Warrior","Learned seven days in a row",50],
  ["streak_30","Month Master","Learned thirty days in a row",100],
];

export async function learningFeed(db, user, zone, limit = 30) {
  const params = [user.id, user.ownerEmail];
  const stats = (await db.query(`SELECT
    to_char(now() AT TIME ZONE $3,'YYYY-MM-DD') AS today,
    array_agg(DISTINCT to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE $3,'YYYY-MM-DD')) AS days,
    count(*) FILTER (WHERE "actionType"='focus_complete' AND
      ("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE $3)::date=(now() AT TIME ZONE $3)::date)::int AS focus,
    count(DISTINCT "entityId") FILTER (WHERE "actionType"='quiz_complete')::int AS quizzes,
    bool_or("actionType"='enroll') OR EXISTS(SELECT 1 FROM "enrollCourse" WHERE "userEmail"=$2) AS enrolled,
    bool_or("actionType"='course_complete') AS completed,
    ARRAY(SELECT "achievementType" FROM achievements WHERE "userId"=$1) AS earned
    FROM user_activity WHERE "userEmail"=$2 AND "actionType" IN
    ('enroll','quiz_create','quiz_complete','course_complete','chapter_complete','focus_complete','course_create')`,
    [...params, zone])).rows[0];
  const streak = streakFor(stats.days ?? [],stats.today);
  const eligible = [stats.enrolled,stats.quizzes >= 5,stats.completed,streak.longest >= 7,streak.longest >= 30];
  const missing = awards.filter(([type],i) => eligible[i] && !stats.earned.includes(type));
  if (missing.length) {
    await db.transaction(async tx => {
      // Serialize first-time awards across tabs and server instances.
      await tx.query("SELECT id FROM users WHERE id=$1 FOR UPDATE",[user.id]);
      for (const award of missing) {
        await tx.query(`INSERT INTO achievements ("userId","achievementType","achievementName",description,points)
          SELECT $1::int,$2::varchar,$3::varchar,$4::varchar,$5::int WHERE NOT EXISTS
          (SELECT 1 FROM achievements WHERE "userId"=$1 AND "achievementType"=$2)`,[user.id,...award]);
      }
    });
  }
  const achievements = (await db.query('SELECT * FROM achievements WHERE "userId"=$1 ORDER BY id DESC',[user.id])).rows;
  const rows = (await db.query(`WITH events AS (
    SELECT id,'a:'||id AS key, "actionType" AS kind, title, "entityId" AS entity, "createdAt" AS stamp,
      false AS award, NULL::text AS detail FROM user_activity WHERE "userEmail"=$2
    UNION ALL
    SELECT id,'b:'||id,'achievement',"achievementName",NULL,"earnedAt",true,description||' · '||points||' points'
      FROM achievements WHERE "userId"=$1
  ), inbox AS (
    SELECT e.*, (e.id <= COALESCE(CASE WHEN award THEN r.award_until ELSE r.activity_until END,0)
      OR COALESCE(e.key=ANY(r.seen),false)) AS read
    FROM events e LEFT JOIN learning_reads r ON r.user_id=$1
  )
  SELECT key,kind,title,entity,stamp AT TIME ZONE 'UTC' AS time,detail,read,
    (count(*) FILTER (WHERE NOT read) OVER ())::int AS unread,
    (count(*) OVER ())::int AS total,
    COALESCE(max(id) FILTER (WHERE award) OVER (),0) AS badges,
    COALESCE(max(id) FILTER (WHERE NOT award) OVER (),0) AS activities
    FROM inbox ORDER BY stamp DESC,key DESC LIMIT $3`,[...params, limit])).rows;
  const { unread=0, total=0, badges=0, activities=0 } = rows[0] ?? {};
  return { achievements, focusToday:stats.focus, streak, unread, total, badges, activities,
    items: rows.map(({key,kind,title,entity,time,detail,read}) => ({key,kind,title,entity,time,detail,read})) };
}

export async function markRead(db, user, key) {
  if (key === "all") {
    await db.query(`INSERT INTO learning_reads(user_id,activity_until,award_until,revision)
      SELECT $1,COALESCE((SELECT max(id) FROM user_activity WHERE "userEmail"=$2),0),
        COALESCE((SELECT max(id) FROM achievements WHERE "userId"=$1),0),1
      ON CONFLICT(user_id) DO UPDATE SET activity_until=excluded.activity_until,
        award_until=excluded.award_until,seen='{}',revision=learning_reads.revision+1`,[user.id,user.ownerEmail]);
    return;
  }
  const [kind,id] = key.split(":");
  const source = kind === "a" ? 'user_activity WHERE "userEmail"=$3' : 'achievements WHERE "userId"=$3';
  await db.query(`INSERT INTO learning_reads(user_id,seen,revision)
    SELECT $1,ARRAY[$2::text],1 FROM ${source} AND id=$4
    ON CONFLICT(user_id) DO UPDATE SET seen=array_append(learning_reads.seen,$2),
      revision=learning_reads.revision+1 WHERE NOT $2=ANY(learning_reads.seen)`,
    [user.id,key,kind === "a" ? user.ownerEmail : user.id,id]);
}
