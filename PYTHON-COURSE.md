# KnowGrow Python

The signed-in entry point is [/course/python](/course/python). Explore lists the course and My Learning shows it after enrollment. The [roadmap](/course/python/roadmap) and lesson view reuse the shared course components. Select a section from a chapter or resume the last unfinished page. On small screens, use the Syllabus button. Mini-projects follow the lessons they depend on, level assessments follow each level’s last chapter, and the capstone and final assessment close the last chapter. The course includes 52 lessons, 19 chapter assessments, five level assessments, nine mini-projects, a capstone and a final assessment.

## Installation

1. Use Node 24, install dependencies with `npm ci` and configure the existing authentication and PostgreSQL environment. Apply earlier application migrations first on a fresh database.
2. Run `node scripts/file-courses-db.mjs migrate`. This applies the idempotent migration in `drizzle/0007_file_courses.sql` and verifies the six tables. It inserts no course rows.
3. Configure the external runner below to enable submissions. Reading, quizzes, hints, milestone tracking and explicit draft saves work without it. The service returns HTTP 503 for unavailable execution. No attempt, pass, solution access or XP is granted for a service failure. Required exercises cannot be completed until execution is configured.
4. Build using `npm run build` and start using `npm start`. Schedule `node scripts/file-courses-db.mjs prune` daily with the same database credentials on the deployment host. The repository provides the job, not a hosted scheduler.

## Content updates

Keep the reviewed, original JSON at `content/courses/python.json`. Do not put it under public or import it through the legacy database course editor. The service in `lib/file-courses/service.ts` reads the private file and validates it using the typed schema in `python.ts`. The outline is independent of the selected page. Lesson responses are assembled from explicitly selected fields. The browser never needs the source file.

Keep the IDs of unchanged items stable. Use new IDs for replacements that should require new credit. A SHA-256 prefix identifies each byte revision independently of schemaVersion. Earlier completions and one-time awards follow stable IDs. Solutions require an attempt on the current revision. Restart or redeploy after a change to refresh the server cache. Update fixture counts and test cases when the curriculum changes.

## Isolated runner contract

Set server-only environment variables `PYTHON_RUNNER_URL` to the full HTTPS endpoint and `PYTHON_RUNNER_TOKEN` to its bearer token. The endpoint must accept JSON POST requests without redirects. The application waits up to 45 seconds for a batch. No endpoint is bundled. Only use a service approved for learner code and private tests.

The runner must enforce the supplied Python 3.12+ runtime, no network, a fresh disposable workspace per test, 5 seconds wall time, 256 MiB memory, 65,536 bytes output and 1 MiB workspace. Keep the test harness, runner credentials, and assessment rules isolated from learner code. Discard workspaces and avoid logging code, hidden cases or outputs.

- In `stdio` mode the request contains runtime, files keyed by main.py, and ordered cases with id and stdin. Return a JSON array in the same order with id, stdout, stderr, integer exitCode, and category. Category is null on normal execution or one of syntax, runtime, timeout, memory and output. KnowGrow compares exact outputs with CRLF normalized to LF. Only visible test output reaches the learner.
- In `project` mode the request contains runtime, files, rules, criteria, rubric and trustedTests. Run the trusted suite independently of learner-supplied tests and enforce the behavior checks. Return integer tests, failures and errors, a checks object mapping criterion IDs to booleans, and an ordered points array matching the rubric. KnowGrow requires at least 18 tests, zero failures and errors, all mandatory checks, and 70 rubric points. A runner unable to assess an item should report service failure instead of awarding credit.

## Learner records

The session supplies the user ID. Enrollment, visits, completion, attempts, drafts, events and XP are keyed by user and course. XP is granted once per completed entity. Lesson XP is the sum of the exercise and quiz awards. Quiz credit requires exact answer sets. Drafts are saved with **Save draft** or on submission. Changes left only in Monaco are temporary.

Drafts and submission code and output expire after 30 days. Analytics events expire after 90 days. Reads enforce these cutoffs and the daily prune command physically removes expired data. Scores, selected answers, completion and the XP ledger persist until account deletion. Events contain identifiers, bounded time, correctness and error categories. Focused time uses 30-second intervals with a two-minute inactivity cutoff. No keystrokes are stored. Mastery is a heuristic correct-attempt percentage after at least three observations. Review suggestions use recurring errors or a rate below 70%. No external AI provider receives learner records.

## Checks

- `node --test scripts/python.test.mjs` validates the actual document, response boundaries, grading, learner isolation, persistence, retention, one-time credit and all 87 sections. Runner responses in these tests are fixtures only.
- `node --test scripts/*.test.mjs` runs the project suite after a build.
- `node scripts/python-browser.mjs --temporary-fixture` uses Chrome and a disposable learner against the configured development database. It cleans up the learner on exit.
