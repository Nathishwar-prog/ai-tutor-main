# Technical feature flow

## Routing and data

The existing workspace provider and navbar remain in place. The main dashboard links to Garden summaries instead of rendering study forms. /workspace/quizzes and /workspace/revision retain independent course and legacy AI Brain features. The new study URLs live under /workspace/garden. Legacy note and lesson query strings and the old section anchors are handled by Study.jsx.

| Path under /workspace/garden | Main component | API actions and records |
|---|---|---|
| / | Overview, Progress.Plants | home reads current concepts, state, active links and due items |
| /knowledge, /knowledge/new, /knowledge/[id] | Library | subject, save, read, archive, library, lesson. garden_subjects, garden_sources and garden_versions |
| /concepts, /concepts/[id] | Concepts | concept, confirm, link, detail, history. garden_concepts and garden_links |
| /quizzes, /quizzes/[id], /quizzes/[id]/results | Practice and shared result cards | start, resume, answer. garden_sessions, garden_questions and garden_answers |
| /mistakes | Notebook | history joins graded answers to pinned snapshots, filtered by subject and concept |
| /revision | Planner | review, recover, dismiss. garden_events, garden_deferrals and garden_reminders |
| /tutor | Tutor | thread and tutor use garden_jobs keyed by owner, concept, source and version |
| /progress | Analytics and Progress | home groups dated answers by local calendar day |
| /settings | Preferences | preferences updates garden_preferences |

The catch-all page validates the segment shape and keys the client view by path and query. Navigation.jsx provides the grouped desktop navigation, mobile select and breadcrumb. Study.jsx loads shared data and the specific note, concept, attempt, notebook or tutor context. It controls submitting, cancellation and retry. Successful mutations refresh home data. A failed summary refresh retries the read separately. Suggestions and transcripts stay out of shared dashboard payloads.

## Trust and storage

The proxy protects the workspace and checks origins on unsafe API requests. app/api/garden/route.js uses the signed account session, accepts JSON, limits the request and returns private, non-cacheable responses. lib/garden/service.mjs validates strict Zod inputs. Query helpers bind the session owner as the first SQL parameter. Composite database keys enforce ownership on linked records. Unknown foreign IDs return no private record. No learner-supplied user ID is used. React renders notes, transcripts and generated explanations as text.

A note edit checks the current version and appends a new version. Study links pin exact passages. The read response includes concepts linked to the requested version only. Archiving or superseding a source excludes it from fresh practice. Submitted attempts keep their historical snapshot. Python lesson imports require enrollment and save a short definition and content version. The private course JSON remains authoritative.

## Assessment and scheduling

1. lib/garden/practice.mjs verifies confirmation, active source and current version. Each selected concept contributes one question. Ordinary recall uses a missing word. A generated question additionally requires a ready job for the same learner and passage. Each session stores an immutable snapshot.
2. The response exposes the current prompt and options. Graded results include the key, chosen answer, explanation, confidence and version. The server requires the next unanswered question in that session and a confidence integer from one to five.
3. A per-owner preference lock and session lock serialize writes. The answer, review event and completion flag share a transaction. A matching replay returns the stored attempt. A conflicting replay returns 409. One unique event corresponds to each graded answer. A failed event rolls the grade back.
4. lib/garden/schedule.mjs writes versioned input, recent evidence, reason, priority and due day. The highest event sequence for the concept supplies its current state. The first success schedules tomorrow. Mistakes reset stage zero. Low-confidence successes keep the stage with an early check. Only a successful due review with a fresh prompt, no retry within 15 minutes and confidence at least three advances one stage. Intervals are 1, 2, 4, 7 and 14 local calendar days. The planner orders by priority, due date and stable concept ID. Deferrals attach to the current sequence and preserve all earlier evidence.
5. lib/garden/progress.mjs computes accuracy, confidence mismatch and scheduled answers. A correct latest answer after two stage advances yields Growing. Due status is independent. The dashboard endpoint uses the same aggregate path. Optional AI Brain mirrors committed grades after the transaction and cannot decide scores or dates.

