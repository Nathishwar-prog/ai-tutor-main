import { currentUser } from "@/lib/session";
import { database } from "../../../../lib/auth/database.mjs";
import { learningStream } from "../../../../lib/learning/stream.mjs";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const user = await currentUser();
  if (!user) return new Response(null,{status:401});
  return learningStream(database,user,request.signal);
}
