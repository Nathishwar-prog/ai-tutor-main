import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { root } from "./Navigation";
export default function Tutor({
  data,
  chat,
  context,
  messages,
  tutor,
  consent,
  start,
  libraryLink,
}) {
  return (
    <>
      {!chat ? (
        <Card className="p-5">
          <h2 className="font-semibold">Choose a concept</h2>
          {data.concepts
            .filter((x) => x.confirmed && x.linked)
            .map((x) => (
              <Link
                className="block text-primary underline"
                href={root + "/concepts/" + x.id}
                key={x.id}
              >
                {x.name}
              </Link>
            ))}
          <p>Open a linked passage to start. {libraryLink}</p>
        </Card>
      ) : (
        <Card className="p-5 space-y-4" id="tutor" tabIndex={-1}>
          <blockquote className="border-l-4 pl-4">
            <strong>
              {context.title} · v{context.version}
            </strong>
            <p>{context.excerpt}</p>
          </blockquote>
          <h2 className="font-semibold text-xl">
            Tutor · {data.concepts.find((x) => x.id === chat.concept)?.name}
          </h2>
          <p>Unscored · Your latest eight turns for this passage</p>
          {(context.previous || context.archived) && (
            <p>
              This saved version is read-only. Link the latest version to
              continue.
            </p>
          )}
          {!messages.length && <p>Enable Gemini to ask about this passage.</p>}
          {messages.map((m, i) => (
            <div key={i} className="rounded-xl bg-muted/60 p-4 space-y-2">
              <strong>
                {m.fixture ? "Example conversation · synthetic demo · " : ""}
                {m.message}
              </strong>
              <p className="whitespace-pre-wrap">{m.reply}</p>
            </div>
          ))}

          {consent && !context.archived && !context.previous && (
            <>
              {context.id && (
                <Button
                  onClick={() => tutor({ ...chat, id: context.id }, "mistake")}
                >
                  Explain my mistake
                </Button>
              )}
              <Button onClick={() => tutor(chat, "explain")}>
                Explain this concept
              </Button>{" "}
              <Button variant="outline" onClick={() => tutor(chat, "viva")}>
                Start viva
              </Button>
              <form
                key={messages.at(-1)?.message + messages.length}
                onSubmit={(e) => {
                  e.preventDefault();
                  tutor(
                    chat,
                    e.currentTarget.viva.checked ? "viva" : "followup",
                    e.currentTarget.message.value,
                  );
                }}
              >
                <label>
                  Follow-up or answer
                  <Input name="message" maxLength={800} required />
                </label>
                <label>
                  <input
                    name="viva"
                    type="checkbox"
                    defaultChecked={messages.at(-1)?.mode === "viva"}
                  />{" "}
                  Continue viva
                </label>{" "}
                <Button>Send</Button>
              </form>
            </>
          )}
          <Button variant="secondary" onClick={() => start([chat.concept])}>
            Practice this concept
          </Button>
        </Card>
      )}
    </>
  );
}
