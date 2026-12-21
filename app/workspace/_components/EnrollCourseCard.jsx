"use client";

import { courseProgress } from "../../../lib/learning/progress.mjs";
import { Book, PlayCircle, CheckCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { Button } from "../../../@/components/ui/button";

function EnrollCourseCard({ course, enrollCourse }) {
  const courseJson = course?.courseJson?.course;
  const { total:totalCount, done, percent:progressValue } = courseProgress(course,enrollCourse);
  const completedCount = done.size;
  const isComplete = progressValue === 100;

  return (
    <div className="group min-w-0 bg-card border border-border/80 rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-md transition-all duration-200 flex flex-col h-full">
      <div className="relative aspect-video overflow-hidden bg-muted/40">
        {course?.bannerImageUrl ? (
          <Image
            src={course.bannerImageUrl}
            alt={course?.name || 'Course banner'}
            width={400}
            height={225}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-secondary/50 flex items-center justify-center text-muted-foreground">
            <div className="lesson-grid grid size-full place-items-center bg-emerald-950 text-emerald-200"><Book className="size-12" /></div>
          </div>
        )}
        {isComplete && (
          <div className="absolute top-2.5 right-2.5 bg-background/90 backdrop-blur-xs text-primary border border-primary/30 px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1 shadow-xs">
            <CheckCircle className="w-3 h-3" /> Completed
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-3 flex-1">
        <div>
          <h3 className="font-semibold text-base leading-snug line-clamp-2 [overflow-wrap:anywhere] text-foreground group-hover:text-primary transition-colors">
            {courseJson?.name || course?.name}
          </h3>
          <p className="line-clamp-2 text-muted-foreground text-xs leading-relaxed mt-1">
            {courseJson?.description || course?.description}
          </p>
        </div>

        {/* Progress Bar & Chapter Counts */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              {completedCount} of {totalCount} chapters
            </span>
            <span className="font-semibold text-foreground">
              {progressValue}%
            </span>
          </div>
          <div role="progressbar" aria-label="Chapters completed" aria-valuenow={progressValue} className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${progressValue}%` }}
            />
          </div>
        </div>

        <div className="pt-2 mt-auto">
          <Button asChild
              size="default"
              variant={isComplete ? "outline" : "default"}
              className="w-full gap-1.5"
            >
              <Link href={"/course/" + encodeURIComponent(course.cid) + "/roadmap"} aria-label={`${isComplete ? "Review Course" : progressValue > 0 ? "Continue Learning" : "Start Learning"} · View roadmap for ${course.name}`}><PlayCircle className="w-4 h-4" />
              {isComplete ? "Review Course" : progressValue > 0 ? "Continue Learning" : "Start Learning"}
            </Link></Button>
        </div>
      </div>
    </div>
  );
}

export default EnrollCourseCard;
