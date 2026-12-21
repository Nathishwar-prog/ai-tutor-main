import { cookies } from "next/headers";
import { database } from "../../lib/auth/database.mjs";
import { session, cookieName } from "../../lib/auth/session.mjs";

export async function currentUser() {
  return session(database, (await cookies()).get(cookieName)?.value);
}

