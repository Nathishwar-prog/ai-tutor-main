CREATE TABLE IF NOT EXISTS garden_edges(
owner integer NOT NULL,id uuid NOT NULL DEFAULT gen_random_uuid(),foundation uuid NOT NULL,topic uuid NOT NULL,
kind text NOT NULL CHECK(kind IN ('requires','related')), suggested boolean NOT NULL DEFAULT false,
PRIMARY KEY(owner,id),CHECK(foundation<>topic),UNIQUE(owner,foundation,topic,kind),
FOREIGN KEY(owner,foundation) REFERENCES garden_concepts ON DELETE CASCADE,
FOREIGN KEY(owner,topic) REFERENCES garden_concepts ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS garden_documents(
owner integer REFERENCES users ON DELETE CASCADE,id uuid NOT NULL DEFAULT gen_random_uuid(),digest text NOT NULL,filename text NOT NULL,original text,pages jsonb NOT NULL,saved jsonb NOT NULL DEFAULT '{}',created timestamptz DEFAULT now() NOT NULL,PRIMARY KEY(owner,id),UNIQUE(owner,digest));
CREATE TABLE IF NOT EXISTS garden_work(owner integer NOT NULL,concept uuid NOT NULL,step integer NOT NULL,draft text NOT NULL DEFAULT '',hints integer NOT NULL DEFAULT 0,history jsonb NOT NULL DEFAULT '[]',PRIMARY KEY(owner,concept,step),FOREIGN KEY(owner,concept) REFERENCES garden_concepts ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS garden_choices(owner integer NOT NULL,concept uuid NOT NULL,feedback text NOT NULL,until_day text NOT NULL,PRIMARY KEY(owner,concept),FOREIGN KEY(owner,concept) REFERENCES garden_concepts ON DELETE CASCADE);