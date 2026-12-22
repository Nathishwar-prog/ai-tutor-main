import { getAdminUser } from "@/lib/admin";
import { currentUser } from "@/lib/session";
import { database } from "../../../../../lib/auth/database.mjs";
import { validate } from "../../../../../lib/learning/v3.mjs";
export async function POST(req) {
  if (!(await getAdminUser()))
    return Response.json({ error: "Admin access required" }, { status: 403 });
  const user = await currentUser();
  let doc, content;
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw) > 4000000)
      throw Error("Maximum upload size is 4 MB");
    doc = JSON.parse(raw.replace(/^\uFEFF/, ""));
    content = validate(doc);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
  const c = doc.course;
  const outline = {
    courseTitle: c.title,
    description: c.description,
    category: c.category,
    level: c.startingLevel,
    chapters: content.map((x) => ({
      chapterName: x.chapterName,
      topics: x.courseData.topics.map((t) => t.topic),
    })),
  };
  try {
    await database.transaction(async (tx) => {
      await tx.query(
        'INSERT INTO courses(cid,name,description,"noOfChapters","includeVideo",level,category,"courseJson","courseContent","userEmail") VALUES ($1,$2,$3,$4,false,$5,$6,$7,$8,$9)',
        [
          c.id,
          c.title,
          c.description.slice(0, 1000),
          content.length,
          c.startingLevel,
          c.category,
          JSON.stringify(outline),
          JSON.stringify(content),
          user.ownerEmail,
        ],
      );
      await tx.query(
        "INSERT INTO course_documents(cid,slug,document) VALUES ($1,$2,$3)",
        [c.id, c.slug, JSON.stringify(doc)],
      );
    });
    return Response.json({ cid: c.id }, { status: 201 });
  } catch (e) {
    return e.code === "23505"
      ? Response.json(
          { error: "Course ID or slug already exists" },
          { status: 409 },
        )
      : Response.json(
          { error: "Import failed. No course was saved." },
          { status: 500 },
        );
  }
}
