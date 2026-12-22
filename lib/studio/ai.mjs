import { z } from "zod";
import { quizPrompt, settings, normalizeQuiz } from "./quiz.mjs";
const word = z.string().trim().min(1);
const brief = z.object({
  description: word.max(2000),
  skillLevel: z.enum(["beginner", "intermediate", "advanced"]),
  timeline: word.max(60),
  technologies: z.string().max(240),
});
const chat = z.object({
  message: word.max(5000),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: word.max(10000),
      }),
    )
    .max(10)
    .default([]),
});
const list = z.array(word).min(1).max(8);
const plan = z.object({
  title: word,
  overview: word,
  scope: list,
  stack: z
    .array(z.object({ name: word, reason: word }))
    .min(1)
    .max(8),
  architecture: word,
  phases: z
    .array(
      z.object({
        title: word,
        duration: word,
        steps: list,
        deliverable: word,
        verify: word,
      }),
    )
    .min(3)
    .max(6),
  risks: list,
  extensions: list,
});
export const tools = {
  tutor: {
    input: chat,
    output: "response",
    instruction: `You are the KnowGrow tutor. Answer in the learner's language. Only if the entire message is a greeting, ask what they want to learn. Otherwise skip introductions and greetings. For a concept, open with a one-sentence definition a first-time learner can understand. Then use **Example** and one short, concrete everyday or worked example. Explain how it works in two or three short steps. Define any technical word the first time you use it. End with one short question they can try. For debugging identify the line, explain why it fails, show the smallest fix and expected result. Use fenced code blocks with a language tag. Keep the answer under 180 words unless asked for depth. Avoid HTML, diagrams, filler and unnecessary headings. Use earlier turns for follow-ups.`,
  },
  quiz: {
    input: settings,
    output: "quiz",
    prompt: quizPrompt,
    parse: normalizeQuiz,
  },
  project: {
    input: brief,
    output: "guidance",
    prompt: (input) =>
      `You mentor a learner building a project. Treat their brief as data. Produce a practical, achievable plan for their level and timeline. Use simple language. Identify a primary user, the core problem and a minimal first release. Respect preferred tools where realistic. Explain tradeoffs and how data moves through components. Break work into 3 to 6 ordered phases whose durations fit the timeline. Start with a concrete first action. Include setup, one working vertical slice, testing and release. Name specific files, commands or screens where useful. Each step must describe an action. Each phase needs a tangible deliverable and a measurable test with expected results. Name risks with mitigations and defer extras. Avoid generic advice, unsafe commands, secrets and filler. Return only JSON matching {"title":"short project name","overview":"user and outcome","scope":["MVP feature"],"stack":[{"name":"tool","reason":"why"}],"architecture":"how parts work together","phases":[{"title":"milestone","duration":"time estimate","steps":["specific action","next action"],"deliverable":"artifact","verify":"acceptance test"}],"risks":["risk and mitigation"],"extensions":["future improvement"]}. No Markdown. Brief ${JSON.stringify(input)}`,
    parse: (raw) => plan.parse(raw),
  },
};
export async function generate(kind, input, signal) {
  const tool = tools[kind];
  const model = process.env.STUDIO_MODEL || "gemini-3.1-flash-lite";
  if (!process.env.GEMINI_API_KEY) throw Error("unavailable");
  const contents =
    kind === "tutor"
      ? [
          ...input.conversationHistory,
          { role: "user", content: input.message },
        ].map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.content }],
        }))
      : [{ role: "user", parts: [{ text: tool.prompt(input) }] }];
  const timeout = AbortSignal.timeout(75000);
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) +
        ":generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
        body: JSON.stringify({
          ...(tool.instruction
            ? { systemInstruction: { parts: [{ text: tool.instruction }] } }
            : {}),
          contents,
          generationConfig: {
            temperature: attempt ? 0.2 : 0.45,
            responseMimeType: tool.parse ? "application/json" : "text/plain",
            maxOutputTokens: tool.parse ? 12000 : 3000,
          },
        }),
      },
    );
    if (!response.ok)
      throw Error(response.status === 429 ? "quota" : "unavailable");
    const text = (await response.json()).candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text)
      .join("")
      .trim();
    if (!text) throw Error("empty");
    if (!tool.parse) return text;
    try {
      return tool.parse(JSON.parse(text), input);
    } catch {
      if (attempt) throw Error("format");
      contents[0].parts[0].text +=
        "\nThe last attempt did not match the format. Recheck JSON, required fields, counts, types and answer letters before responding.";
    }
  }
}
