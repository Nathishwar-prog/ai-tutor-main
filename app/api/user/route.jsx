import { NextResponse } from "next/server";
import { db } from "../../../config/db";
import { usersTable } from "../../../config/schema";
import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/session";

export async function GET(req) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const email = user.ownerEmail;
    if (!email) {
      return NextResponse.json({ error: "No email found" }, { status: 400 });
    }

    const existingUsers = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email));

    if (existingUsers.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ...existingUsers[0], email: user.email });
  } catch (err) {
    console.error("🔥 Error in GET /api/user:", err);
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}

export async function PATCH(req) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const email = user.ownerEmail;
    if (!email) {
      return NextResponse.json({ error: "No email found" }, { status: 400 });
    }

    const body = await req.json();
    const { isOnboarded } = body;

    if (typeof isOnboarded !== 'boolean') {
      return NextResponse.json({ error: "Invalid isOnboarded value" }, { status: 400 });
    }

    const result = await db
      .update(usersTable)
      .set({ isOnboarded })
      .where(eq(usersTable.email, email))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ...result[0], email: user.email });
  } catch (err) {
    console.error("🔥 Error in PATCH /api/user:", err);
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}
