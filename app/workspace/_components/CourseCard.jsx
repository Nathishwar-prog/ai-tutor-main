"use client";

import { Book, LoaderCircle, PlayCircle, Settings, BarChart } from "lucide-react";
import Image from "next/image";
import React, { useState } from "react";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import { onCourseEnroll } from "../../../@/lib/dashboardEvents";
import { useRouter } from "next/navigation";
import { useRecommendationGate, RecommendationGateDialog } from "../../../@/components/RecommendationGate";

function CourseCard({ course, currentCourseId }) {
  const courseJson = course?.courseJson?.course;
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const {
    isChecking: isCheckingGate,
    gateResult,
    showGateDialog,
    checkGate,
    handleProceedAnyway,
    handleRevise,
    handleSimplify,
    closeGate,
  } = useRecommendationGate();

  const performEnroll = async () => {
    try {
      setLoading(true);
      const result = course.fileVersion ? await axios.post('/api/learn/python',{action:'enroll',version:course.fileVersion,requestId:crypto.randomUUID()}) : await axios.post('/api/enroll-course', {
        courseId: course?.cid
      });

      if (result.data.data?.resp) {
        toast.warning('Already Enrolled!');
        router.push('/course/' + course?.cid + '/roadmap');
        setLoading(false);
        return;
      }
      toast.success('Enrolled Successfully!');
      onCourseEnroll();
      router.push('/course/' + course?.cid + '/roadmap');
      setLoading(false);
    } catch (e) {
      toast.error('Failed to enroll. Please try again.');
      setLoading(false);
    }
  };

  const onEnrollCourse = async () => {
    if (currentCourseId) {
      checkGate({
        context: 'COURSE_SUGGESTION',
        currentContentId: currentCourseId,
        targetContentId: course?.cid,
        onAllow: performEnroll,
        onRevise: (topics) => {
          router.push(`/workspace/resources?revision=true&topics=${encodeURIComponent(JSON.stringify(topics))}`);
        },
        onSimplify: performEnroll,
      });
    } else {
      performEnroll();
    }
  };

  return (
    <div className="group relative bg-card rounded-xl border border-border/80 overflow-hidden hover:border-primary/40 hover:shadow-xs transition-all duration-200 flex flex-col h-full">
      <div className="relative aspect-video overflow-hidden bg-muted/40">
        {course?.bannerImageUrl ? (
          <Image
            src={course.bannerImageUrl}
            alt={course?.name || 'Course banner'}
            width={1024}
            height={576}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-secondary/50 flex items-center justify-center text-muted-foreground">
            <div className="lesson-grid grid size-full place-items-center bg-emerald-950 text-emerald-200"><Book className="size-12" /></div>
          </div>
        )}
        <div className="absolute top-2.5 right-2.5">
          <Badge variant="secondary" className="bg-background/90 backdrop-blur-xs text-[11px] font-medium shadow-xs border border-border/60">
            {course?.level || 'Beginner'}
          </Badge>
        </div>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-2.5 flex-1">
        <h3 className="font-semibold text-base leading-snug group-hover:text-primary transition-colors line-clamp-2 text-foreground">
          {courseJson?.name || course?.name}
        </h3>

        <p className="line-clamp-2 text-muted-foreground text-xs leading-relaxed flex-1">
          {courseJson?.description || course?.description}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
          <div className="flex items-center gap-1.5">
            <Book className="w-3.5 h-3.5" />
            <span>{courseJson?.noOfChapters || course?.noOfChapters || 0} Chapters</span>
          </div>
          {course?.category && (
            <div className="flex items-center gap-1.5">
              <BarChart className="w-3.5 h-3.5" />
              <span className="truncate max-w-[120px]">{course?.category}</span>
            </div>
          )}
        </div>

        <div className="pt-3 mt-auto border-t border-border/60">
          {course?.hasContent ? (
            <Button
              className="w-full"
              size="sm"
              onClick={onEnrollCourse}
              disabled={loading || isCheckingGate}
            >
              {(loading || isCheckingGate) ? (
                <LoaderCircle className="animate-spin w-4 h-4 mr-2" />
              ) : (
                <PlayCircle className="w-4 h-4 mr-1.5" />
              )}
              Enroll Now
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="w-full"><Link href={'/workspace/edit-course/' + course?.cid}>
                <Settings className="w-3.5 h-3.5 mr-1.5" />
                Edit Course
              </Link></Button>
          )}
        </div>

        <RecommendationGateDialog
          open={showGateDialog}
          onOpenChange={closeGate}
          gateResult={gateResult}
          onProceedAnyway={handleProceedAnyway}
          onRevise={handleRevise}
          onSimplify={handleSimplify}
        />
      </div>
    </div>
  );
}

export default CourseCard;
