# Verification report

The original MVP baseline below covers the local working tree. No changes were deployed or pushed. No production database was migrated, seeded or reset. No mail was sent. Browser runs used an isolated production build with real routing, authentication, Garden requests, grading and persistence, disposable PGlite data and a mocked model. The unchanged production adapters were separately compiled by the root build. A live suggestion used only synthetic content.

| Feature | Scenario tested | Automated/manual | Result | Evidence or blocker |
|---|---|---|---|---|
| A · Library | Sign in as empty learner, create subject and note, change title and text, refresh, search, archive, restore | Chrome + integration | Passed | scripts/garden-browser.mjs checks the refreshed body and disappearance from recent notes. scripts/garden.test.mjs checks versions, limits and ownership |
| B · Concepts | Recover a failed suggestion, confirm and link, open detail, read source backlink | Chrome + mocked model | Passed | Returned concept ID matched the current source version. Manual links and retry are covered by garden.test.mjs |
| C · Practice | Start generated and ordinary sessions, submit confidence, reload between questions, resume an older session, finish, refresh results | Chrome + integration | Passed | Browser asserted 2/2 on the seeded quiz and 0/1 on the deliberate mistake. Confidence boundaries, key protection and immutable evidence passed |
| D · Mistakes | Incorrect answer at confidence 5, source-supported feedback, notebook, retry | Chrome + integration | Passed | Original session remained in history after retry. Filter and snapshot checks in garden.test.mjs |
| E · Engine and revision | Check due batch, start short review, submit and reopen concept | Chrome + controlled clock | Passed | Next date moved forward, review count rose once and reason and date matched the latest database event. Matrix, stage cap, rollback and stable ordering tests passed |
| F · Tutor | Open from a mistake, explain, continue viva, refresh. Open seeded transcript via concept | Chrome + mocked model | Passed | Captured request contained the named concept and chosen wrong answer. Transcript survived reload. Score count unchanged. Example conversation visibly labeled |
| G · Progress and Garden | Compare concept states, totals, date filter, dashboard and visual toggle | Chrome + integration | Passed | Compared each concept label to home data, review event to database and dashboard stats to home. Keyboard activation and 7/28-day windows tested |
| H · Isolation and reliability | Two authenticated accounts, cross-owner read, archive and resume, duplicate answer, simulated AI failure and retry | Chrome + integration | Passed | Foreign requests returned 404. Same answer counted once. Failed provider request left note intact. Production HTTP suite rejects anonymous access |
| I · Reminders | Select Asia/Kolkata, save, refresh and opt out. Test timed delivery, retry, dismissal and recovery | Chrome + controlled clock | Passed | Preferences persisted. Local delivery tests used mock sends. No live recipient |
| Demo | Replay seed and reset against isolated PostgreSQL, verify identities, timeline and unrelated account | Integration | Passed | scripts/garden-demo.test.mjs used a fixed date, checked password verification, two reviews and seven answers, reset twice and preserved an unrelated record |
| AI generation | Synthetic tuple sentence through configured Gemini SDK | Live smoke | Passed after model change | Original default returned HTTP 404. Flash alias did not return a usable response. gemini-3.1-flash-lite returned a named suggestion with an exact quote. The documented command passed separately |
| Layout | Desktop 1440×900 and mobile 390×900, screenshot inspection, width assertions, keyboard garden toggle | Chrome + manual visual review | Passed for sampled pages | Reviewed dashboard, empty library, mistakes, mobile results, revision, Garden, progress and settings. Fixed adjacent timestamps, crowded revision actions and timezone selection |
| Full pipeline | Production build, HTTP boundary, regression, targeted lint and TypeScript | Automated | Passed | 50 tests passed, zero failed or skipped. No repository-wide lint script exists. Targeted ESLint configuration used |
| External checks | Live tutor/quiz factual quality, hosted Neon concurrency, email delivery, AI Brain, screen-reader and device matrix | Not tested | Not tested | No hosted changes or notifications authorized. Live-model scope limited to synthetic suggestion. See launch priorities |

## Reproduction

Run from the repository root with Node 24, PowerShell 7 and installed dependencies. The verification session used temporary non-production settings for the root build and tests, including a loopback database URL on an unused port, temporary auth secret and dummy provider values. The live smoke ran separately with the configured Gemini key. Shell redirection to ignored logs is omitted below.

