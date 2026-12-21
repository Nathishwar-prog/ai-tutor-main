import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { TOTP } from "otpauth";
import jwt from "jsonwebtoken";
import { handleAuth } from "../lib/auth/service.mjs";
import { session, digest } from "../lib/auth/session.mjs";

process.env.AUTH_SECRET = randomBytes(48).toString("hex");
const db = new PGlite();
const email = "learner@example.com";
const password = "something long and memorable";
const credentials = { email, password };
const account = { ...credentials, name: "Ada Lovelace" };
const mail = new Map();
const deliver = async (to, code, purpose) => mail.set(purpose + to, code);
const run = (action, values = {}, token) => handleAuth(db, deliver, token, { ...values, action }, "Test browser");
async function send(purpose, to = email, token) {
  mail.delete(purpose + to);
  await run("send", { purpose, email: to }, token);
  return mail.get(purpose + to);
}
const get = async (sql, params = []) => (await db.query(sql, params)).rows[0];

test("KnowGrow authentication lifecycle", async t => {
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE users(id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,name text NOT NULL,email text UNIQUE NOT NULL,
      age integer NOT NULL,"subscriptionId" text,"isOnboarded" boolean);
    CREATE TABLE courses(cid text PRIMARY KEY,"userEmail" text REFERENCES users(email));
    CREATE TABLE "enrollCourse"(cid text REFERENCES courses(cid),"userEmail" text REFERENCES users(email));
    CREATE TABLE quizzes("userEmail" text REFERENCES users(email));
    CREATE TABLE user_activity("userEmail" text);
    CREATE TABLE achievements("userId" integer REFERENCES users(id));
  `);
  const migration = await readFile(new URL("../drizzle/0002_auth.sql", import.meta.url), "utf8");
  await db.exec(migration);
  await db.exec(migration);
  let token;
  await t.test("registration requires valid single-use email proof, stores no raw password or JWT", async () => {
    await assert.rejects(run("signup",account), /invalid or expired/);
    const code = await send("signup");
    assert.match(code,/^\d{8}$/);
    await assert.rejects(run("signup",{ ...account, code, password:"short" }), /12 to 128/);
    token = (await run("signup",{ ...account, code })).cookie.token;
    await assert.rejects(run("signup",{ ...account, code }), /expired/);
    const row = await get("SELECT * FROM auth_accounts JOIN auth_sessions USING(user_id)");
    assert.equal(row.token_hash, digest(token));
    assert.ok(!row.password_hash.includes(password));
    assert.equal((await session(db,token)).subscriptionId,"free");
    assert.equal(await session(db,token + "x"),null);
    assert.equal(await session(db,jwt.sign({ sub: "1" }, process.env.AUTH_SECRET,{ expiresIn:-1 })),null);
    const { user } = await run("session",{},token);
    assert.equal(user.email,email);
    assert.equal(user.firstName,"Ada");
    for (const key of ["sid","password_hash","mfa_secret","ownerEmail"]) assert.ok(!(key in user));
  });
  await t.test("password login, device revocation and profile update", async () => {
    await assert.rejects(run("login",{email,password:"wrong"}), /Incorrect/);
    const other = (await run("login",{...credentials,remember:true})).cookie;
    assert.equal(other.maxAge,30*86400);
    const { sessions } = await run("sessions",{},token);
    assert.equal(sessions.length,2);
    await run("revoke",{id:sessions.find(row=>!row.current).id},token);
    assert.equal(await session(db,other.token),null);
    await run("profile",{name:"Augusta Ada", subscriptionId:"starter"},token);
    assert.equal((await session(db,token)).name,"Augusta Ada");
    assert.equal((await session(db,token)).subscriptionId,"free");
    await assert.rejects(run("profile",{name:"A",avatar:"https://example.com"}), /Sign in/);
    await assert.rejects(run("profile",{name:"A",avatar:"https://example.com"},token), /photo/);
  });
  await t.test("reset and change password revoke old cookies and credentials", async () => {
    const code = await send("reset");
    const changed = password+"!";
    const next = await run("reset",{email,password:changed,code});
    assert.equal(await session(db,token),null);
    await assert.rejects(run("login",credentials), /Incorrect/);
    token = (await run("password",{currentPassword:changed,password},next.cookie.token)).cookie.token;
    assert.equal(await session(db,next.cookie.token),null);
  });
  await t.test("authenticator enrollment, replay prevention, recovery and disable", async () => {
    const currentPassword = password;
    const setup = await run("setup",{currentPassword},token);
    assert.match(setup.qr,/^data:image\/png/);
    const otp = new TOTP({secret:setup.seed}).generate();
    const enabled = await run("enable",{currentPassword,otp},token);
    assert.equal(enabled.codes.length,8);
    assert.equal(await session(db,token),null);
    assert.equal((await session(db,enabled.cookie.token)).mfa,true);
    await assert.rejects(run("login",credentials), /authenticator/);
    await assert.rejects(run("login",{...credentials,otp}), /fresh/);
    const recovery = {...credentials,otp:enabled.codes[0]};
    const login = await run("login",recovery);
    await assert.rejects(run("login",recovery),/fresh/);
    token = (await run("disable",{currentPassword,otp:enabled.codes[1]},login.cookie.token)).cookie.token;
    assert.equal((await session(db,token)).mfa,false);
  });
  await t.test("email change cannot be claimed by previous address, ownership retained", async () => {
    const nextEmail = "new@example.com";
    const code = await send("email",nextEmail,token);
    const next = await run("email",{email:nextEmail,code,currentPassword:password},token);
    assert.equal(await session(db,token),null);
    token = next.cookie.token;
    assert.equal((await session(db,token)).ownerEmail,email);
    assert.equal((await session(db,token)).email,nextEmail);
    assert.equal(await send("reset"),undefined);
    assert.equal(await send("signup"),undefined);
    await run("logoutAll",{},token);
    assert.equal(await session(db,token),null);
    token = (await run("login",{email:nextEmail,password})).cookie.token;
  });
  await t.test("legacy account activation preserves its ID, plan and courses", async () => {
    const legacy = "Old@example.com";
    const id = (await get(`INSERT INTO users(name,email,age,"subscriptionId") VALUES ('Old',$1,0,'starter') RETURNING id`,[legacy])).id;
    await db.query("INSERT INTO courses VALUES ('course',$1)",[legacy]);
    await db.query('INSERT INTO "enrollCourse" VALUES (\'course\',$1)',[email]);
    const lower = legacy.toLowerCase();
    assert.equal(await send("signup",lower),undefined);
    const code = await send("reset",lower);
    const { cookie } = await run("reset",{ email:lower,password,code });
    const active = await session(db,cookie.token);
    assert.equal(active.id,String(id));
    assert.equal(active.subscriptionId,"starter");
    assert.equal(active.ownerEmail,legacy);
    await run("revoke",{id:active.sid},token);
    assert.ok(await session(db,cookie.token));
    await run("delete",{currentPassword:password,confirm:"DELETE"},cookie.token);
    assert.equal(await session(db,cookie.token),null);
    assert.equal((await get('SELECT count(*) FROM "enrollCourse"')).count,1);
    assert.notEqual((await get('SELECT * FROM courses')).userEmail,legacy);
  });
  await t.test("expiry, throttling and logout", async () => {
    const to = "timeout@example.com";
    const code = await send("signup",to);
    await db.exec("UPDATE auth_challenges SET expires_at=now()-interval '1 minute'");
    await assert.rejects(run("signup",{ ...account,email:to,code }), /expired/);
    for(let i=0;i<3;i++) await send("signup",to);
    await assert.rejects(send("signup",to),/Too many/);
    await run("logout",{},token);
    assert.equal(await session(db,token),null);
  });
});

test("owner-testing mail is restricted and public delivery uses configured verified sender", async t => {
  const { sendCode } = await import("../lib/auth/mail.mjs");
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, request) => {
    calls.push({url, body:JSON.parse(request.body)});
    return new Response("{}", {status:200});
  });
  process.env.NODE_ENV = "production";
  process.env.RESEND_API_KEY = "fixture";
  process.env.AUTH_FROM = "KnowGrow <onboarding@resend.dev>";
  process.env.AUTH_TEST_EMAIL = "owner@example.org";
  process.env.AUTH_LOCAL_MAIL = "true";
  await assert.rejects(sendCode(email,"12345678","reset"), /Configure Resend/);
  assert.equal(calls.length,0);
  await sendCode(process.env.AUTH_TEST_EMAIL,"12345678","reset");
  assert.equal(calls[0].url,"https://api.resend.com/emails");
  assert.deepEqual(calls[0].body.to,["owner@example.org"]);
  assert.match(calls[0].body.text,/12345678/);
  process.env.AUTH_FROM = "KnowGrow <accounts@example.org>";
  await sendCode(email,"87654321","signup");
  assert.deepEqual(calls[1].body.to,[email]);
});
