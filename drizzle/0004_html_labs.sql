CREATE TABLE IF NOT EXISTS html_attempts (
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cid varchar(255) NOT NULL REFERENCES courses(cid) ON DELETE CASCADE,
  chapter integer NOT NULL CHECK (chapter >= 0),
  code text NOT NULL CHECK (length(code) <= 12000),
  passed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id,cid,chapter)
);
