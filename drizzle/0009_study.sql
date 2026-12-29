ALTER TABLE garden_preferences ADD COLUMN IF NOT EXISTS study_days jsonb NOT NULL DEFAULT '[1,2,3,4,5,6,0]';
ALTER TABLE garden_preferences ADD COLUMN IF NOT EXISTS focus jsonb NOT NULL DEFAULT '[]';
CREATE TABLE IF NOT EXISTS garden_days(
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,day text NOT NULL,
 policy jsonb NOT NULL,planned jsonb NOT NULL,PRIMARY KEY(owner,day)
);
CREATE TABLE IF NOT EXISTS garden_tasks(
 owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,id uuid NOT NULL DEFAULT gen_random_uuid(),
 day text NOT NULL,activity text NOT NULL,item jsonb NOT NULL,session uuid,
 started timestamptz,finished timestamptz,evidence jsonb,
 PRIMARY KEY(owner,id),UNIQUE(owner,session),
 FOREIGN KEY(owner,session) REFERENCES garden_sessions(owner,id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS garden_open_task ON garden_tasks(owner,activity) WHERE finished IS NULL;
CREATE INDEX IF NOT EXISTS garden_task_day ON garden_tasks(owner,day);


ALTER TABLE garden_preferences ADD COLUMN IF NOT EXISTS paused boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS garden_recall(
 owner integer NOT NULL,id uuid NOT NULL,concept uuid NOT NULL,source uuid NOT NULL,version integer NOT NULL,
 kind text NOT NULL, snapshot jsonb NOT NULL,hints integer NOT NULL DEFAULT 0,
 created timestamptz NOT NULL DEFAULT now(), submitted timestamptz,response text,feedback jsonb,reported boolean NOT NULL DEFAULT false,
 PRIMARY KEY(owner,id),FOREIGN KEY(owner,concept,source,version) REFERENCES garden_links ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS garden_recall_recent ON garden_recall(owner,created DESC);

CREATE TABLE IF NOT EXISTS garden_targets(
owner integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,id uuid NOT NULL,revision integer NOT NULL,
spec jsonb NOT NULL,baseline bigint NOT NULL,created timestamptz NOT NULL,
PRIMARY KEY(owner,id,revision));
