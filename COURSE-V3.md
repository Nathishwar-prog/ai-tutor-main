# Importing a version 3 course

Open **Admin → Courses → Import course JSON**. Download the [example](public/course-v3-example.json), edit a copy, then upload it or paste its contents. **Validate and save** creates a course visible in the catalog. Each file contains one course and may be up to 4,000,000 bytes. The importer rejects duplicate IDs and slugs. Imported content is read-only in the legacy editor.

## Authoring

- Set schemaVersion to the number 3. Choose a stable course.id and course.slug using letters, digits, underscores and hyphens. Keep IDs unique across levels, chapters, lessons, examples, visualizations, projects and tasks. Question IDs are local to each quiz. Node IDs are local to each diagram.
- Give every level, chapter and lesson a positive order unique among its siblings. Use nextLesson.id for a later lesson and omit nextLesson on the final lesson. A dependsOn array lists earlier page IDs required for completion.
- Use explanation sections and examples to teach one concept before asking for a practical task. Code and prose are plain strings. Diagrams use nodes, edges and ordered animationSteps. A highlight identifies one node.
- Use lesson.quiz, chapter.assessment, level.assessment and course.finalAssessment. Questions use single, multiple, debug or output and two to six options. correctAnswers contains uppercase option letters. Include code for debug and output. Use labels like Line 1 for debug options.
- Give projects an id and title. Include requirements, milestones and acceptance criteria. Use practicalTasks for graded HTML work. Project instructions alone are completed by learner confirmation.
- For automated checks, use editor.language html and validation.type html_structure. Each rule uses a space-separated tag path. count is a minimum. content accepts true for nonempty text or a literal string for an exact match. Attribute values accept true for presence, + for nonempty or an exact string. The preview supports the safe HTML subset defined in lib/html/check.mjs. Scripts do not execute. Other languages use Monaco editing and learner self-checks.
- Tracking saves submitted task code and attempt counts by default, best quiz percentages and completed pages. Unsubmitted edits are temporary. Turning off enableProgressTracking keeps progress in the current reader session.

## Deployment and verification

Run `node scripts/migrate-course-v3.mjs` once per database. The migration adds course_documents and course_progress_v3. The catalog outline and full document are inserted together. The source document includes answers and solutions and is available to enrolled learners, so quizzes are for practice.

Run `node --test scripts/course-v3.test.mjs` for offline checks. After a production build, `node scripts/course-v3-browser.mjs --temporary-fixture` tests Chrome against the configured development database. The script creates a temporary user and course and removes them when it finishes.