```powershell
node scripts/garden-qa-build.mjs
node scripts/garden-browser.mjs
node --test scripts/garden-demo.test.mjs
npx.cmd --offline --yes eslint@9 --config eslint.garden.mjs --rule 'no-undef:error' --global fetch --global crypto --global FormData --global AbortController --global URLSearchParams --global location --global document --global requestAnimationFrame "app/workspace/garden/**/*.jsx"
npx.cmd --offline --yes eslint@9 --config eslint.garden.mjs app/api/garden/route.js "app/workspace/garden/**/*.jsx" app/workspace/page.jsx app/workspace/_components/WorkspaceNavbar.jsx app/api/dashboard/route.jsx app/workspace/revision/page.jsx lib/garden/*.mjs config/garden-schema.js scripts/garden*.mjs
node_modules/.bin/tsc.cmd --noEmit --pretty false
npm.cmd run build
node --test --test-concurrency=2 "scripts/*.test.mjs"
git diff --check
node scripts/garden-smoke.mjs --live
```

The baseline browser output recorded A, B/D/F, C/H and E/G/I passing. During development the historical base migrations failed on a missing user_activity table. Local bootstrap now supplies it and older missing fields. The browser initially failed to select Asia/Kolkata in Chrome where only the older alias was listed. Saved identifiers and Kolkata now remain available. Two ambiguous test locators were narrowed. An extra undefined-reference lint pass caught a missing router prop after splitting components. The final reruns passed.

The QA build may emit a Windows warning about launching npm.cmd through the shell. Its arguments are fixed. Node also warned about parsing an existing Python course TypeScript module as ESM. Neither warning failed the build or suite.

Artifacts from the current run live in ignored .next-dev files including garden-browser.log, garden-production.log, garden-tests.log, dashboard.png, garden-desktop.png, plot-mobile.png, results-mobile.png and settings-mobile.png. Screenshots are synthetic. The interactive persistent demo uses the same fixture and serving functions as the in-memory tests. Its password prompt and restart cycle were not exercised with a real learner.

## Guided study verification

The latest run repeated the commands in Reproduction above, except for the separate live suggestion smoke. The undefined-reference pass additionally supplied --global window. Provider answers during these journeys came from the isolated test harness. All work used local synthetic identities. The temporary HTTP server and browser closed after testing.

| Feature | Scenario tested | Automated/manual | Result | Evidence or blocker |
|---|---|---|---|---|
| Today | Set three minutes, start one topic, answer and reload. Vary budgets, submit concurrent requests and preserve completed evidence | Chrome and integration | Passed | today-desktop.png and garden.test.mjs. The service also checked course duration, prerequisites and ownership with synthetic enrollment and progress rows |
| Recovery | Restore a missed plan, cap it at five minutes and finish a review | Chrome and controlled clock | Passed | restart-mobile.png. Repeat generation, rest, pause and next study day covered. A carry-over ordering defect was fixed |
| Teach-back | Reveal a hint, reload, compare, request optional feedback and inspect missing points | Chrome and mock model | Passed | teach-mobile.png. Integration tests rejected unsupported quotes, empty answers and foreign attempts, preserved scores and allowed reporting |
| Mixed practice | Choose two concepts, refresh during the quiz and inspect concept totals. Exhaust a small pool and rotate through twenty starts | Chrome and integration | Passed | Browser log, practice pool and checked-example tests. Repeated prompt spacing capped |
| Target dates | Create a target, see a goal in Today, change the deadline and compare task IDs | Chrome and controlled clock | Passed | goals-desktop.png and goals-mobile.png. Tested past dates, overlap, capacity, revisions and local boundaries |
| Weekly | Compare one completed activity with the recorded plan and test sparse weeks and retries across local Monday | Chrome and integration | Passed | weekly-mobile.png and weekly denominator test. AI unavailable during service test |
| Demo and pipeline | Six identities, repeat seed, scoped reset and unrelated user. Full suite, targeted ESLint, TypeScript, both builds, git diff --check | Automated | Passed | 60 tests passed, zero failed or skipped. See .next-dev/garden-tests.log, garden-browser.log, garden-production.log and qa-build.log |
| Staging and AI quality | Hosted migration, multi-instance locking, live teach-back reliability and email | Not tested | Not tested | No hosted changes or outbound messages authorized. Synthetic feedback is evidence of integration only |

