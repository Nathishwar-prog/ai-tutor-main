"use client";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SelectedChapterIndexContext } from "../../../context/SelectedChapterIndexContext";
import React, { useEffect, useState, useRef, useCallback } from "react";
import WorkspaceNavbar from "../../workspace/_components/WorkspaceNavbar";
import ChapterListSidebar from "../_components/ChapterListSidebar";
import ChapterContent from "../_components/ChapterContent";
import { useParams, useRouter } from "next/navigation";
import { api, cancelRequest } from "../../../@/lib/api";
import { PanelLeftClose, PanelLeft, ArrowLeft, AlertCircle, RefreshCw, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

function Course() {
  const { courseId } = useParams();
  const router = useRouter();
  const [courseInfo, setCourseInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const reader = useRef(null);
  const setSelectedChapterIndex = useCallback((next, topic) => {
    setIndex(next);
    setMobileOpen(false);
    requestAnimationFrame(() => {
      const section = reader.current?.querySelector(`[data-topic="${topic}"]`);
      if (section) section.scrollIntoView({ block: "start" });
      else reader.current?.scrollTo(0, 0);
    });
  }, []);

  const mountedRef = useRef(true);

  const fetchCourse = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);

    const result = await api.enroll.get(courseId);

    if (!mountedRef.current) return;

    if (result.success) {
      const chapters = result.data?.courses?.courseContent;
      const finished = result.data?.enrollCourse?.completedChapters ?? [];
      const next = Array.isArray(chapters) ? chapters.findIndex((_, i) => !finished.includes(i)) : 0;
      const requested = new URLSearchParams(window.location.search).get("chapter");
      setIndex(requested && chapters?.[Number(requested)] ? Number(requested) : Math.max(0, next));
      setCourseInfo(result.data);
    } else if (!result.isCanceled) {
      setError(result.error);
    }

    setLoading(false);
  }, [courseId]);

  useEffect(() => {
    mountedRef.current = true;
    fetchCourse();

    return () => {
      mountedRef.current = false;
      cancelRequest(`/api/enroll-course?courseId=${courseId}`);
    };
  }, [courseId, fetchCourse]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background text-foreground">
        <div className="relative mb-4">
          <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
        </div>
        <p className="text-sm font-medium text-foreground">Loading interactive learning workspace...</p>
        <p className="text-xs text-muted-foreground mt-1">Fetching chapter modules and video resources</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background p-6">
        <div className="max-w-md w-full p-6 rounded-xl border border-destructive/20 bg-destructive/5 text-center">
          <div className="h-10 w-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">Failed to load course</h3>
          <p className="text-xs text-muted-foreground mb-5">{error}</p>
          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" size="sm" onClick={() => router.push("/workspace")}>
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Workspace
            </Button>
            <Button size="sm" onClick={fetchCourse}>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!courseInfo) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background p-6">
        <div className="max-w-md w-full p-6 rounded-xl border border-border/70 bg-card text-center">
          <h3 className="text-base font-semibold text-foreground mb-1">Course Not Found</h3>
          <p className="text-xs text-muted-foreground mb-4">The course you are attempting to view does not exist.</p>
          <Button size="sm" onClick={() => router.push("/workspace")}>
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const courseTitle = courseInfo?.courses?.name || "Interactive Course";

  return (
    <div className="h-dvh flex flex-col bg-background text-foreground overflow-hidden">
      <WorkspaceNavbar />

      {/* Learning Studio Subheader */}
      <div className="h-11 border-b border-border/70 bg-card/60 backdrop-blur-md px-4 flex items-center justify-between flex-shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            className="hidden lg:inline-flex h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title={sidebarOpen ? "Hide syllabus sidebar" : "Show syllabus sidebar"}
          >
            {sidebarOpen ? (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span className="hidden sm:inline">Hide Syllabus</span>
              </>
            ) : (
              <>
                <PanelLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Show Syllabus</span>
              </>
            )}
          </Button>

          <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setMobileOpen(true)}>
            <PanelLeft /> Syllabus
          </Button>
          <div className="h-4 w-[1px] bg-border/70" />

          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="h-3.5 w-3.5 text-primary flex-shrink-0" />
            <span className="text-xs font-semibold text-foreground truncate max-w-xs sm:max-w-md">
              {courseTitle}
            </span>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => router.push("/workspace")}
        >
          Exit Course
        </Button>
      </div>

      <SelectedChapterIndexContext.Provider value={{ selectedChapterIndex: index, setSelectedChapterIndex }}>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="gap-0">
          <SheetTitle className="p-4">Course syllabus</SheetTitle>
          <div className="min-h-0 flex-1"><ChapterListSidebar courseInfo={courseInfo} /></div>
        </SheetContent>
      </Sheet>
      <div className="flex flex-1 overflow-hidden relative">
        {sidebarOpen && (
          <aside className="w-80 border-r border-border/70 bg-card/30 flex-shrink-0 hidden lg:flex flex-col h-full overflow-hidden">
            <ChapterListSidebar courseInfo={courseInfo} />
          </aside>
        )}
        <main ref={reader} className="min-w-0 flex-1 overflow-y-auto bg-background">
          <ChapterContent courseInfo={courseInfo} onProgress={(completedChapters) => setCourseInfo(prev => ({
            ...prev, enrollCourse: { ...prev.enrollCourse, completedChapters }
          }))} />
        </main>
      </div>
      </SelectedChapterIndexContext.Provider>
    </div>
  );
}

export default Course;
