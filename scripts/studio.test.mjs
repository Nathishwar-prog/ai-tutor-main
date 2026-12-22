import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeQuiz,
  correct,
  settings,
  validSelection,
} from "../lib/studio/quiz.mjs";
import { tools } from "../lib/studio/ai.mjs";
const input = {
  topic: "Loops",
  difficulty: "easy",
  questionCount: 4,
  questionTypes: ["single", "multiple", "debug", "output"],
};
const raw = {
  title: "Practice",
  description: "A test",
  questions: input.questionTypes.map((type) => ({
    type,
    question: "Example " + type,
    explanation: "Because",
    options:
      type === "debug"
        ? ["Line 1", "Line 2", "Line 3", "Line 4"]
        : ["a", "b", "c", "d"],
    correctAnswers: type === "multiple" ? ["A", "B"] : ["D"],
    code: "a\nb\nc\nd",
  })),
};
test("choice-only format validates exact mix, answer keys and code", () => {
  const quiz = normalizeQuiz(raw, input);
  assert.equal(quiz.version, 2);
  assert.equal(quiz.questions[1].id, "q2");
  for (const patch of [
    { type: "short_answer" },
    { options: ["a", "a"] },
    { correctAnswers: ["Z"] },
    { correctAnswers: ["A", "D"] },
    { correctAnswers: [] },
    { type: "output" },
    { type: "debug", code: "" },
  ]) {
    const data = structuredClone(raw);
    Object.assign(data.questions[0], patch);
    assert.throws(() => normalizeQuiz(data, input));
  }
  const data = structuredClone(raw);
  data.questions[2].code = "1\n2";
  assert.throws(() => normalizeQuiz(data, input));
  assert(!settings.safeParse({ ...input, questionCount: 2 }).success);
});
test("multiple selection is set-based and partial answers do not score", () => {
  const [single, multi] = raw.questions;
  assert(correct(single, ["D"]));
  assert(!validSelection(single, ["A", "B"]));
  assert(correct(multi, ["B", "A"]));
  for (const choice of [["A"], ["A", "B", "C"], ["A", "A"], "A", null])
    assert(!correct(multi, choice));
});
test("chat history and project inputs validated", () => {
  assert(
    !tools.tutor.input.safeParse({
      message: "hi",
      conversationHistory: [{ role: "system", content: "x" }],
    }).success,
  );
  assert(!tools.project.input.safeParse({ description: " " }).success);
  assert.throws(() => tools.project.parse({ title: "placeholder" }));
});
