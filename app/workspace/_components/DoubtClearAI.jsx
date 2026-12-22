"use client";
import { useState, useRef, useEffect } from "react";
import {
  BookOpen,
  Code2,
  Lightbulb,
  MessagesSquare,
  ArrowUp,
  RotateCcw,
  Square,
  Trash2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ChatMessage from "./ChatMessage";
import { StudioFrame, post, Status } from "./StudioFrame";
const starters = [
  [BookOpen, "Understand a concept", "What is a variable in programming?"],
  [Lightbulb, "See an example", "Explain recursion with a simple example."],
  [Code2, "Debug a mistake", "Why does 2 + '3' return '23' in JavaScript?"],
];
export default function DoubtClearAI(props) {
  const [messages, setMessages] = useState([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const last = useRef(),
    box = useRef(),
    controller = useRef();
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (messages.length || error)
      last.current?.scrollIntoView({ block: "nearest" });
  }, [messages, error, busy]);
  function reset() {
    controller.current?.abort();
    controller.current = null;
    setInput("");
    setMessages([]);
    setError("");
    setBusy(false);
  }
  async function send(value) {
    const content = value.trim();
    if (!content || busy) return;
    const request = new AbortController();
    controller.current = request;
    setError("");
    setInput("");
    setBusy(true);
    const question = { role: "user", content, time: Date.now() };
    setMessages([...messages, question]);
    try {
      const { response } = await post(
        "doubt-clear-ai",
        {
          message: content,
          conversationHistory: messages.slice(-10).map(({ role, content }) => ({
            role,
            content: content.slice(0, 10000),
          })),
        },
        request.signal,
      );
      if (controller.current === request)
        setMessages([
          ...messages,
          question,
          { role: "assistant", content: response, time: Date.now() },
        ]);
    } catch (e) {
      if (controller.current === request) {
        setInput(content);
        setMessages(messages);
        if (!request.signal.aborted) setError(e.message);
      }
    } finally {
      if (controller.current === request) {
        setBusy(false);
        requestAnimationFrame(() => box.current?.focus());
      }
    }
  }
  return (
    <StudioFrame
      {...props}
      chat
      title="AI Tutor"
      subtitle="Ask a question, work through an example or debug code."
      icon={MessagesSquare}
      actions={
        <Button
          size="icon"
          variant="ghost"
          aria-label="Clear chat"
          disabled={!messages.length && !input}
          onClick={reset}
        >
          <Trash2 />
        </Button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-gradient-to-b from-primary/[.045] to-background px-4 py-6 sm:px-8">
        <div
          className="mx-auto my-auto w-full max-w-3xl space-y-5"
          role="log"
          aria-label="Conversation"
        >
          {!messages.length && !error && (
            <div className="py-1 sm:py-4 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles className="size-7" />
              </span>
              <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
                What would you like to understand?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Start with a question or try one of these examples.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {starters.map(([Icon, label, text]) => (
                  <button
                    key={label}
                    className="grid grid-cols-[auto_1fr] items-start gap-x-3 rounded-2xl border bg-card p-3 sm:block sm:p-4 text-left shadow-xs transition hover:border-primary/50 hover:shadow-sm"
                    onClick={() => send(text)}
                  >
                    <Icon className="row-span-2 mt-1 size-5 text-primary sm:mb-3" />
                    <strong className="block text-sm font-semibold">
                      {label}
                    </strong>
                    <span className="mt-1 block text-xs sm:text-sm leading-5 text-muted-foreground">
                      {text}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <ChatMessage key={i} message={m} />
          ))}
          <Status error={error} busy={busy && "Preparing an explanation…"} />
          <div ref={last} />
        </div>
      </div>
      <div className="border-t p-3 sm:p-5">
        <div className="mx-auto max-w-3xl space-y-2">
          {!!messages.length && !busy && (
            <div className="flex flex-wrap gap-2">
              {[
                "Simplify that",
                "Show another example",
                "Test my understanding",
              ].map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs"
                  onClick={() => send(s)}
                >
                  {s}
                </Button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2 rounded-2xl border bg-background p-2 shadow-xs focus-within:border-primary"
          >
            <textarea
              ref={box}
              aria-label="Your question"
              rows={2}
              readOnly={busy}
              placeholder="Ask anything or paste code…"
              className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-base outline-none sm:text-sm"
              maxLength={5000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(input);
                }
              }}
            />
            {busy ? (
              <Button
                key="stop"
                type="button"
                size="icon"
                aria-label="Stop"
                onClick={() => controller.current?.abort()}
              >
                <Square />
              </Button>
            ) : (
              <Button
                key="ask"
                size="icon"
                aria-label={error ? "Retry" : "Send"}
                disabled={!input.trim()}
              >
                {error ? <RotateCcw /> : <ArrowUp />}
              </Button>
            )}
          </form>
          <p className="text-center text-xs text-muted-foreground">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>
    </StudioFrame>
  );
}
