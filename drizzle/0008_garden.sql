CREATE TABLE IF NOT EXISTS garden_preferences (
 owner integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 zone text NOT NULL DEFAULT 'UTC',
 minutes integer NOT NULL DEFAULT 10 CHECK (minutes BETWEEN 2 AND 120),
 reminders boolean NOT NULL DEFAULT false,
 study_time text NOT NULL DEFAULT '18:00',
 weekly_goal integer NOT NULL DEFAULT 5 CHECK (weekly_goal BETWEEN 1 AND 100)
);

CREATE TABLE IF NOT EXISTS garden_subjects (
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 id uuid NOT NULL DEFAULT gen_random_uuid(), name text NOT NULL,
 archived boolean NOT NULL DEFAULT false, PRIMARY KEY(owner,id), UNIQUE(owner,name)
);
CREATE TABLE IF NOT EXISTS garden_sources (
 owner integer NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), subject uuid NOT NULL,
 version integer NOT NULL DEFAULT 1, archived boolean NOT NULL DEFAULT false,
 updated timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner,id),
 FOREIGN KEY(owner,subject) REFERENCES garden_subjects(owner,id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_recent ON garden_sources(owner,archived,updated DESC);
CREATE TABLE IF NOT EXISTS garden_versions (
 owner integer NOT NULL, source uuid NOT NULL, version integer NOT NULL,
 title text NOT NULL, body text NOT NULL, created timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner,source,version), FOREIGN KEY(owner,source) REFERENCES garden_sources(owner,id) ON DELETE CASCADE
);

ALTER TABLE garden_sources ADD COLUMN IF NOT EXISTS course_id text;
ALTER TABLE garden_sources ADD COLUMN IF NOT EXISTS lesson_id text;
ALTER TABLE garden_versions ADD COLUMN IF NOT EXISTS content_version text;
CREATE UNIQUE INDEX IF NOT EXISTS garden_lesson ON garden_sources(owner,course_id,lesson_id);
CREATE TABLE IF NOT EXISTS garden_concepts(
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 id uuid NOT NULL DEFAULT gen_random_uuid(), name text NOT NULL, confirmed boolean NOT NULL DEFAULT false,
 PRIMARY KEY(owner,id), UNIQUE(owner,name)
);
CREATE TABLE IF NOT EXISTS garden_links(
 owner integer NOT NULL, concept uuid NOT NULL, source uuid NOT NULL, version integer NOT NULL, excerpt text NOT NULL,
 PRIMARY KEY(owner,concept,source,version),
 FOREIGN KEY(owner,concept) REFERENCES garden_concepts(owner,id) ON DELETE CASCADE,
 FOREIGN KEY(owner,source,version) REFERENCES garden_versions(owner,source,version) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_link_sources ON garden_links(owner,source,version);

CREATE TABLE IF NOT EXISTS garden_sessions (
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE, id uuid NOT NULL,
 started timestamptz NOT NULL DEFAULT now(), finished timestamptz, mode text NOT NULL CHECK(mode IN ('practice','review')),
 PRIMARY KEY(owner,id)
);
CREATE INDEX IF NOT EXISTS garden_resume ON garden_sessions(owner,finished,started DESC);
CREATE TABLE IF NOT EXISTS garden_questions (
 owner integer NOT NULL, session uuid NOT NULL, id uuid NOT NULL DEFAULT gen_random_uuid(), position integer NOT NULL,
 concept uuid NOT NULL, source uuid NOT NULL, version integer NOT NULL, subject uuid NOT NULL,
 snapshot jsonb NOT NULL, PRIMARY KEY(owner,session,id), UNIQUE(owner,session,position),
 FOREIGN KEY(owner,session) REFERENCES garden_sessions ON DELETE CASCADE,
 FOREIGN KEY(owner,concept,source,version) REFERENCES garden_links ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS garden_answers (
 owner integer NOT NULL, session uuid NOT NULL, question uuid NOT NULL, choice integer NOT NULL,
 confidence integer NOT NULL CHECK(confidence BETWEEN 1 AND 5), correct boolean NOT NULL, answered timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner,session,question), FOREIGN KEY(owner,session,question) REFERENCES garden_questions ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_history ON garden_answers(owner,answered DESC);

CREATE TABLE IF NOT EXISTS garden_events(
 owner integer NOT NULL, session uuid NOT NULL, question uuid NOT NULL, concept uuid NOT NULL, seq bigserial NOT NULL,
 input jsonb NOT NULL,state jsonb NOT NULL,PRIMARY KEY(owner,session,question),
 FOREIGN KEY(owner,session,question) REFERENCES garden_answers ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_latest ON garden_events(owner,concept,seq DESC);

CREATE TABLE IF NOT EXISTS garden_jobs(
 owner integer NOT NULL,id uuid NOT NULL DEFAULT gen_random_uuid(),source uuid NOT NULL,version integer NOT NULL,concept uuid,
 created timestamptz NOT NULL DEFAULT now(),kind text NOT NULL,status text NOT NULL DEFAULT 'working',result jsonb,
 PRIMARY KEY(owner,id),FOREIGN KEY(owner,source,version) REFERENCES garden_versions ON DELETE CASCADE,
 FOREIGN KEY(owner,concept) REFERENCES garden_concepts ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_usage ON garden_jobs(owner,created DESC);
CREATE TABLE IF NOT EXISTS garden_reports(
 owner integer NOT NULL,session uuid NOT NULL,question uuid NOT NULL,reason text NOT NULL,PRIMARY KEY(owner,session,question),
 FOREIGN KEY(owner,session,question) REFERENCES garden_answers ON DELETE CASCADE
);

ALTER TABLE garden_preferences ADD COLUMN IF NOT EXISTS email_reminders boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS garden_reminders(
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,day text NOT NULL,channel text NOT NULL,
 dismissed boolean NOT NULL DEFAULT false,created timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(owner,day,channel)
);
CREATE TABLE IF NOT EXISTS garden_deferrals(
 owner integer NOT NULL,concept uuid NOT NULL,seq bigint NOT NULL,until_day text NOT NULL,PRIMARY KEY(owner,concept),
 FOREIGN KEY(owner,concept) REFERENCES garden_concepts ON DELETE CASCADE
);
