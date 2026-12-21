"use client";

import Link from "next/link";
import { Check, Layers, Sparkles } from "lucide-react";
import { useIdentity } from "./account";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

export default function Plans() {
  const { user } = useIdentity();
  const starter = user?.subscriptionId === "starter";
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <div className="mx-auto mb-10 max-w-xl space-y-3 text-center">
        <Badge variant="subtle">KnowGrow membership</Badge>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your learning plan</h1>
        <p className="text-muted-foreground">Start free and contact your administrator when you need more courses. Plan changes are managed by your administrator.</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {[false, true].map(paid => {
          const active = user && paid === starter;
          const Icon = paid ? Sparkles : Layers;
          return (
            <Card key={String(paid)} className={"space-y-6 p-7 " + (paid ? "border-primary/40 bg-gradient-to-br from-card to-primary/10" : "")}>
              <div className="flex items-center justify-between">
                <Icon className="size-11 rounded-xl bg-primary/10 p-2.5 text-primary" />
                {active && <Badge>Current plan</Badge>}
              </div>
              <h2 className="text-2xl font-semibold">{paid ? "Starter" : "Free"}</h2>
              <ul className="space-y-4 border-t pt-5">
                {[paid ? "No three-course limit" : "Create up to three courses", "Access enrolled courses", "Track progress and take quizzes"].map(text =>
                  <li key={text} className="flex items-center gap-2 text-sm"><Check className="size-4 text-primary" />{text}</li>)}
              </ul>
              <Button variant={paid ? "default" : "outline"} className="w-full" asChild>
                <Link href={active ? "/workspace" : paid || user ? "/hub/contact" : "/sign-up"}>
                  {active ? "Open workspace" : paid || user ? "Contact support" : "Create free account"}
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
