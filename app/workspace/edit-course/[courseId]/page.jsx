"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { api, cancelRequest } from "../../../../@/lib/api";
import CourseInfo from "../_components/CourseInfo";
import ChapterTopicList from "../_components/ChapterTopicList";
import { Loader2, AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

function EditCourse({ viewCourse = false }) {
  const { courseId } = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [course, setCourse] = useState(null);
  const mountedRef = useRef(true);

  const GetCourseInfo = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);

    const result = await api.courses.get(courseId);

    if (!mountedRef.current) return;

    if (result.success) {
      setCourse(result.data);
    } else if (!result.isCanceled) {
      setError(result.error);
    }

    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    mountedRef.current = true;
    GetCourseInfo();

    return () => {
      mountedRef.current = false;
      cancelRequest(`/api/courses?courseId=${courseId}`);
    };
  }, [courseId, GetCourseInfo]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-12 text-center">
        <div className="relative mb-4">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
        </div>
        <p className="text-sm font-medium text-foreground">Loading course syllabus...</p>
        <p className="text-xs text-muted-foreground mt-1">Preparing chapters and curriculum structure</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 rounded-xl border border-destructive/20 bg-destructive/5 text-center">
        <div className="h-10 w-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1">Unable to Load Course</h3>
        <p className="text-xs text-muted-foreground mb-5">{error}</p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" onClick={() => router.push("/workspace")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Dashboard
          </Button>
          <Button size="sm" onClick={GetCourseInfo}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 rounded-xl border border-border/70 bg-card text-center">
        <h3 className="text-base font-semibold text-foreground mb-1">Course Not Found</h3>
        <p className="text-xs text-muted-foreground mb-5">
          The requested course could not be located or may have been deleted.
        </p>
        <Button size="sm" onClick={() => router.push("/workspace")}>
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Return to Workspace
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      <CourseInfo course={course} viewCourse={viewCourse} />
      <ChapterTopicList course={course} />
    </div>
  );
}

export default EditCourse;
