"use client";

import { CheckCircle2, Clock, BookOpen, Layers, Award, Sparkles } from "lucide-react";
import React from "react";
import { getDisplayTitle, sanitizeSubTopic } from "../../../../@/lib/titleSanitizer";
import { Badge } from "@/components/ui/badge";

function ChapterTopicList({ course }) {
  const courseLayout = course?.courseJson?.course;

  if (!courseLayout?.chapters || courseLayout.chapters.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground bg-card/50">
        <Layers className="h-8 w-8 mx-auto mb-3 opacity-40" />
        <h3 className="font-semibold text-foreground text-sm">No chapters found</h3>
        <p className="text-xs text-muted-foreground mt-1">Curriculum topics will appear here once generated.</p>
      </div>
    );
  }

  const totalTopics = courseLayout.chapters.reduce(
    (acc, ch) => acc + (ch?.topics?.length || 0),
    0
  );

  return (
    <div className="space-y-6 pt-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Curriculum Structure
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Step-by-step learning progression designed for comprehensive mastery
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="subtle" className="text-xs">
            {courseLayout.chapters.length} Chapters
          </Badge>
          <Badge variant="outline" className="text-xs">
            {totalTopics} Topics Total
          </Badge>
        </div>
      </div>

      <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-4 before:bottom-4 before:w-0.5 before:bg-border/80">
        {courseLayout.chapters.map((chapter, index) => {
          const title = getDisplayTitle(chapter, index);
          const topics = chapter?.topics || [];

          return (
            <div key={index} className="relative group">
              {/* Timeline marker */}
              <div className="absolute -left-6 sm:-left-8 top-4 flex items-center justify-center">
                <div className="h-6 w-6 rounded-full border-2 border-primary bg-background text-primary flex items-center justify-center text-[11px] font-bold shadow-sm transition-transform group-hover:scale-110">
                  {index + 1}
                </div>
              </div>

              {/* Chapter Card */}
              <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm transition-all hover:border-border hover:shadow-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-border/60 pb-3 mb-4">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      Module {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-base sm:text-lg font-semibold text-foreground tracking-tight mt-0.5">
                      {title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground flex-shrink-0">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      {chapter?.duration || "~25 min"}
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-primary" />
                      {topics.length} topics
                    </span>
                  </div>
                </div>

                {/* Subtopic List */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {topics.map((topic, topicIndex) => {
                    const rawText =
                      typeof topic === "string"
                        ? topic
                        : topic?.name || topic?.topic || "";
                    const topicText = sanitizeSubTopic(rawText);

                    if (!topicText) return null;

                    return (
                      <div
                        key={topicIndex}
                        className="flex items-center gap-3 p-2.5 rounded-lg border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors"
                      >
                        <div className="h-6 w-6 rounded-md bg-secondary text-foreground text-xs font-medium flex items-center justify-center flex-shrink-0">
                          {topicIndex + 1}
                        </div>
                        <span className="text-xs font-medium text-foreground line-clamp-1 flex-1">
                          {topicText}
                        </span>
                        <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground/40 flex-shrink-0" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Milestone Finish Indicator */}
        <div className="relative">
          <div className="absolute -left-6 sm:-left-8 top-1 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
              <Award className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide">
                  Course Completion Milestone
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pass all module checkpoints to earn verified course completion and unlock advanced challenges.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChapterTopicList;
