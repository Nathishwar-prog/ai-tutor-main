import "dotenv/config";
import { database } from "../lib/auth/database.mjs";
import { readFile } from "node:fs/promises";
import { letters, QuizSchema } from "../lib/studio/quiz.mjs";
import assert from "node:assert/strict";

// Reviewed replacements for the open questions in the original public library.
const replacements = [
  [
    /role of the dependency array/i,
    "When does useEffect with [userId] run in production?",
    "After mounting and when userId changes",
    "Only before mounting",
    "Whenever any value changes",
    "Only when the component unmounts",
  ],
  [
    /purpose of the cleanup function/i,
    "When should an effect unsubscribe from a listener it registered?",
    "During cleanup before the effect runs again and on unmount",
    "During every render",
    "Only on the first render",
    "Before calling useState",
  ],
  [
    /After selecting an HTML element/i,
    "Which line sets the element's plain text to Hello?",
    "el.textContent = 'Hello'",
    "el.valueOf('Hello')",
    "el.style = 'Hello'",
    "el.className = 'Hello'",
  ],
  [
    /two main categories of nodes/i,
    "Which pair describes starting a workflow and carrying out its operations in n8n?",
    "Trigger and action nodes",
    "HTML and CSS nodes",
    "Read-only and disabled nodes",
    "Local and remote triggers only",
  ],
  [
    /role of a 'Trigger Node'/i,
    "What can start an n8n workflow?",
    "An event such as a webhook request or scheduled time",
    "Only the final output node",
    "Every data transformation",
    "Only a database write",
  ],
  [
    /intends to fetch data/i,
    "What can happen when an effect fetches data after every render and sets state to a new object?",
    "It can repeatedly trigger new renders and requests",
    "It runs only once",
    "React cancels the fetch automatically",
    "React adds dependencies automatically",
  ],
  [
    /sorted\(\)/i,
    "How do sorted(items) and items.sort() differ in Python?",
    "sorted returns a new list and sort mutates the list",
    "Both return new lists",
    "Both mutate the list",
    "sort returns a new list and sorted mutates the list",
  ],
  [
    /zip\(\)/i,
    "What does Python’s zip([1, 2], ['a']) produce when converted to a list?",
    "[(1, 'a')]",
    "[(1, 'a'), (2, None)]",
    "[1, 2, 'a']",
    "An exception by default",
  ],
  [
    /map\(\)/i,
    "Which expression doubles each item in a list of numbers?",
    "list(map(lambda x: x * 2, items))",
    "list(map(lambda x: x + 2, items))",
    "items * 2",
    "sum(items) * 2",
  ],
];
function convert(raw, i) {
  let { options, question, correctAnswer, explanation, hint } = raw;
  let code = raw.code || raw.codeExample || "";
  if (raw.type === "short_answer") {
    const match = replacements.find(([pattern]) => pattern.test(question));
    assert(match, "Review unknown legacy question before converting");
    const [, prompt, right, ...rest] = match;
    question = prompt;
    options = [...rest];
    options.splice((i + 2) % 4, 0, right);
    correctAnswer = right;
    explanation = raw.correctAnswer;
    code = "";
    hint = "";
  } else {
    assert.equal(raw.type, "multiple_choice");
    if (!options.includes(correctAnswer)) options = [...options, correctAnswer];
  }
  return {
    id: "q" + (i + 1),
    type: "single",
    question,
    options,
    correctAnswers: [letters[options.indexOf(correctAnswer)]],
    explanation,
    hint: hint || "",
    code,
    difficulty: raw.difficulty,
  };
}
const sql = await readFile("drizzle/0005_quiz.sql", "utf8");
await database.transaction(async (tx) => {
  await tx.query("LOCK TABLE quizzes IN ACCESS EXCLUSIVE MODE");
  const { rows } = await tx.query(
    'SELECT id,title,description,"quizData","questionCount" FROM quizzes',
  );
  for (const row of rows) {
    const old = row.quizData;
    const data =
      old.version === 2
        ? old
        : {
            ...old,
            version: 2,
            title: row.title,
            description: row.description || old.description || row.title,
            questions: old.questions.map(convert),
          };
    QuizSchema.parse(data);
    assert.equal(data.questions.length, row.questionCount);
    if (old.version !== 2)
      await tx.query('UPDATE quizzes SET "quizData"=$1 WHERE id=$2', [
        JSON.stringify(data),
        row.id,
      ]);
  }
  await tx.query(sql);
  const saved = await tx.query(
    'SELECT "quizData","questionCount","schemaVersion" FROM quizzes',
  );
  assert.equal(saved.rows.length, rows.length);
  for (const row of saved.rows) {
    assert.equal(row.schemaVersion, 2);
    assert.equal(
      QuizSchema.parse(row.quizData).questions.length,
      row.questionCount,
    );
  }
  console.log(
    "Validated",
    rows.length,
    "quizzes and",
    rows.reduce((n, r) => n + r.questionCount, 0),
    "questions",
  );
});
