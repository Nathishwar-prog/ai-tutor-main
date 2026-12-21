import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { courseProgress,streakFor } from "../lib/learning/progress.mjs";
import { saveProgress, recordPractice } from "../lib/learning/activity.mjs";
import { learningFeed, markRead } from "../lib/learning/feed.mjs";
import { learningStream } from "../lib/learning/stream.mjs";
import { subscribe, announce } from "../lib/learning/live.mjs";

test("streaks handle repeated days, yesterday grace, gaps and month boundaries",()=>{
  const days=["2026-02-28","2026-02-28","2026-03-01"];
  assert.equal(streakFor(days,"2026-03-02").current,2);
  assert.equal(streakFor(days,"2026-03-03").current,0);
  const next=streakFor([...days,"2026-03-03"],"2026-03-03");
  assert.equal(next.longest,2);
  assert.equal(next.current,1);
  assert.equal(next.week.filter(d=>d.active).length,3);
});

test("roadmap derives progress from actual content and skips invalid and duplicate indices",()=>{
  const course={courseContent:[{}, {}, {}],noOfChapters:5};
  const result=courseProgress(course,{completedChapters:[2,0,2,5,-1]});
  assert.equal(result.percent,67);
  assert.equal(result.next,1);
  assert.equal(courseProgress(course,{completedChapters:[0,1,2]}).next,-1);
  assert.equal(courseProgress({},null).percent,0);
});

