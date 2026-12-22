-- Course content stays on disk. Progress survives content revisions with stable IDs.
CREATE TABLE IF NOT EXISTS file_enrollments (
 user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 course_id text NOT NULL, content_version text NOT NULL,
 last_lesson text, enrolled_at timestamptz NOT NULL DEFAULT now(),
 active_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id, course_id)
);
CREATE TABLE IF NOT EXISTS file_progress (
 user_id integer NOT NULL, course_id text NOT NULL, lesson_id text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('lesson','exercise','quiz','assessment','project','milestone')),
 item_id text NOT NULL, content_version text NOT NULL,
 completed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,course_id,lesson_id,kind,item_id),
 FOREIGN KEY(user_id,course_id) REFERENCES file_enrollments ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS file_drafts (
 user_id integer NOT NULL, course_id text NOT NULL, lesson_id text NOT NULL,
 task_id text NOT NULL, code text NOT NULL, content_version text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,course_id,lesson_id,task_id),
 FOREIGN KEY(user_id,course_id) REFERENCES file_enrollments ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS file_attempts (
 user_id integer NOT NULL, course_id text NOT NULL, request_id uuid NOT NULL,
 lesson_id text NOT NULL, item_id text NOT NULL, content_version text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('exercise','quiz','assessment')),
 submitted_at timestamptz NOT NULL DEFAULT now(), code text,
 answers jsonb, result jsonb NOT NULL, score integer NOT NULL CHECK(score BETWEEN 0 AND 100),
 passed boolean NOT NULL,
 PRIMARY KEY(user_id,course_id,request_id),
 FOREIGN KEY(user_id,course_id) REFERENCES file_enrollments ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS file_attempts_lookup ON file_attempts(user_id,course_id,lesson_id,item_id,submitted_at DESC);
CREATE TABLE IF NOT EXISTS file_xp (
 user_id integer NOT NULL, course_id text NOT NULL, lesson_id text NOT NULL,
 kind text NOT NULL, item_id text NOT NULL, points integer NOT NULL CHECK(points>0),
 awarded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,course_id,lesson_id,kind,item_id),
 FOREIGN KEY(user_id,course_id,lesson_id,kind,item_id) REFERENCES file_progress ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS file_events (
 user_id integer NOT NULL, course_id text NOT NULL, lesson_id text NOT NULL,
 request_id uuid NOT NULL, item_id text NOT NULL, content_version text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('attempt','hint','active','complete')),
 correct boolean, error_category text, active_seconds integer CHECK(active_seconds BETWEEN 1 AND 60),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id,course_id,request_id,kind,item_id),
 FOREIGN KEY(user_id,course_id) REFERENCES file_enrollments ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS file_events_expiry ON file_events(occurred_at);
