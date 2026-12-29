# Knowledge Garden implementation checklist

This is the historical MVP record. For the reorganized study pages, use [current setup](GARDEN-SETUP.md) and [current verification](GARDEN-VERIFICATION.md).

Baseline on Node 24 and npm before editing — 32 tests passed across auth, learning, Python, v3, HTML and studio. Production HTTP and cloud browser checks remain separate. No lint script or installed ESLint was present. Preserve the 20 existing modified/deleted paths from the shared course layout work. Existing AI Brain adapter supports confidence, outcomes and recommendations. It has no configured endpoint here. Keep course JSON private.

| Phase | Reuse and changes across storage, API and UI | Acceptance and test gate | Status and blockers |
|---|---|---|---|
| 0 | Session, proxy, Neon transactions, Zod and PGlite. Add an owner-scoped API and settings. | Reject anonymous and foreign access, test two users and invalid inputs | Two-user PGlite test passed including migration replay. Protected preview build, HTTP and Chrome passed. |
| 1 | Shared workspace, subjects and immutable note revisions, search, archive and dashboard | Reopen, update, preserve history, check ownership and size limits | PGlite passed search, archive, restore, immutable versions, two-owner isolation, input limits. Chrome passed |
| 2 | Link confirmed concepts to versioned excerpts and file lessons | Multiple sources, retry, archive, cold start | PGlite passed owned links, retry, archive, rename and confirmation. Python lesson link wired. Chrome passed |
| 3 | Snapshot quiz, confidence and resume using existing buttons | No leaked answers, grade once, race, rollback and refresh | PGlite passed checked questions, concurrent retries, snapshot immutability, resume and confidence rejection. Chrome passed. |
| 4 | Answer history, summaries, notebook and retry | Confidence mismatch, references and filtered history | PGlite filtered history, ownership, retry and snapshot tests passed. TypeScript and ESLint clean. Chrome passed. |
| 5 | Deterministic scheduling and versioned review events | Controlled time and transition matrix | Seven tests passed including rollback, matrix, local DST. Types and lint clean. |
| 6 | Planner, due queue, budget and recovery | Time zones, stable ordering, unfinished review, browser core loop | Passed |
| 7 | Hosted AI adapter, consent, jobs and reports | Mock responses, validation, limits and evaluation set | Mocked consent, schema, quota, duplicate, report and ownership passed after enforcing minimum suggestion support. Types and lint clean. See GARDEN-EVAL.md for optional live tests. |
| 8 | Persist scoped tutoring and viva | Isolation, retry, cancellation and no score changes | Mock failure, context isolation, persisted turns, unchanged scores passed after correcting transcript transaction scope. TypeScript and lint passed. |
| 9 | Existing dashboard, garden and accessible list | Denominators, dates, attention and keyboard/mobile checks | Empty, seven and 28 day windows, confidence and urgency passed. Shared accessible cards and CSS perspective. Types and lint passed. Chrome passed mobile layout and keyboard view switch. |
| 10 | Preferences, delivery ledger, reminders, recovery and goals | Idempotency, local time and opt-out | Passed clock, email retry with mock, opt-out, dismissal, daily deduplication and preserved history. External delivery disabled until scheduled. |

## Scheduling policy v1

No attempts means Not assessed. Track the last five attempts for recent accuracy. Confidence 4–5 with an error flags possible misconception. Confidence 1–2 is low. Errors reset stage to zero and schedule one day. A low-confidence success keeps the stage and schedules one day. The first quiz starts stage zero. Only correct scheduled reviews due at submission with confidence at least 3 advance one stage, capped at four. Other successes retain the earlier existing due date. Stage intervals are 1, 2, 4, 7 and 14 calendar days in learner time. A missed date changes urgency only. Growing requires at least two stage advances. These are product heuristics.

Phases 0–2 — Private preview 4RS3h9ca59Y7YZSkg3LhPq7Z5mzE passed build and Chrome library, reload, confirmation and link flow. TypeScript and targeted ESLint passed. Migration 0008 applied to Neon. Three garden tests passed.

Phases 3–6 — Session, question, answer and event tables applied and verified. Eight tests passed with TypeScript and targeted ESLint. Planner prioritizes possible misconceptions, then other errors, then tentative successes and other successes. Ties use oldest date then concept UUID. Queue only confirmed concepts linked to active current versions. Relink after editing. Archive keeps every snapshot and hides its source from new quizzes.

Phases 0–6 verified on private Vercel 2dAptuQZGEFtDt63bnEQukn15NLR. Chrome completed source through scheduled review with a forced due date on the disposable learner.
## Runbook

Use Node 24, npm and the existing application configuration from README.md. For a new environment, initialize the base application and auth schema first. Keep DATABASE_URL, AUTH_SECRET and all provider keys on the server. Set AUTH_ORIGIN to the deployment origin. Keep secrets out of Git. Use a disposable database for browser testing. The additive SQL in drizzle/0008_garden.sql is the migration source of truth. The runner replays it in one transaction and verifies every table. The Drizzle definitions live in config/garden-schema.js.

```sh
npm ci
node scripts/garden-migrate.mjs
npm run dev
```

