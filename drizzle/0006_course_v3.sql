CREATE TABLE IF NOT EXISTS course_documents (
 cid varchar(255) PRIMARY KEY REFERENCES courses(cid) ON DELETE CASCADE,
 slug varchar(255) NOT NULL UNIQUE,
 document jsonb NOT NULL CHECK (document @> '{"schemaVersion":3}' AND document #>> '{course,id}' = cid)
);
CREATE TABLE IF NOT EXISTS course_progress_v3 (
 enrollment_id integer PRIMARY KEY REFERENCES "enrollCourse"(id) ON DELETE CASCADE,
 state jsonb NOT NULL DEFAULT '{}'
);