## AI and reminders

lib/garden/ai.mjs loads only authorized current context. The generation request must opt in. The application reserves a job, releases the database lock for inference, rechecks the source and concept, validates structure and quote membership, and records ready or failed status. Duplicate prompts are rejected per concept. garden_reports references graded questions only. The tutor uses up to four earlier turns and an optional verified incorrect answer. Saved text has no direct write path to assessment events. Gemini can propose an answer key, so factual review is still necessary even with deterministic grading.

In-app delivery checks opt-in, the learner clock and due work. The unique reminder key combines owner, day and channel. The external worker additionally checks verified email and test-sender restrictions. A failed send rolls back the ledger entry. A deterministic provider key protects retries. No notification worker runs during tests.

## Test isolation

scripts/garden-fixtures.mjs bootstraps an independent PGlite instance and real auth/Garden SQL. The demo-only identity table binds synthetic addresses to inserted owner IDs. Manual question fixtures enter through the service's server-only test options, never request fields. Scores and event history are produced by ordinary service calls under a controlled clock. scripts/garden-qa-build.mjs builds an ignored copy with local database bindings. scripts/garden-local.mjs serves it on a random loopback port. In browser tests a deterministic AI function replaces the provider. In the interactive demo no provider is active. The regular app has neither a demo login bypass nor a fixture endpoint.

## Guided study changes

The existing catch-all page permits Today and Goals. Study handles requests, retry and feedback through the same authenticated Garden POST route. The service validates strict schemas and holds the owner's preference row lock within each transaction. Migration 0009 extends the Drizzle mirror in config/garden-schema.js.

- daily.mjs reads latest events, revision deferrals, linked sources, enrolled course progress and targets. Today stores policy version 2, original and current task IDs in garden_days. An open garden_tasks row is unique per owner/activity. Beginning a quiz links a single session, and grading saves its task evidence in the same transaction. Lesson completion is reconciled on opening Today. Reflections count only as reading.
- targets.mjs validates owned topics and appends revisions with the original event baseline. Dates share one capacity map. Estimates can change when a new due date is earned. They are recalculated on read.
- recall.mjs saves source snapshots, hints, text, reports and optional feedback in garden_recall. Model inference runs outside the transaction after quota reservation. Feedback is separate from the answer and event tables.
- practice.mjs selects unique prompts, tracks prior exposures in snapshots and serves current questions without answer keys. Three supported programming rules have worked variants. Other sources use validated generated questions when available and passage recognition. schedule.mjs records repeat, quick retry and due flags at submission. progress.mjs groups owner answers by local week, including denominators and confidence errors. See [Guided study](GARDEN-STUDY.md) for definitions.

## Learning tools

The existing owner lock and strict Garden request schemas cover the new operations. The 0010 migration adds four tables and replays safely after 0009. edges.mjs checks both endpoints and walks confirmed prerequisite edges before inserting or editing. Related edges are symmetric in the UI. The daily planner prioritizes a confirmed foundation only on a direct missed check, then considers the learner's active garden_choices. Choices expire by local date. Existing scheduled evidence remains independent.

documents.mjs extracts text with unpdf outside the write transaction. The server checks filename, size, PDF signature, encryption marker, trailer and page limit. Storage is private per owner and digest. The page-to-note mapping survives deletion of bytes and preview text. A new practice snapshot consults that mapping even after a title edit. projects.mjs stores work per owner, concept and challenge step. Submission IDs handle retries. The challenge review service never calls the grading engine or evaluates code. AI uses the existing quota and explicit consent.

search.mjs uses SQL substring matches over owner-filtered rows and the enrolled Python outline, with ordinary React text highlighting. export.mjs streams explicit field projections through the authenticated GET handler in app/api/garden/route.js. Export is independent of the serialized mutation lock. See [Learning tools](GARDEN-EXTENSIONS.md) for schema and limitations.