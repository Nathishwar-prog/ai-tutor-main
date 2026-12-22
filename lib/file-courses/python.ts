import { z } from "zod";
const s = z.string(),
  id = s.regex(/^[\w-]+$/),
  texts = z.array(s),
  num = z.number().int().nonnegative(),
  base = { id, title: s },
  xp = { experiencePoints: num },
  time = { estimatedDurationMinutes: num };
const lines = z.array(z.object({ line: num, explanation: s }));
const quiz = z.object({
  ...base,
  ...xp,
  estimatedDurationMinutes: num.optional(),
  instructions: texts.optional(),
  prerequisites: texts.optional(),
  passingPercentage: num.max(100),
  scoring: z.object({
    method: z.literal("exact_answer_set"),
    partialCredit: z.literal(false),
    pointsPerQuestion: z.literal(1),
  }),
  questions: z
    .array(
      z.object({
        id,
        type: z.enum(["single", "multiple", "debug", "output"]),
        question: s,
        options: z.array(z.object({ letter: s, text: s })),
        correctAnswers: texts.min(1),
        explanation: s,
        hint: s,
        difficulty: s,
        relatedConcept: s,
        codeSnippet: s.optional(),
        stdin: s.optional(),
        language: s.optional(),
      }),
    )
    .min(1),
});
const task = z.object({
  ...base,
  ...xp,
  difficulty: s,
  problemStatement: s,
  learningObjective: s,
  realWorldScenario: s,
  instructions: texts,
  starterCode: s,
  expectedOutput: s,
  estimatedCompletionMinutes: num,
  editor: z.object({
    language: z.literal("python"),
    provider: z.literal("monaco"),
    entryFile: s,
  }),
  hints: z.array(z.object({ order: num, text: s })),
  referenceSolution: z.object({ code: s }),
  solutionExplanation: lines,
  solutionSummary: s,
  validationRules: z.object({
    type: z.literal("stdio"),
    testCaseIds: texts,
    comparison: z.literal("exact"),
    normalizeLineEndings: z.literal(true),
    trimWhitespace: z.literal(false),
  }),
  testCases: z
    .array(
      z.object({
        id,
        name: s,
        stdin: s,
        expectedStdout: s,
        expectedStderr: s,
        expectedExitCode: num,
        visibility: z.enum(["visible", "hidden"]),
      }),
    )
    .min(1),
});
const visual = z.object({
  ...base,
  type: s,
  description: s,
  interactive: z.boolean(),
  nodes: z
    .array(z.object({ id, label: s, description: s, sourceCode: s.optional() }))
    .min(1),
  edges: z.array(z.object({ from: id, to: id, relationship: s })),
  animationSteps: z.array(
    z.object({ order: num, highlight: id, explanation: s }),
  ),
  interactionInstructions: texts,
  outputPanel: z.object({ stdin: s, expectedOutput: s }).optional(),
  accessibility: z.object({ textAlternative: s }),
});
const lesson = z.object({
  ...base,
  ...time,
  order: num,
  difficulty: s,
  prerequisites: texts,
  learningObjectives: texts,
  definition: s,
  explanation: z.array(z.object({ title: s, content: s })),
  whyItMatters: texts,
  analogy: z.object({ title: s, description: s }),
  realWorldApplications: texts,
  visualizations: z.array(visual),
  syntax: z.object({
    language: s,
    template: s,
    parts: z.array(z.object({ token: s, name: s, description: s })),
  }),
  examples: z.array(
    z.object({
      ...base,
      objective: s,
      language: s,
      code: s,
      stdin: s,
      expectedOutput: s,
      outputType: s,
      lineExplanation: lines,
      outputExplanation: s,
      tryItYourself: s,
    }),
  ),
  commonMistakes: z.array(
    z.object({
      ...base,
      incorrectCode: s,
      correctCode: s,
      reason: s,
      solution: s,
    }),
  ),
  bestPractices: texts,
  practicalTasks: z.array(task),
  quiz,
  recap: texts,
  nextLesson: z.object({ ...base, introduction: s }).nullable(),
  progress: z.object({
    ...xp,
    completionRequires: z.object({
      taskIds: texts,
      quizId: id,
      minimumQuizPercentage: num,
    }),
  }),
});
const section = {
  ...base,
  ...time,
  order: num,
  description: s,
  assessment: quiz,
};
const level = z.object({
  ...section,
  difficulty: s,
  prerequisites: texts,
  chapters: z
    .array(z.object({ ...section, lessons: z.array(lesson).min(1) }))
    .min(1),
});
const milestone = z.object({
  ...base,
  order: num,
  instructions: z.union([s, texts]),
  deliverables: texts.optional(),
  estimatedMinutes: num.optional(),
});
const project = {
  ...base,
  ...time,
  ...xp,
  difficulty: s,
  prerequisites: texts,
  description: s,
  learningObjectives: texts,
};
const mini = z.object({
  ...project,
  requirements: texts,
  milestones: z.array(milestone),
  practicalTask: task,
  acceptanceCriteria: texts,
  independentChallenge: s,
});
const final = z.object({
  ...project,
  requirements: z.array(z.object({ id, description: s })),
  architecture: z.object({
    pattern: s,
    relationships: z.array(z.object({ from: s, to: s })),
    dataFlow: s,
    components: z.array(z.object({ name: s, file: s, responsibility: s })),
  }),
  folderStructure: z.array(z.object({ path: s, purpose: s })),
  developmentMilestones: z.array(milestone),
  implementationGuide: z.array(z.object({ step: num, explanation: s })),
  referenceImplementation: z.object({
    files: z.array(z.object({ id, path: s, language: s, content: s })),
  }),
  testingRequirements: z.object({
    framework: s,
    terminalCommand: s,
    coverage: texts,
    freshWorkspaceRequired: z.boolean(),
  }),
  validationRules: z.object({
    type: z.literal("project_acceptance"),
    requiredPaths: texts,
    unitTestDiscovery: z.object({
      directory: s,
      pattern: s,
      minimumTests: num,
      requiredFailures: num,
      requiredErrors: num,
    }),
    behaviorChecks: z.array(z.record(s, z.union([s, z.number(), z.boolean()]))),
  }),
  acceptanceCriteria: z.array(
    z.object({ id, mandatory: z.boolean(), criterion: s }),
  ),
  sampleWorkflow: z.object({
    stdin: s,
    expectedOutputContains: texts,
    expectedFiles: texts,
  }),
  independentChallenges: z.array(
    z.object({ ...base, requirements: texts, verification: s }),
  ),
  rubric: z.array(z.object({ criterion: s, points: num })),
  limitations: texts,
});
const tool = z.object({
  id,
  name: s,
  required: z.boolean(),
  purpose: s,
  downloadUrl: s.nullable(),
  installation: z.object({ windows: texts, macos: texts, linux: texts }),
  extensions: z.array(
    z.object({
      name: s,
      publisher: s,
      required: z.boolean(),
      url: s,
      purpose: s,
    }),
  ),
});
export const schema = z.object({
  schemaVersion: z.literal(3),
  course: z.object({
    ...base,
    ...time,
    slug: s,
    language: s,
    category: s,
    startingLevel: s,
    endingLevel: s,
    description: s,
    targetAudience: texts,
    teachingStyle: s,
    durationBreakdown: z.record(s, z.union([num, s])),
    prerequisites: texts,
    learningOutcomes: texts,
    tools: z.array(tool),
    settings: z.object({
      solutionReveal: z.literal("after_attempt"),
      awardXpOncePerEntity: z.literal(true),
      enableHints: z.boolean(),
      passingPercentage: num,
    }),
    runtime: z.object({
      language: z.literal("python"),
      minimumVersion: s,
      networkAccess: z.literal(false),
      limits: z.object({
        wallTimeSeconds: num,
        memoryMiB: num,
        maxOutputBytes: num,
        maxWorkspaceBytes: num,
      }),
    }),
    levels: z.array(level).min(1),
    miniProjects: z.array(mini),
    finalProject: final,
    finalAssessment: quiz,
    resources: z.array(z.object({ ...base, url: s, purpose: s })),
    completionCriteria: z.object({
      requiredLessonPercentage: z.literal(100),
      requiredTaskPercentage: z.literal(100),
      minimumQuizScore: num,
      finalProjectRequired: z.literal(true),
      requiredMiniProjectPercentage: z.literal(100),
      chapterAssessmentsRequired: z.literal(true),
      levelAssessmentsRequired: z.literal(true),
      finalAssessmentRequired: z.literal(true),
      finalProjectMinimumRubricScore: num,
      finalProjectMandatoryAcceptanceChecksMustPass: z.literal(true),
    }),
  }),
});
export type Course = z.infer<typeof schema>["course"];
export type Lesson = z.infer<typeof lesson>;
export type Task = z.infer<typeof task>;
export type Quiz = z.infer<typeof quiz>;
export type FinalProject = z.infer<typeof final>;
