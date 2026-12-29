"use client";

import {SelectedChapterIndexContext} from "../../../../context/SelectedChapterIndexContext";
import { useEffect, useState,useContext } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CirclePlay, ListTree, Video, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { getDisplayTitle, sanitizeSubTopic } from "@/lib/titleSanitizer";
import { courseProgress } from "../../../../lib/learning/progress.mjs";
import WorkspaceNavbar from "../../../workspace/_components/WorkspaceNavbar";
import { onCourseEnroll } from "@/lib/dashboardEvents";

const videos = chapter => Array.isArray(chapter?.youtubeVideo) ? chapter.youtubeVideo.filter(v => v?.videoId) : [];
const topics = chapter => Array.isArray(chapter?.courseData?.topics) ? chapter.courseData.topics : [];

export default function Roadmap() {
  const {courseId:routeCourseId}=useParams();
  const file=useContext(SelectedChapterIndexContext)?.fileCourse;
  const courseId=file?"python":routeCourseId;
  const [loaded,setData] = useState(null);
  const data=file?.info??loaded;
  const [error,setError] = useState("");
  const [version,setVersion] = useState(0);
  const [saving,setSaving] = useState(false);
  const path = "/course/" + encodeURIComponent(courseId);

  useEffect(() => {
    if(file)return;
    const controller = new AbortController();
    async function load() {
      setError("");
      try {
        const result = await fetch("/api/enroll-course?courseId=" + encodeURIComponent(courseId),
          { signal: controller.signal, cache:"no-store" });
        const json = await result.json();
        if (!result.ok || !json.data?.courses) throw new Error("Course unavailable");
        if (!controller.signal.aborted) setData(json.data);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load this roadmap. Check your connection and try again.");
      }
    }
    load();
    const restore = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange",restore);
    return () => { controller.abort(); document.removeEventListener("visibilitychange",restore); };
  }, [courseId,version,!!file]);

  async function enroll() {
    setSaving(true);
    try {
      const result = await fetch("/api/enroll-course",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({courseId})});
      if (!result.ok) throw new Error();
      onCourseEnroll();
      setVersion(v=>v+1);
    } catch { setError("Enrollment failed. Please try again."); }
    finally { setSaving(false); }
  }

  const course = data?.courses;
  const enrollment = data?.enrollCourse;
  const {chapters,total,done,next,percent} = courseProgress(course,enrollment);
  const resumeChapter = file ? chapters.findIndex(ch=>topics(ch).some(t=>file.resume.endsWith("/"+t.id))) : -1;
  const nextIndex = resumeChapter>=0 ? resumeChapter : Math.max(0,next);
  const link = file?.link ?? (i => path + "?chapter=" + i);
  const videoCount = chapters.reduce((n,c)=>n+videos(c).length,0);
  return <div className="min-h-dvh bg-background">
    <WorkspaceNavbar />
    <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-9 [overflow-wrap:anywhere]">
      <Link href="/workspace/my-learning" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4"/> My learning
      </Link>
      {error ? <Card className="space-y-4 p-8 text-center"><p role="alert">{error}</p>
        <Button onClick={()=>setVersion(v=>v+1)}>Retry</Button></Card> :
      !course ? <p role="status" className="flex items-center gap-2 py-10"><Loader2 className="size-5 animate-spin"/>Loading roadmap…</p> :
      <>
        <section className="lesson-grid grid gap-7 rounded-3xl bg-[#092e29] p-6 text-white sm:p-9 lg:grid-cols-[1fr_310px] lg:items-center">
          <div className="min-w-0 space-y-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-200"><ListTree className="size-4" />Course roadmap</p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{course.name}</h1>
            {course.description && <p className="max-w-xl text-sm leading-6 text-emerald-50/90">{course.description}</p>}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-2"><BookOpen className="size-4" />{total} chapters</span>
              <span className="inline-flex items-center gap-2">{file ? "Python · Monaco labs" : chapters[0]?.v3 ? "Interactive course" : course.cid==="html-studio" ? <>{total} Monaco labs</> : <><Video className="size-4" />{videoCount} videos</>}</span>
              {course.level && <span>{course.level}</span>}
            </div>
          </div>
          <div className="space-y-4 rounded-2xl bg-card p-5 text-card-foreground">
            <div className="flex items-center justify-between gap-3 text-sm font-semibold">Your progress<strong className="text-xl text-primary">{percent}%</strong></div>
            <Progress value={percent} aria-label="Course progress" className="h-2" />
            <p className="text-sm text-muted-foreground">{done.size} of {total} chapters complete</p>
            {chapters.length > 0 && (enrollment ?
              <Button className="w-full" asChild><Link href={file ? file.resume : chapters[0]?.v3 ? path : link(nextIndex)}>
                {next < 0 ? "Review course" : done.size || file?.visited ? "Resume course" : "Start course"} <ArrowRight />
              </Link></Button> :
              <Button disabled={saving||file?.busy} className="w-full" onClick={file?.enroll??enroll}>{saving ? "Enrolling…" : "Enroll to start"}</Button>)}
          </div>
        </section>
        <section className="mx-auto max-w-4xl space-y-4 pb-12">
          <h2 className="mt-9 text-xl font-semibold tracking-tight">{course.cid==="html-studio" ? "Your path · Setup to final project" : "Chapter outline"}</h2>
          {!chapters.length ? <Card className="p-6">This course has no published lessons yet.</Card> :
          <Accordion type="multiple" defaultValue={[String(nextIndex)]} className="space-y-3">
            {chapters.map((chapter,i)=>{
              const complete = done.has(i);
              const current = i === nextIndex && !complete;
              const title = chapter?.chapterName || chapter?.courseData?.chapterName || getDisplayTitle(chapter,i);
              return <AccordionItem key={i} value={String(i)}
                className={"rounded-2xl border bg-card px-4 last:border-b sm:px-6 " + (current ? "border-primary/50 shadow-sm" : "")}>
                <AccordionTrigger className="items-center gap-3 py-5 text-left hover:no-underline">
                  <span className={"grid size-9 shrink-0 place-items-center rounded-full " +
                    (complete ? "bg-primary/10 text-primary" : current ? "bg-primary text-primary-foreground" : "bg-muted")}>
                    {complete ? <CheckCircle2 className="size-5"/> : i+1}
                  </span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-base font-semibold">{title}</span>
                    <span className="block text-xs font-normal text-muted-foreground">
                      {file ? chapter.levelTitle+" · "+topics(chapter).length+" sections" : chapter.v3 ? chapter.levelTitle+" · "+topics(chapter).length+" lessons" : chapter.lab ? chapter.stage+" · Coding lab" : topics(chapter).length+" topics · "+videos(chapter).length+" videos"} · {complete ? "Completed" : current ? "Up next" : "Not started"}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pb-5 sm:pl-12">
                  <ol className="space-y-3 border-l pl-4 text-muted-foreground">
                    {topics(chapter).map((topic,j)=>{
                      const text = sanitizeSubTopic(topic?.topic || topic?.name || "") || "Topic " + (j+1);
                      return <li key={j}>{enrollment ?
                        <Link className="flex items-center gap-2 hover:text-primary hover:underline" href={file?link(i,j):link(i)+"&topic="+j}>
                          {topic.done?<CheckCircle2 className="size-4 shrink-0 text-primary"/>:<CirclePlay className="size-4 shrink-0" />}{text}
                        </Link> : text}</li>;
                    })}
                  </ol>
                  {enrollment && <Button variant={current?"default":"outline"} asChild>
                    <Link href={link(i)} aria-label={(complete?"Review chapter: ":"Open chapter: ")+title}>
                      {complete?"Review chapter":"Open chapter"} <ArrowRight/>
                    </Link>
                  </Button>}
                </AccordionContent>
              </AccordionItem>;
            })}
          </Accordion>}
          {file?.content}
        </section>
      </>}
    </main>
  </div>;
}
