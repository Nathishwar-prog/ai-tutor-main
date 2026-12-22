import { normalizeQuiz } from "../../../lib/studio/quiz.mjs";
import { announce } from "../../../lib/learning/live.mjs";
import { quizzesTable, userActivityTable } from "../../../config/schema";
import { db } from "../../../config/db";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { currentUser } from "@/lib/session";

const serialize = (obj) =>
  JSON.parse(
    JSON.stringify(obj, (_, v) => (typeof v === "bigint" ? Number(v) : v)),
  );

export async function POST(req) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await req.json();
    const { quizId, topic, difficulty, questionCount, questionTypes } = body;
    if (typeof quizId !== "string" || !/^[\w-]{1,100}$/.test(quizId))
      return NextResponse.json({ error: "Invalid quiz ID" }, { status: 400 });
    let quizData;
    try {
      quizData = normalizeQuiz(body.quizData, {
        topic,
        difficulty,
        questionCount,
        questionTypes,
      });
    } catch {
      return NextResponse.json(
        { error: "Invalid options or answer key." },
        { status: 400 },
      );
    }
    const { title, description } = quizData;
    const userEmail = user.ownerEmail;

    await db.transaction(async (tx) => {
      await tx.insert(quizzesTable).values({
        quizId,
        title,
        description: description || "",
        topic,
        difficulty,
        questionCount,
        quizData,
        userEmail,
        createdBy: user.id,
      });

      await tx
        .insert(userActivityTable)
        .values({
          userEmail,
          actionType: "quiz_create",
          title: ("Created quiz: " + title).slice(0, 500),
          entityId: quizId,
          entityType: "quiz",
          metadata: { topic, difficulty, questionCount },
        });
    });
    announce(user.id);

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Error saving quiz:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}

export async function GET(req) {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 },
      );
    }

    const result = await db
      .select()
      .from(quizzesTable)
      .orderBy(desc(quizzesTable.createdAt));

    return NextResponse.json({
      success: true,
      quizzes: serialize(
        result.map((quiz) => ({
          ...quiz,
          userId: quiz.userEmail === user.ownerEmail ? user.id : null,
        })),
      ),
      currentUserId: user.id,
    });
  } catch (error) {
    console.error("Error fetching quizzes:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 },
    );
  }
}
