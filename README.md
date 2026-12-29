# KnowGrow

## Knowledge Garden

Open **Workspace → Knowledge Garden**. The local demo uses separate synthetic learners and does not need hosted credentials.

- [Foundations, PDF import, projects, learning search, choices and exports](GARDEN-EXTENSIONS.md)
- [Today, recovery, recall, goals and weekly reports](GARDEN-STUDY.md)
- [Feature audit](GARDEN-AUDIT.md)
- [Learner guide](GARDEN-GUIDE.md)
- [Local demo, setup and reset](GARDEN-SETUP.md)
- [Technical flow](GARDEN-FLOW.md)
- [Verification report](GARDEN-VERIFICATION.md)
- [Launch priorities](GARDEN-PRIORITIES.md)
- [Optional AI evaluation](GARDEN-EVAL.md)

## KnowGrow authentication

The app uses email and password, verified through Resend, with optional TOTP two-step verification. It uses Next.js Node middleware, PostgreSQL and signed JWTs. No external identity account is needed.

## Setup

Use Node 24 and npm. Add these server-only variables to the untracked .env or your deployment secret store.

| Name | Value |
| --- | --- |
| DATABASE_URL | Neon database containing the application tables, including users |
| AUTH_SECRET | Unique high-entropy secret shared by all instances, at least 32 bytes |
| AUTH_ORIGIN | Canonical public origin including scheme and port, recommended behind proxies |
| ADMIN_EMAILS | Comma-separated verified login addresses permitted to manage users and plans |
| RESEND_API_KEY | Resend sending key |
| AUTH_FROM | Sender on a domain verified in Resend, e.g. KnowGrow <accounts@example.org> |
| AUTH_TEST_EMAIL | For the onboarding@resend.dev sender only, the Resend account owner |
| AUTH_LOCAL_MAIL | Optional development-only local inbox. Set to true only for local development |

Generate a new secret once with this command. Keep a secure backup. Rotating it invalidates signed sessions, verification codes, and encrypted authenticator keys. Migrate enrolled authenticator secrets before rotation.

    node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"

After provisioning the existing app schema, run these commands.

    npm ci
    npm run auth:migrate
    node scripts/migrate-learning.mjs
    npm run dev

The additive migration is idempotent. It creates auth_accounts, auth_sessions, auth_challenges and auth_attempts. It does not backfill, overwrite or delete existing application users. Never put server credentials in NEXT_PUBLIC variables.

## Account life cycle

- New users open /sign-up, verify an eight-digit code, and choose a name and password of 12–128 characters.
- Returning users who never set a local password choose **Forgot password or moving an existing account?** on /sign-in. Use the same email that owns the existing courses. No old passwords or sessions are imported. Verification attaches new credentials to the same database user ID. An existing account cannot be replaced by signing up again.
- Codes expire after ten minutes. New codes replace older codes for that purpose. Delivery is throttled. The test sender can reach only its account owner. When explicitly enabled in development, undeliverable test recipients without a configured sender use files in the ignored .auth-mail directory. Protect and clean up this directory. Production never writes codes to disk.
- For public delivery, verify a domain in Resend, configure AUTH_FROM with that domain and redeploy. Test registration and recovery with a mailbox you control. Use HTTPS in production.
- Users manage names, locally resized photos, and verified login email at /workspace/profile. The original users.email remains reserved as a stable internal ownership key for courses, quizzes and AI learning history. Changing the login email does not transfer course ownership. Admin access follows the verified login email.
- /workspace/profile/security supports password changes, authenticator setup, single-use recovery codes, active sessions, sign-out and permanent deletion. Save the recovery codes securely. Email password reset does not bypass a configured authenticator. Account deletion removes owned records and preserves courses that other users are enrolled in under an anonymous author.
- Session duration is 24 hours, or 30 days when selected. The browser holds an HTTP-only SameSite cookie. PostgreSQL stores a token hash and expiry for revocation. Security changes terminate previous sessions. Hashes and authenticator secrets are not returned by the user API.
- Admins visit /admin/dashboard/users and edit a user's learning plan. Free allows three generated courses. Starter removes that limit. No checkout or automatic subscription charges are enabled.
- If using the optional AI service, its resolve-user endpoint must accept accountId (local user ID as a string) and email (the original ownership key). Reconcile previous remote IDs by email on that service.

## Verification

    npm run test:auth
    node --test scripts/learning.test.mjs
    npm run build
    node --test scripts/auth-http.test.mjs

The first command runs against disposable PostgreSQL in PGlite. The last command runs the production build on a temporary loopback port and tests redirects, public pages, unauthenticated APIs, request origins and cookie flags.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## Learning activity

Continue Learning opens /course/[courseId]/roadmap. The reader accepts zero-based chapter and topic query parameters. An enrollment is required to record progress.

The live inbox combines the signed-in learner’s activity and awards. Read state persists in learning_reads. The stream uses server-sent events and checks for changes from other instances every 15 seconds. Disable proxy buffering for /api/notifications/stream. A disconnected client polls until reconnection. Hidden tabs refresh on return.

A day counts when a learner enrolls, creates a course or quiz, completes a chapter, finishes a quiz with all questions answered, or finishes a focus session. Consecutive days are computed in the current browser time zone. Yesterday’s streak remains active until the end of today. The longest run is retained after a missed day. On feed refresh, the server checks eligibility for first enrollment, first course completion, five distinct completed quizzes, and seven- and thirty-day streaks. Dashboard visits alone do not count.

## HTML Studio

Open /course/html-studio/roadmap after signing in. The first lesson includes local setup instructions. Each of the 14 chapters has a guided example and one checked task. Check & save stores the latest supported attempt. A later edit does not undo a passing result. Unsupported markup is rejected before storage. The preview builds an allowlisted React tree, never runs submitted code, and substitutes a sample graphic for remote images. Links and form submissions are disabled. Checks assess structure, not writing quality.

On a new database, apply the authentication and learning migrations first. Set ADMIN_EMAILS to an existing course owner and run `npm run course:html`. The command applies drizzle/0004_html_labs.sql, updates the course under the stable html-studio ID, then verifies the saved content. Chapter positions are persisted identifiers. Keep their ordering stable when updating lessons.

Use npm run dev or npm run build to stage same-origin Monaco assets. Run `node --test scripts/html.test.mjs` for offline tests. After a production build, run scripts/html-browser.mjs with HTML_SMOKE=1 and Chrome installed for the integration test. Use a development database. This creates a temporary learner, enrolls it in HTML Studio, then removes the test records on exit.

## Workspace AI tools

The tutor, quiz studio and project planner use GEMINI_API_KEY on the server. STUDIO_MODEL optionally overrides gemini-3.1-flash-lite. Prompts send the topic or project brief, or the current message and up to ten prior turns, to Gemini.

Run npm run quiz:migrate on a legacy database before using the new quiz routes. The transaction converts existing reviewed prompts, checks every quiz and applies drizzle/0005_quiz.sql. Unknown free-response questions stop the migration for manual review. Version 2 stores JSONB with ordered options and correctAnswers as uppercase option letters. Multiple selection uses exact-set scoring. The copyable answer key makes this a practice tool. Run node --test scripts/studio.test.mjs for offline schema and scoring checks.
