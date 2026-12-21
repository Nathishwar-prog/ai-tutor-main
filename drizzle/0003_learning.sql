CREATE TABLE IF NOT EXISTS learning_reads (
  user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  activity_until bigint NOT NULL DEFAULT 0,
  award_until bigint NOT NULL DEFAULT 0,
  seen text[] NOT NULL DEFAULT '{}',
  revision bigint NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS activity_inbox ON user_activity ("userEmail",id);
CREATE INDEX IF NOT EXISTS achievement_inbox ON achievements ("userId",id);
