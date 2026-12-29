import {pythonEnrollment} from "../../../lib/file-courses/service";
import { announce } from "../../../lib/learning/live.mjs";
import { database } from "../../../lib/auth/database.mjs";
import { saveProgress } from "../../../lib/learning/activity.mjs";
import { coursesTable, enrollCourseTable } from "../../../config/schema";
import { db } from "../../../config/db";
import { currentUser } from "@/lib/session";
import { and, desc, eq, getTableColumns } from "drizzle-orm";
import { z } from "zod";
import { successResponse, errorResponse, serialize, safeParseJson } from "../../../lib/api-utils";
import { CourseSchema } from "../../../lib/schemas";

const EnrollSchema = z.object({
  courseId: z.string().min(1),
});


export async function POST(req) {
  const user = await currentUser();
  if (!user) return errorResponse("Unauthorized",401);
  const parsed = EnrollSchema.safeParse(await req.json());
  if (!parsed.success) return errorResponse("Invalid course ID",400);
  const {courseId} = parsed.data;
  const result = await database.transaction(async tx => {
    await tx.query("SELECT id FROM users WHERE id=$1 FOR UPDATE",[user.id]);
    const params = [user.ownerEmail,courseId];
    const {rows:[course]} = await tx.query('SELECT name FROM courses WHERE cid=$1',[courseId]);
    if (!course) return null;
    const found = await tx.query('SELECT id FROM "enrollCourse" WHERE "userEmail"=$1 AND cid=$2',params);
    if (found.rows.length) return {resp:"Already Enrolled"};
    const inserted = await tx.query('INSERT INTO "enrollCourse" ("userEmail",cid,"completedChapters") VALUES ($1,$2,$3) RETURNING id,cid',[...params,"[]"]);
    await tx.query('INSERT INTO user_activity ("userEmail","actionType",title,"entityId","entityType") VALUES ($1,$2,$3,$4,$5)',
      [user.ownerEmail,"enroll","Enrolled in " + course.name,courseId,"course"]);
    return inserted.rows;
  });
  if (!result) return errorResponse("Course not found",404);
  announce(user.id);
  return successResponse(result);
}

export async function GET(req) {
  try {
    const user = await currentUser();
    const { searchParams } = new URL(req.url);
    const courseId = searchParams?.get("courseId");

    if (!user?.ownerEmail) {
      return errorResponse("User not authenticated", 401);
    }

    const userEmail = user.ownerEmail;

    if (courseId) {
      // Fetch course and enrollment together
      const result = await db
        .select()
        .from(coursesTable)
        .leftJoin(enrollCourseTable, and(
          eq(coursesTable.cid, enrollCourseTable.cid),
          eq(enrollCourseTable.userEmail, userEmail)
        ))
        .where(eq(coursesTable.cid, courseId))
        .limit(1);

      if (result.length === 0) {
        return errorResponse("Course not found", 404);
      }

      const row = result[0];
      
      // Defensive parsing and validation
      const courseData = {
        ...row.courses,
        courseJson: safeParseJson(row.courses.courseJson),
        courseContent: safeParseJson(row.courses.courseContent),
      };

      const enrollmentData = row.enrollCourse ? {
        ...row.enrollCourse,
        completedChapters: safeParseJson(row.enrollCourse.completedChapters, []),
      } : null;

      // Validate against schemas
      const validatedCourse = CourseSchema.safeParse(courseData);
      if (!validatedCourse.success) {
        console.error("[Validation Error] Course data invalid:", validatedCourse.error.format());
      }

      return successResponse(serialize({
        courses: courseData,
        ...(courseData.courseContent?.[0]?.v3 && enrollmentData ? (await database.query(
          'SELECT document, state FROM course_documents LEFT JOIN course_progress_v3 ON enrollment_id=$2 WHERE cid=$1',
          [courseId,enrollmentData.id])).rows[0]:{}),
        enrollCourse: enrollmentData
      }));
    }

    // List all enrollments
    const enrollments = await db
      .select({
        courses: getTableColumns(coursesTable),
        enrollCourse: getTableColumns(enrollCourseTable),
      })
      .from(coursesTable)
      .innerJoin(enrollCourseTable, eq(coursesTable.cid, enrollCourseTable.cid))
      .where(eq(enrollCourseTable.userEmail, userEmail))
      .orderBy(desc(enrollCourseTable.id))
      .limit(50);

    const serializedEnrollments = enrollments.map(row => ({
      courses: {
        ...row.courses,
        courseJson: safeParseJson(row.courses.courseJson),
        courseContent: safeParseJson(row.courses.courseContent),
      },
      enrollCourse: {
        ...row.enrollCourse,
        completedChapters: safeParseJson(row.enrollCourse.completedChapters, []),
      }
    }));

    const python=await pythonEnrollment(user.id);
    if(python)serializedEnrollments.unshift(python);
    return successResponse(serialize(serializedEnrollments));
  } catch (error) {
    console.error("[API /enroll-course GET] Error:", error);
    return errorResponse("Failed to fetch enrolled courses.", 500);
  }
}

export async function PUT(req) {
  const user = await currentUser();
  if (!user) return errorResponse("Unauthorized",401);
  const {courseId,completedChapter} = await req.json();
  const result = await saveProgress(database,user,courseId,completedChapter);
  if (!result) return errorResponse("Enrollment or progress changed. Reload the course.",409);
  return successResponse(result);
}
