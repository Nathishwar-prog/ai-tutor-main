# Learning in Knowledge Garden

See [Learning tools](GARDEN-EXTENSIONS.md) for connections, imports, projects, personalized recommendations, search and downloads.

See [Guided study](GARDEN-STUDY.md) for daily plans, rest days, active recall, practice modes, targets and weekly progress.

Sign in and open **Dashboard → Knowledge Garden** or use **Resources → Knowledge Garden**. All study paths below begin with `/workspace/garden`. Use the left navigation on desktop and the Study selector on a phone. Each note, concept, quiz and summary has a private URL. A shared URL does not grant access.

## Collect

### Library · /knowledge and /knowledge/[id]

Save what you want to remember so that later feedback can refer to the words you studied.

1. Enter a subject, for example Python, and choose **Add subject**. Manage subjects renames or archives them. Archived subjects are unavailable for new notes.
2. Choose **New note**, select a subject and enter a title and body. Save to open the note. Search by title or text to return to it.
3. Save edits to create a new version. Old assessment evidence stays available. Reconnect the concepts that the new version still supports.
4. Archive notes from the list. Select Archived and search to restore them. Archived material is excluded from new questions. Archived notes and imported lessons are read-only.
5. From an enrolled Python lesson, choose **Study this lesson in Knowledge Garden**. This opens a saved definition with a version reference. The full lesson stays in the course.

A title can have up to 140 characters and a note up to 20,000. If another tab changed the version, reopen the current note before saving. Copy unsaved edits first.

### Concepts · /concepts and /concepts/[id]

Concepts separate the ideas in a note so each has its own history and review date.

1. Enter a name in Concepts. Tick **Confirm for practice** when ready. A draft is excluded from quizzes.
2. Choose **Open library**, open a note, select the concept and link an exact passage of up to 1,500 characters. Alternatively enter a new concept directly on the note to use its opening passage.
3. Follow a related concept to see evidence, rename or confirm it, inspect recent attempts or choose **Full history**. One concept can have several sources.
4. Choose **Practice concept** to begin. If disabled, confirm the concept and link a current, unarchived passage.

## Learn

### Optional Gemini assistance · note and concept details

Use suggestions to identify a possible concept or generate a more specific question. On a saved note, enable Gemini and choose **Suggest concept**. Check the quote, edit the name and choose **Confirm and link** or dismiss it. On a confirmed concept, enable Gemini and choose **Generate question** beside a passage. Start the generated question in Practice. Recent AI questions shows up to five question jobs.

Only enable sharing when appropriate. Suggestions use the first 6,000 saved characters. Question generation uses the selected passage. A tutor may also receive recent messages and the selected mistake. AI output needs human checking even if its quote matches. Use **Report question** after answering to flag it. A short passage, an unsupported quote, a changed source, unavailable credentials or the 20 request daily limit can stop generation. Retry when appropriate or use ordinary practice.

### Practice · /quizzes and /quizzes/[id]

1. Select one to ten confirmed, linked concepts. Choose **Start quiz**. Ordinary questions ask you to restore a missing word in a passage containing at least two distinct words.
2. Choose one answer and a confidence from 1 (guessing) to 5 (certain). Submit. Both are required. Read the explanation before choosing Next question.
3. **Save and exit** leaves the submitted answers intact. Return through Resume or reload the session URL. An unsubmitted choice is not saved.
4. After the last answer, the results URL opens. Past sessions are available in the same list. The main workspace Quizzes page still hosts the separate course quiz tools.

### Results and mistake notebook · /quizzes/[id]/results and /mistakes

Results show your total, each answer, confidence, correct choice and explanation. Expand **Review source** to inspect the supporting passage and read its full saved version. Use **Practice again** for another attempt or **Review with tutor** after a mistake. A retry never replaces the original answer.

The notebook opens with incorrect answers. Filter by subject or concept and apply **View mistakes**. Include correct answers to compare attempts. A wrong answer rated 4 or 5 highlights a possible misconception. If no attempts match, broaden your filters or start a quiz.

### Scheduling and daily plan · /revision

The planner helps decide what to review first. Expand a concept for its reason. Check the local date and timezone. **Start review** opens a batch estimated at two minutes per item, capped at ten. Return to an unfinished batch with **Resume review**. Restart with one question for a shorter recovery session. When the backlog exceeds the current batch, spread the rest over future days.

Errors return the concept to stage zero for tomorrow. A correct but uncertain answer (1 or 2) keeps the stage with an early check. Only successful due reviews with confidence 3–5 advance spacing through 1, 2, 4, 7 and 14 days. Extra practice cannot advance the stage. Overdue indicates timing, not forgetting. The dates are scheduling heuristics. Check the new date after answering.

### Tutor · /tutor

Choose a confirmed concept and **Open tutor** by a current passage, or start from a mistake. Check the displayed source before enabling Gemini. Choose **Explain this concept**, **Explain my mistake** or **Start viva**. Enter a follow-up and send it. Keep Continue viva checked to answer the next oral-style question in text. The conversation is ungraded. Return to practice for a scored attempt.

The most recent eight turns for that concept and version are displayed. Archived or earlier versions are read-only. Cancel or retry an interrupted request. Saved turns and scores remain available. The local demo shows a labeled synthetic conversation under List aliasing and disables real generation.

## Reflect

### Progress · /progress

Choose seven or 28 local calendar days and expand Daily accuracy. Each fraction is correct answers divided by submitted answers, including retries. Days without attempts have no accuracy value. Review answers count scheduled questions. Confident mistakes count wrong answers rated 4 or 5. The weekly goal counts scheduled answers since Monday. Due now and recent difficulties are current states, independent of the date filter.

### Garden · /workspace/garden

Switch between the list and 3D garden. Both use the same saved records. Select a concept for its evidence. Seed means unassessed, Sprout means an initial correct answer, Growing requires two successful stage advances, and Needs attention indicates a recent error. The recent fraction uses at most five attempts. A draft or outdated link can prevent practice even with historical evidence. The optional perspective view uses CSS and respects reduced motion.

### Preferences · /settings

Choose the timezone, 2–120 daily minutes, 1–100 weekly reviews and a study time. Select the desired reminders and save. In-app reminders appear on dashboard or revision visits after the selected time when work is due. Dismiss today to silence one day. Clear the checkbox and save to opt out. Email additionally requires a configured delivery worker. Demo mail is disabled.
