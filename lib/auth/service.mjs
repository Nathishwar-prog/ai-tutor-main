import { randomBytes, randomInt } from "node:crypto";
import { TOTP } from "otpauth";
import QRCode from "qrcode";
import { issueSession, session, publicUser, digest } from "./session.mjs";
import { ensure, emailOf, nameOf, passwordHash, checkPassword, mac, seal, secondFactor } from "./credentials.mjs";

async function first(db, query, args) {
  return (await db.query(query, args)).rows[0];
}

// Count failures outside the credential transaction so a rollback cannot undo throttling.
async function limit(db, action, subject, max = 10) {
  const row = await first(db, `INSERT INTO auth_attempts(bucket,hits,expires_at)
    VALUES ($1,1,now()+interval '15 minutes')
    ON CONFLICT (bucket) DO UPDATE SET
      hits=CASE WHEN auth_attempts.expires_at<=now() THEN 1 ELSE auth_attempts.hits+1 END,
      expires_at=CASE WHEN auth_attempts.expires_at<=now() THEN excluded.expires_at ELSE auth_attempts.expires_at END
    RETURNING hits`, [digest(action + ":" + subject)]);
  ensure(row.hits <= max, "Too many attempts. Try again in 15 minutes.", 429);
}

async function lookup(db, email) {
  // users.email remains the immutable ownership key for existing courses and quizzes.
  return first(db, `SELECT u.id,a.email,a.user_id FROM users u LEFT JOIN auth_accounts a ON a.user_id=u.id
    WHERE lower(u.email)=$1 OR a.email=$1 ORDER BY a.email=$1 DESC NULLS LAST LIMIT 1`, [email]);
}

const proof = (email, purpose, owner, code) => mac(JSON.stringify([email, purpose, owner, code]));

async function sendChallenge(db, deliver, email, purpose, owner) {
  ensure(["signup", "reset", "email"].includes(purpose));
  await limit(db, "send", email, 4);
  const record = await lookup(db, email);
  if (purpose === "reset" ? !record || (record.email && record.email !== email) : record) return {};
  const code = String(randomInt(10000000, 100000000));
  const hash = proof(email, purpose, owner, code);
  await db.query(`INSERT INTO auth_challenges(email,purpose,owner_id,digest,expires_at)
    VALUES ($1,$2,$3,$4,now()+interval '10 minutes')
    ON CONFLICT (email,purpose) DO UPDATE SET owner_id=excluded.owner_id, digest=excluded.digest,
    expires_at=excluded.expires_at`, [email, purpose, owner, hash]);
  try {
    await deliver(email, code, purpose);
  } catch {
    await db.query("DELETE FROM auth_challenges WHERE digest=$1", [hash]);
    ensure(false, "Email delivery is unavailable. Please contact support.", 503);
  }
  return {};
}

async function consume(tx, email, purpose, owner, code) {
  const row = await first(tx, `DELETE FROM auth_challenges WHERE email=$1 AND purpose=$2 AND digest=$3
    AND expires_at>now() RETURNING email`, [email, purpose, proof(email, purpose, owner, code)]);
  ensure(row, "That code is invalid or expired. Request a new code if needed.");
}

async function revokeAll(tx, id) {
  await tx.query("DELETE FROM auth_sessions WHERE user_id=$1", [id]);
}

async function openSession(tx, id, input, device) {
  await tx.query("DELETE FROM auth_sessions WHERE expires_at<=now()");
  await tx.query("DELETE FROM auth_challenges WHERE expires_at<=now()");
  await tx.query("DELETE FROM auth_attempts WHERE expires_at<=now()");
  return { cookie: await issueSession(tx, id, device, input.remember === true) };
}

async function authenticate(db, input, device) {
  const { action, password, code, otp } = input;
  const email = emailOf(input.email);
  await limit(db, action, email);
  return db.transaction(async tx => {
    if (action === "login") {
      const account = await first(tx, "SELECT * FROM auth_accounts WHERE email=$1 FOR UPDATE", [email]);
      await checkPassword(password, account?.password_hash);
      await secondFactor(tx, account, otp);
      await tx.query("DELETE FROM auth_attempts WHERE bucket=$1", [digest("login:" + email)]);
      return openSession(tx, account.user_id, input, device);
    }

    await consume(tx, email, action, null, code);
    const existing = await lookup(tx, email);
    let id;
    if (action === "signup") {
      ensure(!existing, "Unable to create this account.");
      const row = await first(tx, `INSERT INTO users(name,email,age,"subscriptionId","isOnboarded")
        VALUES ($1,$2,0,'free',false) RETURNING id`, [nameOf(input.name), email]);
      id = row.id;
    } else {
      ensure(existing && (!existing.email || existing.email === email));
      id = existing.id;
      const account = await first(tx, "SELECT * FROM auth_accounts WHERE user_id=$1 FOR UPDATE", [id]);
      if (account) {
        ensure(account.email === email);
        await secondFactor(tx, account, otp);
      }
      await revokeAll(tx, id);
    }
    const hash = await passwordHash(password);
    await tx.query(`INSERT INTO auth_accounts(user_id,email,password_hash) VALUES ($1,$2,$3)
      ON CONFLICT (user_id) DO UPDATE SET password_hash=excluded.password_hash,pending_secret=NULL`, [id,email,hash]);
    return openSession(tx, id, input, device);
  });
}

