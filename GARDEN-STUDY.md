# Guided study

## Today · /workspace/garden/today

Open Preferences to choose daily minutes, study weekdays, focus subjects and a timezone. Today is generated when opened. Its two-minute reviews, three-minute new questions or reading tasks, and enrolled Python lesson durations are approximate. Older due topics take priority, followed by recurring errors. Focus subjects break ties. A learner without material can save a first idea. Open sources to review notes, then write a takeaway. A Python lesson longer than the budget appears separately. A planned lesson is completed through course progress. Start or resume a quiz and submit an answer to complete a practice task. Incorrect attempts count as activities and remain visibly incorrect. Reading has no score.

The owner lock serializes generation. A partial unique index allows one open task for each learner and activity. Daily snapshots persist rule version, budget, timezone, focus, study days and task references. Replanning reserves completed and started work before filling available time. Evidence comes from the quiz transaction, course progress or a saved written takeaway. There is no client completion flag. The daily plan and queue tests passed for small and large budgets, concurrent calls, isolation, preserved completions and a timezone boundary.

## Recovery

Choose study days and Pause in preferences. Reminders skip rest and pause days. Restart with 5 minutes caps today's new workload at five minutes or the smaller saved budget. Existing work and completed evidence stay intact. Restore the budget to expand the day. Carry-over retains task identity and takes precedence over new ideas without growing the batch. Reschedule moves an unfinished activity to the next study weekday. The activity calendar displays saved plans, completed counts and recorded rest days over four weeks. A controlled-clock test caught unstable carry-over ordering and passed after the fix, including pause, rest, repeat generation and historical counts.

## Written recall · /workspace/garden/quizzes

Choose a linked topic and short answer or teach-back. Reveal optional hints in order. Submit your explanation to compare it with the saved passage. Word overlap is a reading aid. It cannot detect a negation. Open the source and check missing points yourself. Optional AI feedback can be retried and reported. Feedback uses the owner's saved version and checked citations, can be uncertain or wrong, and never updates review dates or grades. Attempts and hints persist in garden_recall. The teach-back integration test covers empty, partial, matching and contradictory text, retries, invalid evidence and isolation.

## Mixed practice

Select up to ten linked concepts. Mixed uses all selected topics, weak filters to a mistake in the last five answers, and due respects deferrals. Each included concept gets one question and a result link. Ready questions from the current source version and deterministic passage gaps form the pool. Unseen prompts come first, then the oldest exposure. Recognition means restoring a missing word. Concept checks ask for an explanation or outcome. Explicit AI question selection overrides rotation. Failed generation leaves passage practice available. The server compares trimmed case-insensitive prompts at grading and records retries within 15 minutes. Neither repeated answers nor immediate retries increase spacing. Only scheduled checks can advance the interval. Three targeted quiz and queue tests passed.

## Goals · /workspace/garden/goals

Choose New goal, enter a title, local target date within two years, priority, weekdays and linked concepts. Save and open Today. Edit to narrow the scope or extend a date. Preferences can increase capacity. Milestones allocate one initial check per concept or its next known review across eligible days, starting with higher priority and earlier dates. Overlapping topics share a slot when their dates allow. Estimates exclude unknown future reviews and unrelated queue demands. They measure workload, never exam readiness. The current scope counts any answer since the original goal baseline. Changing the deadline preserves that baseline and appends a revision to garden_targets. Tests passed for concurrent-safe replay, overlapping deadlines, available time, local rest days, ownership and stale edits.

## Weekly report · /workspace/garden/progress

Earlier week and Later week cover the current Monday through today and twelve prior local weeks. The plan denominator is the union of original and current daily task IDs within the period, counting carried tasks once. Completion uses finished timestamps within the local week. Accuracy counts every graded answer, including retries. Two errors identify a recurring mistake. Two correct scheduled answers at confidence three or higher with distinct prompts and no quick retries provide repeated evidence. Historical events without retry metadata are excluded from that evidence. No provider is needed. The weekly test passed with a failing model stub, local boundary, duplicate submissions and two owners.
