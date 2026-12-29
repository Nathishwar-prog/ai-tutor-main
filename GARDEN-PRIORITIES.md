# MVP priorities

## Launch assessment

The isolated study loop passed. No unresolved P0 grading or cross-account failure was observed. This work has not been deployed. A release still needs verification against a disposable hosted staging branch with the deployment's schema and environment. Public registration and outbound reminders require a verified sender. A release promising live AI should be gated on provider and answer-quality checks. An owner-only manual-learning pilot does not require public email, live AI or the optional AI Brain service.

## Five next actions in order

| Priority | Action | Why | Dependency and acceptance |
|---|---|---|---|
| P0 release gate | Validate migrations on a fresh staging database and an upgraded one | The historical SQL chain references user_activity before creating it and lacks onboarding and enrollment fields used by the current code. The demo supplies these locally. | Authorized disposable Neon branches and a reviewed additive migration. Run sign-in, dashboard, source edit and review on both without changing production. |
| P0 release gate | Repeat concurrent grading and tenant isolation against the real connection pool | The browser runs PGlite. Its serialized connections cannot prove every multi-instance lock interaction. | Two staging accounts, two clients and a migration-ready branch. Verify one answer and event, 409 for a conflicting replay and no foreign access. |
| P1 public access | Verify a sending domain and exercise the reminder worker with dedicated test recipients | Owner testing cannot serve public verification or password recovery. | Domain access, Resend configuration, worker schedule and explicit mail testing approval. Verify single delivery and opt-out before enabling. |
| P1 AI release | Evaluate live question keys, injection resistance and tutor relevance | One correct quote does not establish factual accuracy or stable service availability. | Approved provider budget and human review using GARDEN-EVAL.md. Define failure thresholds and keep manual fallback. |
| P2 usability | Paginate and search large concept collections, and test accessibility with assistive technology | Large collections still populate shared selectors. Chrome checks cover keyboard navigation and overflow but not a screen reader. | Larger synthetic datasets and representative device tests. Measure load time and verify announced errors and focus order. |

Later polish can include richer Garden illustrations and optional calendar views. Keep alternative text and the accessible list. No reward system, external integrations or visual effects are required for the core pilot.

## Guided study release checks

Include 0009 in the staging migration gate. Verify the new daily plan and assessment writes in concurrent sessions, including rescheduling. Test first-party course completion against an enrolled staging learner. Evaluate teach-back against reviewed examples before considering any graded use. Keep feedback optional and ungraded. Later improvements include expanding the checked question bank and more flexible workload estimates for multi-day lessons.

## Learning tools follow-up

Use a disposable staging branch to exercise 0010 and simultaneous connection edits under the hosted driver. Before public PDF upload, evaluate malformed and resource-intensive documents under deployment memory and time limits. The initial import runs synchronously and intentionally excludes OCR. Evaluate AI suggestions and rubric quality with reviewed examples. Benchmark search and export on large accounts. Exports use bounded pages and do not promise a single transaction snapshot while records change.