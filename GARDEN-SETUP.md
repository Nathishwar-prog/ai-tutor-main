# Setup and demo

Use Node 24 and npm from the repository root. The local demo and normal application are separate. No demo command needs a Neon URL, provider key or working mail service.

## Local demo in PowerShell

Install dependencies with `npm ci` in a fresh checkout. Use an unused demo-only password of 12–128 characters. These commands require PowerShell 7.

```powershell
node scripts/garden-qa-build.mjs
$env:KG_DEMO_PASSWORD = Read-Host "Demo-only password" -MaskInput
node scripts/garden-demo.mjs seed
Remove-Item Env:KG_DEMO_PASSWORD
node scripts/garden-demo.mjs start
```

Open the printed loopback sign-in URL. Sign in with the password you chose and any demo account. Use separate browser profiles to keep multiple identities signed in. The normal email/password authentication handler validates the password and creates a session. Stop with Ctrl+C. The local server gets a fresh signing secret on each start. Sign in again after a restart.

| Account | Starting point |
|---|---|
| learner@knowgrow.example.invalid | JavaScript and Python, five notes and concepts, manually checked quizzes, a partly completed session, reviews, a confident mistake and a labeled tutor example under List aliasing |
| starter@knowgrow.example.invalid | No Garden material. Use this account for onboarding and isolation checks |
| consistent@knowgrow.example.invalid | Several days of completed activities and scheduled review evidence |
| returning@knowgrow.example.invalid | Two unfinished daily plans and an overdue mistake. Open Today and choose Restart with 5 minutes |
| exam@knowgrow.example.invalid | Five topics and a target twelve days away. Edit the target in Goals |
| limited@knowgrow.example.invalid | Two minutes a day, an exam tomorrow, sample foundations and a pending suggestion, project work, a PDF and a hidden topic. Compare the estimates after changing the deadline |

Dates are relative to the seed day in UTC. The first account has seven submitted answers, including two reviews. The 7-day screen can show fewer answers than the 28-day screen. The app calculates every count from the stored dates. The checked questions belong to seeded sessions. Fresh practice rotates available worked examples and passage questions. The persistent demo disables AI. Browser tests inject a synthetic provider. A previous two-account seed is detected as partial. Use the scoped reset only if you want to discard those local fixtures and recreate all six.

The build helper copies allowlisted project paths to `.next-dev/garden-qa`, links the installed modules and substitutes the local data adapters inside that ignored copy. It does not copy the root .env. Rebuild this copy after code changes. The database is the repository's PGlite PostgreSQL test engine in `.next-dev/garden-demo-data`. It uses the real SQL migrations, plus local compatibility columns for historical differences. The optional mail worker is never run. Login and study workflows are in scope, external integrations are disabled. Do not deploy this copy or expose the server publicly.

### Safe reset

Stop the local demo first. Repeating seed preserves all six existing accounts and does not rotate their password. To recreate fixtures or change the password, use the command below and repeat the seed steps.

```powershell
node scripts/garden-demo.mjs reset
```

Reset targets only the local demo database. It checks the six reserved addresses against a fixture-only identity table, users and auth_accounts before removing their data. Unrelated users remain. It will fail safely if another module has created dependent records with restrictive foreign keys. No fallback database is used. Never run reset to repair a production deployment.

## Existing application

Follow [README](README.md) for the existing user, course and auth schema. Use a dedicated development database. The Garden migration is additive and can be replayed. It requires the base users table. The Python bridge needs the file-course schema in drizzle/0007_file_courses.sql. On an existing installation with migrations through 0007, run the following.

```powershell
node scripts/garden-migrate.mjs
npm run dev
```

The runner applies drizzle/0008_garden.sql, drizzle/0009_study.sql and drizzle/0010_tools.sql in order. The third adds relationships, private PDF records, project work and recommendation choices. All three are required for all Garden pages, including the dashboard summary. The second adds preference fields, daily snapshots, tasks, recall attempts and revisioned goals. A new database built solely from the legacy SQL files needs the missing user_activity table before 0003, the users.isOnboarded flag and enrollCourse.enrolledAt and lastActivityAt columns. See config/schema.js and the compatibility setup in scripts/garden-fixtures.mjs. Do not point demo scripts at hosted data.

| Variable | Use |
|---|---|
| DATABASE_URL | Server-side PostgreSQL URL for the normal app |
| AUTH_SECRET, AUTH_ORIGIN | At least 32 bytes of random signing material and the exact app origin |
| ADMIN_EMAILS | Existing admin allowlist, unnecessary for learner demos |
| AUTH_FROM, RESEND_API_KEY, AUTH_TEST_EMAIL | Existing mail setup. The test sender is restricted to its owner. AUTH_LOCAL_MAIL enables development-only auth mail capture |
| GEMINI_API_KEY, GARDEN_MODEL | Gemini access and optional model override. Garden defaults to gemini-3.1-flash-lite. With no key, existing transcripts and manual practice remain available |
| AI_BRAIN_BASE_URL, AI_BRAIN_SERVICE_KEY | Optional grade mirror through the existing AI Brain integration |
| KG_DEMO_PASSWORD | Local demo seed only. Never use a real password |

Keep credentials server-side. Do not put a database URL or secret into a NEXT_PUBLIC variable. The separate email worker needs a trusted scheduler, explicit learner opt-in and configured Resend delivery. No scheduling is included in this demo.

## Checks

Install Chrome for the Playwright Core test. Use the temporary local build for the synthetic journeys. The full suite includes an HTTP test against the normal production build. Use a development environment with test settings.

```powershell
node scripts/garden-qa-build.mjs
node scripts/garden-browser.mjs
node --test scripts/garden-demo.test.mjs scripts/garden.test.mjs
npx tsc --noEmit --pretty false
npx --yes eslint@9 --config eslint.garden.mjs app/api/garden/route.js "app/workspace/garden/**/*.jsx" app/workspace/page.jsx app/workspace/_components/WorkspaceNavbar.jsx app/api/dashboard/route.jsx app/workspace/revision/page.jsx "lib/garden/*.mjs" config/garden-schema.js "scripts/garden*.mjs"
npm run build
node --test --test-concurrency=2 "scripts/*.test.mjs"
npm start
```

The browser check creates an in-memory database, signs in through the auth API and closes the server and Chrome. Screenshots go into .next-dev. For an optional billable provider call, set the server key and run `node scripts/garden-smoke.mjs --live`. This uses a synthetic Python sentence only. See [evaluation cases](GARDEN-EVAL.md).
