ALTER TABLE quizzes ALTER COLUMN "quizData" TYPE jsonb USING "quizData"::jsonb;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS "schemaVersion" integer NOT NULL DEFAULT 2;
ALTER TABLE quizzes DROP CONSTRAINT IF EXISTS quiz_choice_format;
ALTER TABLE quizzes ADD CONSTRAINT quiz_choice_format CHECK (
  ("schemaVersion" = 2 AND "quizData"->>'version' = '2'
   AND jsonb_typeof("quizData"->'questions') = 'array'
   AND "questionCount" BETWEEN 1 AND 15
   AND jsonb_array_length("quizData"->'questions') = "questionCount"
   AND NOT jsonb_path_exists("quizData", '$.questions[*] ? (!exists(@.type) || !(@.type == "single" || @.type == "multiple" || @.type == "output" || @.type == "debug") || !exists(@.options) || @.options.type() != "array" || @.options.size() < 2 || !exists(@.correctAnswers) || @.correctAnswers.type() != "array" || @.correctAnswers.size() < 1)')
  ) IS TRUE
);
