"use client";
import Markdown from "react-markdown";
import { Sparkles, UserRound } from "lucide-react";
import { CopyButton } from "./StudioFrame";
export default function ChatMessage({ message }) {
  const mine = message.role === "user";
  return (
    <article
      className={"flex items-start gap-3 " + (mine ? "flex-row-reverse" : "")}
    >
      <span
        aria-hidden
        className={
          "hidden size-8 shrink-0 place-items-center rounded-xl sm:grid " +
          (mine ? "bg-secondary" : "bg-primary/10 text-primary")
        }
      >
        {mine ? (
          <UserRound className="size-4" />
        ) : (
          <Sparkles className="size-4" />
        )}
      </span>
      <div
        className={
          "min-w-0 max-w-[96%] sm:max-w-[86%] " + (mine ? "text-right" : "")
        }
      >
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          {mine ? "You" : "KnowGrow tutor"} ·{" "}
          {new Date(message.time).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        {mine ? (
          <p className="whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-left text-sm leading-6 text-primary-foreground">
            {message.content}
          </p>
        ) : (
          <>
            <div className="space-y-3 rounded-2xl rounded-tl-sm border bg-card p-4 text-[15px] leading-7 shadow-xs sm:p-5 [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_strong]:font-semibold [&_pre]:max-w-full [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-slate-100 [&_a]:text-primary [&_a]:underline">
              <Markdown
                skipHtml
                disallowedElements={["img"]}
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                }}
              >
                {message.content}
              </Markdown>
            </div>
            <CopyButton text={message.content} label="Copy answer" />
          </>
        )}
      </div>
    </article>
  );
}
