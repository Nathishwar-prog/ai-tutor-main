import {
  createCipheriv, createDecipheriv, createHmac, randomBytes, scrypt, timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { TOTP } from "otpauth";
import { secret } from "./session.mjs";

export class AuthError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function ensure(condition, message = "Check your details and try again.", status) {
  if (!condition) throw new AuthError(message, status);
}

export function emailOf(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  ensure(email.length <= 254 && /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email), "Enter a valid email address.");
  return email;
}

export function nameOf(value) {
  const name = typeof value === "string" ? value.trim() : "";
  ensure(name && name.length <= 100, "Enter your name (up to 100 characters).");
  return name;
}

const derive = promisify(scrypt);
async function key(password, salt) {
  return derive(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 });
}
export async function passwordHash(password) {
  ensure(typeof password === "string" && password.length >= 12 && password.length <= 128,
    "Use a password with 12 to 128 characters.");
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await key(password, salt)).toString("hex");
}
export async function checkPassword(password, hash) {
  ensure(typeof password === "string" && password.length <= 128);
  const [salt, expected] = (hash || "dummy:" + "00".repeat(64)).split(":");
  const actual = await key(password, salt);
  ensure(timingSafeEqual(actual, Buffer.from(expected, "hex")) && hash, "Incorrect email or password.", 401);
}

export const mac = input => createHmac("sha256", secret()).update(input).digest("hex");
const encryptionKey = () => Buffer.from(mac("knowgrow:otp-key:v1"), "hex");
export function seal(seed) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(seed), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}
export function authenticator(account, pending = false) {
  const data = Buffer.from(pending ? account.pending_secret : account.mfa_secret, "base64");
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  const seed = Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString();
  return new TOTP({ issuer: "KnowGrow", label: account.email, secret: seed });
}
export async function secondFactor(tx, account, otp, pending = false) {
  if (!pending && !account.mfa_secret) return;
  ensure(typeof otp === "string" && otp.trim(), "Enter your authenticator or recovery code.", 401);
  const token = otp.trim();
  const recovery = mac("backup:" + token);
  if (!pending && account.recovery_hashes.includes(recovery)) {
    await tx.query("UPDATE auth_accounts SET recovery_hashes=array_remove(recovery_hashes,$1) WHERE user_id=$2",
      [recovery, account.user_id]);
    return;
  }
  const now = Date.now();
  const delta = authenticator(account, pending).validate({ token, timestamp: now, window: 1 });
  const step = Math.floor(now / 30000) + delta;
  ensure(delta !== null && (pending || step > Number(account.last_otp)), "Enter a fresh authenticator code.", 401);
  await tx.query("UPDATE auth_accounts SET last_otp=$1 WHERE user_id=$2", [step, account.user_id]);
}