Visual review sampled the rendered Today, recovery, Goals, teach-back and weekly pages at desktop or mobile sizes. The browser suite checks for horizontal overflow at the sampled widths. An actual enrolled course was not completed through Today in Chrome. Course evidence reconciliation and the separate 87-page course contract ran against isolated database fixtures.

## Learning tools verification

The initial baseline passed the two existing tests selected by the name pattern "concepts require|daily plan". The final suite ran 66 tests with zero failures or skips. Two additional integration tests added while that suite ran were executed separately with the pattern "retitled PDF|project activities" and both passed. The full temporary Chrome session passed the existing Garden workflows and all six new journeys. The local server closed afterward. AI was mocked throughout this phase. No live provider requests or mail delivery were tested.

| Feature | Scenario | Method | Result | Evidence |
|---|---|---|---|---|
| Relationships | Reject duplicate, reverse related, self, cycle and foreign edges. Confirm proposal, delete, open graph with keyboard, assess and replan | Service + Chrome | Passed | connections-mobile.png, connections test, browser log |
| PDF | Reject malformed, empty, textless, oversize, excessive pages, misleading name and encryption marker. Retry, skip unreadable page, clean abandoned uploads and protect owner download | Service + Chrome | Passed | pdf-mobile.png, private PDF and retitled PDF tests. The encryption test uses a synthetic marker. No password decryption attempted |
| Attribution | Confirm a concept on page 2, generate a question and open results. Rename a note and remove original | Chrome + service | Passed | Browser log and separate attribution test |
| Challenges | Persist draft across reload, treat markup as text, submit self-review, obtain advisory feedback, revise and inspect milestone count. Replay, deny foreign writes and retry failed feedback | Chrome + service | Passed | projects-mobile.png and project tests |
| Search | Filter mistakes, follow a result, retry practice. Verify pagination, updates, archives, owner and enrollment gating | Chrome + service | Passed | search-mobile.png, learning search and project activities tests |
| Controls | Exclude, replan and restore on same task and test expiry and unchanged history | Chrome + service | Passed | controls-desktop.png and personal choices test |
| Export | Download both files, parse JSON and check isolation, empty account, CSV escaping, Unicode and key exclusion | Chrome + service | Passed | portable records test and browser log |
| Demo | Replay synthetic seed and scoped reset, preserve unrelated user, verify extra fixture state | Service | Passed | garden-demo.test.mjs |

Commands used for this phase include the following. Run the build and tests with the isolated settings described above. Logs and screenshots are in .next-dev.

~~~powershell
node --test --test-name-pattern="concepts require|daily plan" scripts/garden.test.mjs
node --test scripts/garden-demo.test.mjs
node scripts/garden-qa-build.mjs
node scripts/garden-browser.mjs
node --test --test-concurrency=2 "scripts/*.test.mjs"
node --test --test-name-pattern="retitled PDF|project activities" scripts/garden.test.mjs
npx.cmd --offline --yes eslint@9 --config eslint.garden.mjs --rule 'no-undef:error' --global fetch --global crypto --global FormData --global AbortController --global URLSearchParams --global location --global document --global requestAnimationFrame --global window --global FileReader "app/workspace/garden/**/*.jsx"
npx.cmd --offline --yes eslint@9 --config eslint.garden.mjs app/api/garden/route.js "app/workspace/garden/**/*.jsx" app/workspace/page.jsx app/workspace/_components/WorkspaceNavbar.jsx app/api/dashboard/route.jsx app/workspace/revision/page.jsx lib/garden/*.mjs config/garden-schema.js scripts/garden*.mjs
node_modules/.bin/tsc.cmd --noEmit --pretty false
npm.cmd run build
git diff --check
~~~

An initial PDF cleanup API mismatch was corrected and retested. An exact-label selector failed on a populated textarea, so the browser test now targets the field directly. The parser warned about standard font data for synthetic Helvetica pages. The expected text and page references were checked. The first combined check command had an invalid build executable name. The build was rerun separately. Hosted database, resource stress, actual encrypted files, scanned image OCR, live AI quality and screen-reader verification are outside the measured results.
The final targeted lint passes, standalone TypeScript check, isolated QA build, root production build and git diff --check all succeeded. The root build generated 72 static pages. See phase-build.log, phase-production.log, phase-tests.log and phase-browser.log in .next-dev. Desktop controls and mobile connections, PDF preview, search and project work were visually inspected. No horizontal overflow was detected on the captured pages.