test("learning history, awards and inbox",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec(`
    CREATE TABLE users(id serial PRIMARY KEY);
    INSERT INTO users DEFAULT VALUES;
    INSERT INTO users DEFAULT VALUES;
    CREATE TABLE courses(cid text PRIMARY KEY,name text,"courseContent" json);
    CREATE TABLE "enrollCourse"(id serial PRIMARY KEY,cid text,"userEmail" text,"completedChapters" json,"lastActivityAt" timestamp);
    CREATE TABLE user_activity(id serial PRIMARY KEY,"userEmail" varchar(255),"actionType" varchar(100),title varchar(500),
      "entityId" varchar(255),"entityType" varchar(50),metadata json,"createdAt" timestamp DEFAULT now());
    CREATE TABLE achievements(id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,"userId" integer,
      "achievementType" varchar(100),"achievementName" varchar(255),description varchar(500),"earnedAt" timestamp DEFAULT now(),points integer);
    CREATE TABLE quizzes("quizId" text,"quizData" json,title text);
  `);
  await db.exec(await readFile(new URL("../drizzle/0003_learning.sql",import.meta.url),"utf8"));
  const alice={id:"1",ownerEmail:"a@example.com"}, bob={id:"2",ownerEmail:"b@example.com"};
  const read=(user=alice,zone="UTC")=>learningFeed(db,user,zone);
  assert.equal((await read()).unread,0);
  await db.exec(`INSERT INTO courses VALUES ('demo','Sample','[{"chapterName":"First"},{"chapterName":"Second"}]');
    INSERT INTO "enrollCourse"(cid,"userEmail","completedChapters") VALUES ('demo','a@example.com','[]');
    INSERT INTO user_activity("userEmail","actionType",title) VALUES ('a@example.com','enroll','Joined');`);
  let signals=0;
  const stop=subscribe(alice.id,()=>signals++);
  await t.test("awards first enrollment once, supports individual read and private receipts",async()=>{
    const feed=await read();
    assert.equal(feed.unread,2);
    assert.equal(feed.achievements[0].achievementType,"first_course");
    await markRead(db,alice,feed.items[0].key);
    assert.equal((await read()).unread,1);
    assert.equal((await read(bob)).total,0);
    await markRead(db,bob,feed.items[1].key);
    assert.equal((await read()).unread,1);
    await markRead(db,alice,"all");
    assert.equal((await read()).unread,0);
  });
  await t.test("only owned valid single-chapter transitions count, replay is idempotent",async()=>{
    for(const next of [[-1],[4],[0,1],[0,0]]) assert.equal(await saveProgress(db,alice,"demo",next),null);
    assert.equal(await saveProgress(db,bob,"demo",[1]),null);
    await saveProgress(db,alice,"demo",[1]);
    assert.equal(signals,1);
    await saveProgress(db,alice,"demo",[1]);
    assert.equal((await read()).unread,1);
    await saveProgress(db,alice,"demo",[1,0]);
    const feed=await read();
    assert.equal(feed.unread,4);
    assert.equal(feed.achievements.length,2);
    assert.ok(feed.items.some(i=>i.title==="Completed: Second"));
    await saveProgress(db,alice,"demo",[0]);
    await saveProgress(db,alice,"demo",[0,1]);
    assert.equal((await read()).achievements.length,2);
    stop();
  });
  await t.test("five distinct answered quizzes, focus and 30 daily activities earn all five awards",async()=>{
    for(let i=0;i<5;i++){
      await db.query('INSERT INTO quizzes VALUES ($1,$2,$3)',[String(i),'{"questions":[{"id":"q"}]}',"Practice"]);
      const input={actionType:"quiz_complete",entityId:String(i)};
      assert.equal(await recordPractice(db,alice,input),false);
      assert.ok(await recordPractice(db,alice,{...input,answers:{q:"yes"}}));
    }
    assert.equal(await recordPractice(db,alice,{actionType:"course_complete",entityId:"demo"}),false);
    await recordPractice(db,alice,{actionType:"focus_complete",entityId:String(Date.now())});
    await db.exec(`INSERT INTO user_activity("userEmail","actionType",title,"createdAt")
      SELECT 'a@example.com','chapter_complete','Session',current_date-i FROM generate_series(1,29) i`);
    const feed=await read();
    assert.equal(feed.streak.current,30);
    assert.equal(feed.focusToday,1);
    assert.equal(feed.achievements.length,5);
    assert.equal(feed.achievements.reduce((sum,item)=>sum+item.points,0),260);
    assert.equal((await read()).achievements.length,5);
    assert.equal((await read(bob)).unread,0);
    await markRead(db,alice,"all");
    assert.equal((await read()).unread,0);
  });
  await t.test("SSE filters accounts, pushes updates, catches remote changes and closes revoked sessions",{timeout:5000},async()=>{
    await db.exec("CREATE TABLE auth_sessions(id text,user_id integer,expires_at timestamptz); INSERT INTO auth_sessions VALUES ('sid',1,now()+interval '1 hour')");
    const controller = new AbortController();
    const stream = learningStream(db,{...alice,sid:"sid"},controller.signal,50);
    const reader = stream.body.getReader();
    const readEvent = async () => new TextDecoder().decode((await reader.read()).value);
    try {
      assert.equal(stream.headers.get("Content-Type"),"text/event-stream");
      assert.match(await readEvent(),/retry/);
      assert.match(await readEvent(),/keep-alive/);
      announce(bob.id);
      assert.match(await readEvent(),/keep-alive/);
      announce(alice.id);
      assert.match(await readEvent(),/data: refresh/);
      await markRead(db,alice,"all");
      assert.match(await readEvent(),/data: refresh/);
      await db.exec("DELETE FROM auth_sessions");
      assert.match(await readEvent(),/expired/);
      assert.equal((await reader.read()).done,true);
    } finally { controller.abort(); }
  });
  await t.test("day boundaries use the learner time zone",async()=>{
    await db.exec(`INSERT INTO user_activity("userEmail","actionType",title,"createdAt")
      VALUES ('b@example.com','chapter_complete','Before midnight','2023-01-01 23:55'),
      ('b@example.com','chapter_complete','After midnight','2023-01-02 00:01')`);
    assert.equal((await read(bob,"UTC")).streak.longest,2);
    assert.equal((await read(bob,"Asia/Kolkata")).streak.longest,1);
  });
});
