import { NextResponse } from "next/server";
import { db } from "../../../config/db";
import { achievementsTable, usersTable } from "../../../config/schema";
import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/session";

export async function GET(req) {
  try {
    const user = await currentUser();
    
    if (!user?.ownerEmail) {
      return NextResponse.json({ error: "User not authenticated" }, { status: 401 });
    }
    
    // Get user ID from email
    const userResult = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, user.ownerEmail));
    
    if (userResult.length === 0) {
      console.log("User not found in database:", user.ownerEmail);
      return NextResponse.json({ error: "User not found in database" }, { status: 404 });
    }
    
    const userId = userResult[0].id;
    
    // Get user achievements
    const achievements = await db
      .select()
      .from(achievementsTable)
      .where(eq(achievementsTable.userId, userId))
      .orderBy(achievementsTable.earnedAt);
    
    return NextResponse.json(achievements);
  } catch (error) {
    console.error("Error fetching achievements:", error);
    return NextResponse.json(
      { error: "Failed to fetch achievements", details: error.message },
      { status: 500 }
    );
  }
}
