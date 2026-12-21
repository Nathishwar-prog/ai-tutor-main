"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Brain,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { useAIInsights } from "../_hooks/useAIInsights";

const AILearningInsights = ({ hasCourses = true }) => {
  const {
    recommendations,
    weakConcepts,
    loading,
    error,
    adaptationMode,
    primaryAction,
  } = useAIInsights();

  if (loading) {
    return <Skeleton className="w-full h-44 rounded-xl" />;
  }

  if (error && hasCourses) return null;

  return (
    <Card className="border border-border/80 bg-gradient-to-br from-card via-card to-primary/5 shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Brain className="h-4 w-4" />
            </div>
            AI Learning Intelligence
          </CardTitle>
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${adaptationMode?.color || "bg-secondary text-foreground"}`}
          >
            <Sparkles className="h-3 w-3" />
            {adaptationMode?.mode || "Standard"} Mode
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          {/* Action Column */}
          {!hasCourses ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recommended next step
              </p>
              <h3 className="mt-1 text-lg font-semibold">
                Choose your first course
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Enroll in a course to start tracking your progress.
              </p>
            </div>
          ) : (
            <div className="min-w-0 space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-1">
                  Recommended Next Step
                </p>
                <h4 className="text-lg font-bold text-foreground tracking-tight">
                  {primaryAction === "REVISE" && "Strengthen Core Concepts"}
                  {primaryAction === "ADVANCE" && "Ready to Progress"}
                  {primaryAction === "EXPLORE" && "Discover New Horizons"}
                  {!primaryAction && "Continue Your Curriculum"}
                </h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {primaryAction === "REVISE" &&
                    `We identified ${weakConcepts.length} concept${weakConcepts.length > 1 ? "s" : ""} worth a quick refresher.`}
                  {primaryAction === "ADVANCE" &&
                    "Strong retention detected. Move ahead to unlock advanced chapters."}
                  {primaryAction === "EXPLORE" &&
                    "Solid foundation established. Check recommended topics below."}
                  {!primaryAction &&
                    "Personalized pathways adapt in real-time as you complete quizzes."}
                </p>
              </div>

              {recommendations && recommendations[0] && (
                <Button size="sm" className="gap-2 font-medium">
                  <BookOpen className="h-3.5 w-3.5" />
                  Start: {recommendations[0].title}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}

          {/* Details Column */}
          <div className="bg-secondary/40 rounded-xl p-3.5 border border-border/60">
            {!hasCourses ? (
              <div className="flex items-center gap-3">
                <TrendingUp className="size-5 shrink-0 text-primary" />
                <p className="text-sm text-muted-foreground">
                  Complete lessons to see your learning patterns here.
                </p>
              </div>
            ) : weakConcepts && weakConcepts.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold text-xs">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Focus Areas
                </div>
                <div className="space-y-1.5">
                  {weakConcepts.slice(0, 3).map((concept, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center text-xs"
                    >
                      <span className="text-foreground/90 truncate max-w-[200px]">
                        {concept.topicName}
                      </span>
                      <span className="text-[11px] font-mono font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        {Math.round(concept.confidenceScore * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 py-1.5">
                <div className="p-2 bg-primary/10 rounded-lg text-primary">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Optimal Retention
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    All recently reviewed topics are verified solid.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AILearningInsights;
