import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";

const issuer = "knowgrow";
export const cookieName = process.env.NODE_ENV === "production" ? "__Host-kg_session" : "kg_session";
export const digest = value => createHash("sha256").update(value).digest("hex");
export function secret() {
  const key = process.env.AUTH_SECRET;
  if (!key || Buffer.byteLength(key) < 32) throw new Error("Missing secure AUTH_SECRET");
  return key;
}

export async function issueSession(db, id, device, remember) {
  const jti = randomUUID();
  const maxAge = remember ? 30 * 86400 : 86400;
  const token = jwt.sign({}, secret(), {
    subject: String(id), jwtid: jti, algorithm: "HS256", issuer, audience: "web", expiresIn: maxAge,
  });
  await db.query(`INSERT INTO auth_sessions(id,user_id,device,token_hash,expires_at)
    VALUES ($1,$2,$3,$4,to_timestamp($5))`, [jti, id, device.slice(0, 200), digest(token), jwt.decode(token).exp]);
  return { token, maxAge };
}

export async function session(db, token) {
  if (!token) return null;
  const key = secret();
  let claims;
  try {
    claims = jwt.verify(token, key, { algorithms: ["HS256"], issuer, audience: "web" });
  } catch { return null; }
  const { rows } = await db.query(`SELECT s.id AS sid, u.id::text AS id, u.name, u.email AS "ownerEmail",
      u."subscriptionId", u."isOnboarded", a.email, a.avatar, a.mfa_secret IS NOT NULL AS mfa
    FROM auth_sessions s JOIN auth_accounts a ON a.user_id=s.user_id JOIN users u ON u.id=a.user_id
    WHERE s.id=$1 AND s.user_id=$2 AND s.token_hash=$3 AND s.expires_at>now()`,
    [claims.jti, claims.sub, digest(token)]);
  return rows[0] ?? null;
}

export function publicUser(account) {
  if (!account) return null;
  const { sid, ownerEmail, ...user } = account;
  return { ...user, firstName: user.name.split(" ")[0] };
}
