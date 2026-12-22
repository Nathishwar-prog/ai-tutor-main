"use client";
import { useState } from "react";
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  X,
  Check,
  Copy,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export async function post(url, body, signal) {
  const response = await fetch("/api/" + url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success)
    throw Error(
      result?.error || "Could not finish this request. Please try again.",
    );
  return result;
}
export function CopyButton({ text, label = "Copy" }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="gap-2 text-xs"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          toast.error("Clipboard unavailable. Select the text to copy it.");
        }
      }}
    >
      {done ? <Check /> : <Copy />}
      {done ? "Copied" : label}
    </Button>
  );
}
export function Status({ error, busy }) {
  if (error)
    return (
      <p
        role="alert"
        className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
      >
        {error}
      </p>
    );
  if (busy)
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" />
        {busy}
      </p>
    );
}
export function Choices({ label, values, value, onChange }) {
  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-xl border bg-muted/60 p-1">
        {Object.entries(values).map(([key, title]) => (
          <button
            type="button"
            key={key}
            aria-pressed={String(value) === key}
            onClick={() => onChange(key)}
            className="min-h-10 flex-auto whitespace-nowrap rounded-lg px-2 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
          >
            {title}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function StudioFrame({
  title,
  subtitle,
  icon: Icon,
  inline,
  isOpen,
  onClose,
  actions,
  children,
  chat = false,
}) {
  const [full, setFull] = useState(false);
  const Title = inline ? "h1" : DialogTitle;
  const Description = inline ? "p" : DialogDescription;
  const panel = (
    <div
      className={
        "flex min-w-0 flex-col overflow-hidden border bg-card shadow-sm [overflow-wrap:anywhere] " +
        (inline
          ? "rounded-3xl " + (chat ? "h-[calc(100dvh-9rem)] min-h-[480px]" : "")
          : "h-full rounded-none sm:rounded-2xl")
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-7 sm:py-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-900 text-white shadow-sm">
            <Icon className="size-6" />
          </span>
          <div>
            <Title className="text-lg font-semibold tracking-tight sm:text-xl">
              {title}
            </Title>
            <Description className="hidden text-sm text-muted-foreground sm:block">
              {subtitle}
            </Description>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {actions}
          {!inline && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle fullscreen"
              onClick={() => setFull(!full)}
            >
              {full ? <Minimize2 /> : <Maximize2 />}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label={inline ? "Back to dashboard" : "Close"}
            onClick={onClose}
          >
            {inline ? <ArrowLeft /> : <X />}
          </Button>
        </div>
      </header>
      <div
        className={
          "flex min-h-0 min-w-0 flex-1 flex-col " +
          (chat ? "overflow-hidden" : "overflow-y-auto")
        }
      >
        {children}
      </div>
    </div>
  );
  if (inline) return panel;
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={
          "block h-dvh w-screen max-w-none overflow-hidden rounded-none border-none p-0 " +
          (full ? "sm:max-w-none" : "sm:h-[90dvh] sm:max-w-5xl sm:rounded-2xl")
        }
      >
        {panel}
      </DialogContent>
    </Dialog>
  );
}
