"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowLeft, RotateCcw, Sparkles, Code2, Check, MousePointerClick } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const steps = [
  [0, 6, 3, "Start in the middle", "The list is sorted. Compare the middle number, 12, with our target, 17."],
  [4, 6, 5, "Keep the right half", "12 is too small. Skip it and everything to its left. The new middle number is 23."],
  [4, 4, 4, "Target found", "23 is too large, so look to its left. We found 17 in just three comparisons."],
];

export default function HeroSection() {
  const [step, setStep] = useState(0);
  const [low, high, mid, title, detail] = steps[step];
  const done = step === steps.length - 1;

  return (
    <section className="relative isolate overflow-hidden border-b bg-gradient-to-br from-background via-background to-primary/10">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:py-24">
        <div>
          <Badge variant="outline" className="gap-2 rounded-full border-primary/25 bg-primary/5 px-3 py-1.5 text-primary">
            <Sparkles className="size-4" /> AI-powered engineering courses
          </Badge>
          <h1 className="my-6 text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-6xl xl:text-7xl">
            Learn engineering<br/><span className="text-primary">at your pace.</span>
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
            Tell KnowGrow what you want to learn. Get a personal course with guided lessons, practice quizzes and an AI tutor for your questions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6"><Link href="/workspace">Start learning free <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline" className="h-12 bg-card"><Link href="/workspace/explore">Browse courses</Link></Button>
          </div>
        </div>
        <article className="relative min-w-0 rounded-3xl border bg-card p-2 shadow-[0_24px_65px_-25px_#064e3b55]">
          <div className="flex items-center justify-between gap-2 px-3 py-4 text-sm font-semibold">
            <span className="flex items-center gap-2"><Code2 className="size-5 text-primary"/> Binary search</span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MousePointerClick className="size-4"/> Try a lesson</span>
          </div>
          <div className="lesson-grid rounded-2xl bg-[#092e29] px-3 py-8 text-center font-mono text-white sm:px-8">
            <span className="rounded-full border border-emerald-200/30 bg-emerald-200/10 px-4 py-1.5 text-sm text-emerald-100">target = 17</span>
            <div className="mt-9 grid grid-cols-7 gap-1 sm:gap-2">
              {[2,5,8,12,17,23,31].map((value,i) => (
                <div key={value} className={i < low || i > high ? "opacity-30" : ""}>
                  <div className={`grid aspect-square place-items-center rounded-lg border text-base font-semibold transition-colors sm:text-xl ${i === mid ? "border-emerald-200 bg-emerald-200 text-emerald-950 shadow-[0_0_24px_#6ee7b755]" : "border-white/20 bg-white/10"}`}>{value}</div>
                  <div className="mt-2 text-xs text-white/70">{i}</div>
                  {i === mid && <div className="mt-1 text-xs text-emerald-200">{done ? <Check className="mx-auto size-4"/> : "↑ mid"}</div>}
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 sm:p-6">
            <div aria-live="polite">
              <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
              <p className="mt-2 min-h-16 text-sm leading-6 text-muted-foreground">{detail}</p>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Step {step+1} of {steps.length}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" disabled={!step} aria-label="Previous step" onClick={() => setStep(step-1)}><ArrowLeft/></Button>
                <Button onClick={() => setStep(done ? 0 : step+1)}>{done ? <>Replay <RotateCcw/></> : <>Next step <ArrowRight/></>}</Button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
