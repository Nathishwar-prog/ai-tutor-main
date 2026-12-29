# Garden audit before changes

All routes below are relative to /workspace. The baseline is the shared working tree including the uncommitted MVP. Evidence initially refers to the recorded tests in MVP.md and the current handlers. See GARDEN-VERIFICATION.md for the new run.

| Feature | Existing route | Implementation status | Missing behavior | UI issues | Test evidence |
|---|---|---|---|---|---|
| Library | garden?note= | Partially implemented | No source backlinks or stable edit route | Editor loses context on save | garden.test.mjs note test |
| Concepts | garden#concepts | Partially implemented | No concept history page | Draft and archive actions mixed together | link and snapshot tests |
| Quizzes | garden#practice | Partially implemented | Cannot refresh a specific session | Setup competes with questions | concurrent answer and resume tests |
| Results | garden#practice | Partially implemented | No result URL | Same panel as practice | server grading tests |
| Mistakes | garden#mistakes | Partially implemented | Manual load required | Tutor action hidden without consent | filtered history test |
| Engine | garden | Working and verified | No algorithm gap in tested transitions | Hard to locate reasons | transition matrix, rollback, cap tests |
| Revision | revision and garden#planner | Partially implemented | Link targets anchored panel | Existing revision page focuses on optional service | controlled clock queue test |
| Generation | garden | Blocked by configuration | Live default returned 404 | Consent distant from action | synthetic smoke and mock validation |
| Tutor and viva | garden | Partially implemented | No resumable conversation URL | Context hidden behind checkbox | scoped transcript test |
| Progress and Garden | workspace and garden | Partially implemented | No separate analytics view | Daily breakdown duplicated on dashboard | metrics and growth tests |
| Reminders | garden#preferences | Partially implemented | No scheduled worker enabled | Settings at end of long page | delivery retry and opt-out tests |
| Demo | none | Missing | No repeatable dataset | No new-user comparison | previous browser fixtures were temporary |

## Guided study baseline

The dedicated MVP routes above were inspected again before the guided study changes. See [current verification](GARDEN-VERIFICATION.md) for the new evidence.

| Feature | Existing route | Implementation status before guided study | Missing behavior | UI issues | Test evidence |
|---|---|---|---|---|---|
| Daily plan | garden/revision | Partially implemented | No task ledger or mixed daily workload | Only a review queue | Existing queue priority test |
| Recovery | garden/revision and settings | Partially implemented | No rest calendar, plan pause or five-minute budget | One-question restart only | Existing reminder and deferral tests |
| Written recall | garden/tutor | Missing | No saved written exercises or hint history | Viva required a provider | Existing tutor test covers dialogue only |
| Mixed practice | garden/quizzes | Partially implemented | No repeat guard or weak and due filters | No per-concept summary | Quiz and confidence tests |
| Deadline goals | None | Missing | No target scope, milestones or capacity estimates | No entry point | No baseline tests |
| Weekly report | garden/progress | Partially implemented | No local week comparison, task counts or distinct proof | Rolling totals only | Existing progress filter tests |
