// Called only with the strict, recursively projected result of schema.parse.
export function indexCourse(c, version) {
  const pages = new Map(),
    ids = new Set(),
    outline = [];
  function unique(id) {
    if (ids.has(id)) throw Error("Duplicate ID " + id);
    ids.add(id);
  }
  let chapter;
  function add(kind, data, group, requires = [], parent = null) {
    const { id, title, estimatedDurationMinutes: minutes } = data;
    unique(id);
    const tasks =
      kind === "lesson"
        ? data.practicalTasks
        : kind === "mini"
          ? [data.practicalTask]
          : [];
    const quiz = kind === "assessment" ? data : data.quiz;
    const milestones = data.milestones || data.developmentMilestones || [];
    const head = { id, title, minutes, kind, group, requires, chapter };
    if (kind === "lesson") {
      const rule = data.progress.completionRequires;
      if (
        rule.quizId !== quiz.id ||
        rule.taskIds.join() !== tasks.map((t) => t.id).join() ||
        rule.minimumQuizPercentage !== quiz.passingPercentage
      )
        throw Error("Inconsistent completion rules " + id);
      for (const v of data.visualizations) {
        const nodes = new Set(v.nodes.map((n) => n.id));
        if (
          v.edges.some((e) => !nodes.has(e.from) || !nodes.has(e.to)) ||
          v.animationSteps.some((a) => !nodes.has(a.highlight))
        )
          throw Error("Invalid diagram " + v.id);
      }
    }
    for (const t of tasks) {
      unique(t.id);
      if (
        t.validationRules.testCaseIds.join() !==
        t.testCases.map((x) => x.id).join()
      )
        throw Error("Invalid test IDs " + t.id);
      for (const test of t.testCases) unique(test.id);
    }
    if (quiz) {
      if (quiz.id !== id) unique(quiz.id);
      for (const q of quiz.questions) {
        unique(q.id);
        const valid = new Set(q.options.map((o) => o.letter));
        if (
          valid.size !== q.options.length ||
          q.correctAnswers.some((x) => !valid.has(x)) ||
          new Set(q.correctAnswers).size !== q.correctAnswers.length ||
          (q.type !== "multiple" && q.correctAnswers.length !== 1)
        )
          throw Error("Invalid answer set " + q.id);
      }
    }
    for (const m of milestones) unique(m.id);
    pages.set(id, { head, data, tasks, quiz, milestones, parent });
    outline.push(head);
  }
  const order = (items) => [...items].sort((a, b) => a.order - b.order);
  for (const level of order(c.levels)) {
    for (const ch of order(level.chapters)) {
      chapter = { id: ch.id, title: ch.title, level: level.title };
      const group = level.title + " / " + ch.title;
      for (const l of order(ch.lessons)) {
        add(
          "lesson",
          l,
          group,
          [
            ...l.prerequisites,
            ...level.prerequisites.map(
              (id) => c.levels.find((x) => x.id === id)?.assessment.id,
            ),
          ],
          { level: level.description, chapter: ch.description },
        );
        for (const p of c.miniProjects.filter(
          (p) => p.prerequisites.at(-1) === l.id,
        ))
          add("mini", p, "Mini projects", p.prerequisites);
      }
      add(
        "assessment",
        ch.assessment,
        group,
        ch.lessons.map((l) => l.id),
      );
    }
    add(
      "assessment",
      level.assessment,
      level.title,
      level.chapters.map((ch) => ch.assessment.id),
    );
  }
  if (outline.filter((x) => x.kind === "mini").length !== c.miniProjects.length)
    throw Error("Missing project prerequisite");
  add("project", c.finalProject, "Capstone", c.finalProject.prerequisites);
  add(
    "assessment",
    c.finalAssessment,
    "Capstone",
    c.finalAssessment.prerequisites,
  );
  for (const [id, p] of pages) {
    if (
      p.head.requires.some((x) => !pages.has(x)) ||
      (p.data.nextLesson && !pages.has(p.data.nextLesson.id))
    )
      throw Error("Invalid prerequisite " + id);
  }
  const {
    id,
    title,
    slug,
    category,
    description,
    language,
    startingLevel,
    endingLevel,
    estimatedDurationMinutes,
    targetAudience,
    teachingStyle,
    durationBreakdown,
    prerequisites,
    learningOutcomes,
    tools,
    resources,
    completionCriteria,
  } = c;
  return {
    c,
    pages,
    version,
    overview: {
      id,
      title,
      slug,
      category,
      description,
      language,
      startingLevel,
      endingLevel,
      estimatedDurationMinutes,
      targetAudience,
      teachingStyle,
      durationBreakdown,
      prerequisites,
      learningOutcomes,
      tools,
      resources,
      completionCriteria,
      outline,
      version,
    },
  };
}
export function learnerPage(p) {
  const { head, data: d, quiz, parent, milestones } = p;
  const tasks = p.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    difficulty: t.difficulty,
    problemStatement: t.problemStatement,
    learningObjective: t.learningObjective,
    realWorldScenario: t.realWorldScenario,
    instructions: t.instructions,
    starterCode: t.starterCode,
    expectedOutput: t.expectedOutput,
    estimatedCompletionMinutes: t.estimatedCompletionMinutes,
    experiencePoints: t.experiencePoints,
    hintCount: t.hints.length,
    tests: t.testCases
      .filter((tc) => tc.visibility === "visible")
      .map(({ name, stdin, expectedStdout }) => ({
        name,
        stdin,
        expectedStdout,
      })),
  }));
  const assessment = quiz
    ? {
        id: quiz.id,
        title: quiz.title,
        passingPercentage: quiz.passingPercentage,
        instructions: quiz.instructions,
        experiencePoints: quiz.experiencePoints,
        questions: quiz.questions.map(
          ({
            id,
            type,
            question,
            options,
            codeSnippet,
            stdin,
            difficulty,
            relatedConcept,
          }) => ({
            id,
            type,
            question,
            options,
            codeSnippet,
            stdin,
            difficulty,
            relatedConcept,
          }),
        ),
      }
    : null;
  const {
    difficulty,
    learningObjectives,
    definition,
    explanation,
    whyItMatters,
    analogy,
    realWorldApplications,
    visualizations,
    syntax,
    examples,
    commonMistakes,
    bestPractices,
    recap,
    nextLesson,
    description,
    requirements,
    acceptanceCriteria,
    independentChallenge,
    architecture,
    folderStructure,
    implementationGuide,
    testingRequirements,
    sampleWorkflow,
    independentChallenges,
    rubric,
    limitations,
    experiencePoints,
  } = d;
  return {
    head,
    parent,
    difficulty,
    learningObjectives,
    definition,
    explanation,
    whyItMatters,
    analogy,
    realWorldApplications,
    visualizations,
    syntax,
    examples,
    commonMistakes,
    bestPractices,
    recap,
    nextLesson,
    description,
    requirements,
    acceptanceCriteria,
    independentChallenge,
    architecture,
    folderStructure,
    implementationGuide,
    testingRequirements,
    sampleWorkflow,
    independentChallenges,
    rubric,
    limitations,
    experiencePoints,
    tasks,
    assessment,
    milestones,
  };
}
export function grade(quiz, answers) {
  const questions = quiz.questions.map((q) => {
    const a = answers?.[q.id];
    if (
      !Array.isArray(a) ||
      !a.length ||
      new Set(a).size !== a.length ||
      (q.type !== "multiple" && a.length !== 1) ||
      a.some((x) => !q.options.some((o) => o.letter === x))
    )
      throw Error("Select valid answers for each question.");
    return {
      id: q.id,
      correct:
        a.length === q.correctAnswers.length &&
        q.correctAnswers.every((x) => a.includes(x)),
    };
  });
  const score = Math.floor(
    (100 * questions.filter((x) => x.correct).length) / questions.length,
  );
  return {
    result: { questions },
    score,
    passed: score >= quiz.passingPercentage,
  };
}