async function deleteAccount(tx, user) {
  const owner = [user.ownerEmail];
  await tx.query("DELETE FROM auth_challenges WHERE email=$1", [user.email]);
  await tx.query('DELETE FROM achievements WHERE "userId"=$1', [user.id]);
  await tx.query('DELETE FROM user_activity WHERE "userEmail"=$1', owner);
  await tx.query('DELETE FROM quizzes WHERE "userEmail"=$1', owner);
  await tx.query('DELETE FROM "enrollCourse" WHERE "userEmail"=$1', owner);
  // Do not erase another learner's enrollment when the author leaves.
  await tx.query(`DELETE FROM courses WHERE "userEmail"=$1 AND NOT EXISTS
    (SELECT 1 FROM "enrollCourse" e WHERE e.cid=courses.cid)`, owner);
  const shared = await first(tx, 'SELECT 1 FROM courses WHERE "userEmail"=$1 LIMIT 1', owner);
  if (shared) {
    const archived = "archive-" + randomBytes(16).toString("hex") + "@deleted.invalid";
    await tx.query("INSERT INTO users(name,email,age) VALUES ('Former author',$1,0)", [archived]);
    await tx.query('UPDATE courses SET "userEmail"=$1 WHERE "userEmail"=$2', [archived,user.ownerEmail]);
  }
  await tx.query("DELETE FROM users WHERE id=$1", [user.id]);
  return { clear: true };
}

export async function handleAuth(db, deliver, token, input, device = "Unknown device") {
  const { action } = input;
  ensure(Object.keys(input).length <= 12 && Object.values(input).every(v =>
    typeof v === "boolean" || v === null || typeof v === "string"));
  ensure(Object.entries(input).every(([key,value]) =>
    key === "avatar" || typeof value !== "string" || value.length <= 512));
  if (action === "send" && input.purpose !== "email") {
    return sendChallenge(db, deliver, emailOf(input.email), input.purpose, null);
  }
  if (["signup","login","reset"].includes(action)) return authenticate(db, input, device);
  if (action === "logout") {
    if (token) await db.query("DELETE FROM auth_sessions WHERE token_hash=$1", [digest(token)]);
    return { clear: true };
  }
  const user = await session(db, token);
  if (action === "session") return { user: publicUser(user) };
  ensure(user, "Sign in again to continue.", 401);
  const id = user.id;
  if (action === "sessions") {
    const { rows } = await db.query(`SELECT id,device,created_at,expires_at,id=$2 AS current
      FROM auth_sessions WHERE user_id=$1 AND expires_at>now() ORDER BY created_at DESC`, [id,user.sid]);
    return { sessions: rows };
  }
  if (action === "revoke") {
    await db.query("DELETE FROM auth_sessions WHERE user_id=$1 AND id::text=$2 AND id<>$3", [id,input.id,user.sid]);
    return {};
  }
  if (action === "logoutAll") {
    await revokeAll(db,id);
    return { clear: true };
  }
  if (action === "send") return sendChallenge(db, deliver, emailOf(input.email), "email", id);
  if (action === "profile") {
    const avatar = input.avatar || null;
    ensure(!avatar || (typeof avatar === "string" && avatar.length < 200000 &&
      /^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(avatar)), "Use a smaller profile photo.");
    await db.transaction(async tx => {
      await tx.query("UPDATE users SET name=$1 WHERE id=$2", [nameOf(input.name), id]);
      await tx.query("UPDATE auth_accounts SET avatar=$1 WHERE user_id=$2", [avatar,id]);
    });
    return {};
  }
  await limit(db, "security", id, 15);
  return db.transaction(async tx => {
    const account = await first(tx, "SELECT * FROM auth_accounts WHERE user_id=$1 FOR UPDATE", [id]);
    ensure(account && await session(tx, token), "Sign in again.", 401);
    await checkPassword(input.currentPassword, account.password_hash);
    await secondFactor(tx, account, input.otp);
    let result = {};
    if (action === "password") {
      await tx.query("UPDATE auth_accounts SET password_hash=$1,pending_secret=NULL WHERE user_id=$2",
        [await passwordHash(input.password),id]);
    } else if (action === "email") {
      const email = emailOf(input.email);
      await consume(tx, email, "email", id, input.code);
      ensure(!await lookup(tx, email), "Email unavailable.");
      await tx.query("UPDATE auth_accounts SET email=$1,verified_at=now(),pending_secret=NULL WHERE user_id=$2", [email,id]);
    } else if (action === "setup") {
      ensure(!account.mfa_secret);
      const totp = new TOTP({ issuer: "KnowGrow", label: user.email });
      await tx.query("UPDATE auth_accounts SET pending_secret=$1 WHERE user_id=$2", [seal(totp.secret.base32),id]);
      return { qr: await QRCode.toDataURL(totp.toString()), seed: totp.secret.base32 };
    } else if (action === "enable") {
      ensure(!account.mfa_secret && account.pending_secret);
      await secondFactor(tx, account, input.otp, true);
      const codes = Array.from({ length: 8 }, () => randomBytes(8).toString("hex"));
      await tx.query(`UPDATE auth_accounts SET mfa_secret=pending_secret, pending_secret=NULL,
        recovery_hashes=$1 WHERE user_id=$2`, [codes.map(c => mac("backup:" + c)),id]);
      result = { codes };
    } else if (action === "disable") {
      ensure(account.mfa_secret);
      await tx.query("UPDATE auth_accounts SET mfa_secret=NULL,last_otp=NULL,recovery_hashes='{}' WHERE user_id=$1", [id]);
    } else if (action === "delete") {
      ensure(input.confirm === "DELETE", "Type DELETE to confirm.");
      return deleteAccount(tx, user);
    } else ensure(false);
    await tx.query("DELETE FROM auth_challenges WHERE email=$1 OR owner_id=$2", [user.email,id]);
    await revokeAll(tx, id);
    return { ...result, ...await openSession(tx, id, input, device) };
  });
}
