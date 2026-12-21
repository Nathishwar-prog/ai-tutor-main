import { announce } from "../../../lib/learning/live.mjs";
import { database } from "../../../lib/auth/database.mjs";
import { recordPractice } from "../../../lib/learning/activity.mjs";
import { userActivityTable } from "../../../config/schema";
import { db } from "../../../config/db";
import { currentUser } from "@/lib/session";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  const body = await req.json().catch(() => null);
  if (!body || !await recordPractice(database,user,body)) {
    return NextResponse.json({error:"Invalid or incomplete activity"},{status:400});
  }
  announce(user.id);
  return NextResponse.json({success:true});
}

export async function GET(req) {
  try {
    const user = await currentUser();

    if (!user?.ownerEmail) {
      return NextResponse.json({ error: "User not authenticated" }, { status: 401 });
    }

    const userEmail = user.ownerEmail;
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);

    const activities = await db
      .select()
      .from(userActivityTable)
      .where(eq(userActivityTable.userEmail, userEmail))
      .orderBy(desc(userActivityTable.createdAt))
      .limit(limit);

    const formattedActivities = activities.map(activity => ({
      id: `activity-${activity.id}`,
      type: getActivityDisplayType(activity.actionType),
      title: activity.title,
      timestamp: activity.createdAt,
      actionType: activity.actionType,
      entityId: activity.entityId,
      entityType: activity.entityType
    }));

    return NextResponse.json({ success: true, activities: formattedActivities });
  } catch (error) {
    console.error("[API /activity GET] Error:", error);
    return NextResponse.json(
      { success: false, activities: [] },
      { status: 500 }
    );
  }
}

function getActivityDisplayType(actionType) {
  switch (actionType) {
    case 'chapter_complete':
    case 'course_complete':
      return 'success';
    case 'enroll':
    case 'quiz_create':
      return 'info';
    case 'quiz_complete':
      return 'award';
    default:
      return 'info';
  }
}
