"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import Link from 'next/link';

export function UpgradePlanCard({ toolCount = "all" }) {
  return (
    <div className="max-w-lg mx-auto my-12 px-4">
      <div className="rounded-3xl border border-primary/30 bg-gradient-to-b from-primary/10 via-card to-card p-6 sm:p-8 shadow-lg relative space-y-6">
        <div className="text-center space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mx-auto">
            <Sparkles className="h-7 w-7" />
          </div>

          <Badge variant="subtle" className="text-primary text-xs font-semibold">
            KnowGrow Premium
          </Badge>

          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Get more from your AI tutor
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Upgrade your membership to unlock {toolCount} premium AI tools, code highlighters, and architectural roadmaps.
          </p>
        </div>

        <div className="border-t border-border/60 pt-5 space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground block">
            What your upgrade unlocks:
          </span>
          <ul className="space-y-3 text-sm text-foreground/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
              <span>Unlimited access to all AI Tools and Sandbox generators</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
              <span>Full developer cheatsheet and syntax reference library</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
              <span>Priority LLM reasoning queue and faster generation speeds</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
              <span>24/7 dedicated engineering support</span>
            </li>
          </ul>
        </div>

        <div className="pt-2">
          <Link href="/hub/pricing">
            <Button className="w-full text-sm h-11 gap-1.5 shadow-sm">
              Compare plans <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default UpgradePlanCard;