Production and test commands follow. Stop a development server before using its build directory. The HTTP test requires the production build. The browser script uses a separate QA build and an in-memory PGlite database. See the current setup guide.

```sh
npx tsc --noEmit --pretty false
npx --yes eslint@9 --config eslint.garden.mjs app/api/garden/route.js "app/workspace/garden/*.jsx" app/workspace/page.jsx app/api/dashboard/route.jsx "lib/garden/*.mjs" config/garden-schema.js "scripts/garden*.mjs"
node --test scripts/garden.test.mjs
npm run build
node --test --test-concurrency=2 "scripts/*.test.mjs"
node scripts/garden-qa-build.mjs
node scripts/garden-browser.mjs
npm start
```

### Learning flow

1. Open Workspace → Knowledge Garden. Set the timezone and daily minutes in Study preferences. UTC is the initial zone.
2. Add a subject. Save a note and reopen it from Recent notes. Alternatively use Study this lesson in Knowledge Garden from an enrolled Python lesson. Only a definition and its version reference are saved. The private JSON remains authoritative.
3. Name and confirm a concept. Link an exact passage from the open note. After editing a note link the new version again. Archiving a subject hides it from new note selection. Archiving a note removes it from new practice. Existing attempts and pinned evidence survive. Deleting the owning account cascades through its Garden records.
4. Choose the concept in Practice. Give an answer and confidence before submitting. Reload to resume. Use the mistake notebook to filter, inspect original evidence or start a new attempt. The offline question generator uses missing-word recall. It needs at least two distinct words.
5. Open Planner on the next due date. A regular batch takes at most ten items, budgeted at two minutes each. Restart with one question or spread the remainder into future batches. Deferrals apply only to the current event. A new assessment supersedes the deferral.
6. The Garden list and optional CSS perspective view use the same concept data. Recent accuracy uses at most five answers per concept. Dashboard accuracy counts all submissions including practice retries over the selected local calendar days. A review counts one answered scheduled question. Weeks start Monday. A confident mistake means a wrong answer at confidence four or five.
7. With optional Gemini enabled, choose Suggest concept on a saved note, edit the name and confirm the excerpt. Open a confirmed concept to generate a question or reopen its tutor. Use Explain my mistake after submission. Tutor turns are ungraded and scoped to a concept and source version. Reports are retained in garden_reports for manual review.

### Optional services

- Configure GEMINI_API_KEY and optionally GARDEN_MODEL (default gemini-3.1-flash-lite). Each visit requires a fresh opt-in. Suggestions send the first 6,000 saved characters. Questions and tutoring use the linked excerpt, plus the selected mistake and up to four previous tutor turns when applicable. No fallback provider gets these requests. The UI displays the latest eight tutor turns. Attempts, including failures, count against 20 requests per rolling 24 hours. Each application request uses a 20-second abort signal. Retries require a learner action. See GARDEN-EVAL.md for the separate live evaluation.
- Configure AI_BRAIN_BASE_URL and AI_BRAIN_SERVICE_KEY together to mirror new grades through the existing account resolver. The mirror is best effort. No source text or tutor messages are included. Scoring and scheduling stay in the local transaction even when the service is offline.
- In-app reminders appear on opening or refreshing Garden or the dashboard after study time with due work. Dismissal lasts until the local date changes. For separately opted-in email, schedule the command below every 15 minutes in a trusted worker with DATABASE_URL, RESEND_API_KEY, AUTH_FROM and AUTH_TEST_EMAIL. The test sender is restricted to the owner. No worker was activated. Delivery uses one ledger entry and provider idempotency key per learner and local day. A failed send rolls back and the next run can retry.

```sh
node scripts/garden-reminders.mjs --send
```

## Verification record

- Production build in the protected cloud preview passed. Node reported 49 passed, 0 failed, 0 skipped with test concurrency two. This includes the production HTTP boundary and 16 Garden tests.
- TypeScript no-emit and targeted ESLint 9 passed. Additional lint targets included the revision page, Python lesson route, HTTP test and Drizzle configuration. The lint configuration is intentionally narrow because the application did not include a lint setup. Git diff whitespace check passed.
- Replayed migration 0008 on the configured database and verified all table names. Separately ran the migration against PGlite and compared the column names of all 14 tables to the Drizzle model. The comparison passed.
- Preview E82cEnwquRrqoTYYYm5bSchL2DHN passed browser checks for note creation, reload, mocked AI failure and recovery, confirmation, resume, confidence, mistaken answer and retry, due review and new date, mobile preference change, keyboard garden switch and direct foreign ID rejection. The mock returns an intentional 502 on the first attempt. No live model or email is exercised.
- In the cloud, Chromium runs against the production build on the temporary build machine. The deployment itself requires Vercel Authentication in addition to the app session. Test users are created by the QA script only. The temporary cloud build override is excluded from the handoff.
- Final private build Hk9wZ5SSU9cgpDEDLPd9hLxQph4v reached Ready. Chrome repeated the journeys and confirmed the dashboard counted two correct answers in three attempts, one review and one confident mistake. Anonymous access redirected to Vercel SSO. The temporary build override was removed.
