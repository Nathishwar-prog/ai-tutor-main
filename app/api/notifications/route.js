import { currentUser } from "@/lib/session";
import { database } from "../../../lib/auth/database.mjs";
import { learningFeed, markRead } from "../../../lib/learning/feed.mjs";
import { announce } from "../../../lib/learning/live.mjs";

export async function GET(request) {
  const user = await currentUser();
  if (!user) return new Response(null,{status:401});
  const query = request.nextUrl.searchParams;
  let zone = "UTC";
  try { zone = new Intl.DateTimeFormat("en",{timeZone:query.get("zone") || "UTC"}).resolvedOptions().timeZone; }
  catch { return Response.json({error:"Invalid time zone"},{status:400}); }
  const limit = Math.max(30,Math.min(500,parseInt(query.get("limit"),10) || 30));
  return Response.json(await learningFeed(database,user,zone,limit), {headers:{"Cache-Control":"private, no-store"}});
}

export async function PATCH(request) {
  const user = await currentUser();
  if (!user) return new Response(null,{status:401});
  const { key } = await request.json();
  if (typeof key !== "string" || !/^(all|[ab]:[0-9]{1,10})$/.test(key)) return new Response(null,{status:400});
  await markRead(database,user,key);
  announce(user.id);
  return Response.json({ok:true});
}
