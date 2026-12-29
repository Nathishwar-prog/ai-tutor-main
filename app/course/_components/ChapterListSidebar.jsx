"use client";

import React, { useContext, useMemo } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../../@/components/ui/accordion";
import { courseProgress } from "../../../lib/learning/progress.mjs";
import { SelectedChapterIndexContext } from "../../../context/SelectedChapterIndexContext";
import { getDisplayTitle, sanitizeSubTopic } from "../../../@/lib/titleSanitizer";
import { CheckCircle2, Circle, BookOpen, Layers } from "lucide-react";

function getChapterSubTopics(chapter) {
  if (Array.isArray(chapter?.courseData?.topics) && chapter.courseData.topics.length) return chapter.courseData.topics;
  if (chapter?.subTopics && Array.isArray(chapter.subTopics) && chapter.subTopics.length > 0) {
    return chapter.subTopics;
  }

  const courseDataTopics = chapter?.courseData?.topics;
  if (courseDataTopics && Array.isArray(courseDataTopics)) {
    return courseDataTopics;
  }

  return [];
}

function ChapterListSidebar({ courseInfo }) {
  const enrollCourse = courseInfo?.enrollCourse;
  const list = React.useRef(null);
  const courseContent = courseInfo?.courses?.courseContent;
  const { selectedChapterIndex, setSelectedChapterIndex,fileCourse } = useContext(
    SelectedChapterIndexContext
  );
  React.useEffect(() => {
    if(!fileCourse?.id)return;
    const active = list.current?.querySelector('[aria-current="page"]');
    if(active)active.scrollIntoView({block:"nearest"});
  },[fileCourse?.id]);
  const {done,percent:progressPercent} = courseProgress(courseInfo.courses,enrollCourse);
  const completedChapter = [...done];

  const chaptersWithData = useMemo(() => {
    if (!courseContent || !Array.isArray(courseContent)) return [];

    return courseContent
      .map((chapter, index) => {
        const orderIndex = chapter?.orderIndex ?? index;
        return {
          ...chapter,
          uniqueKey: chapter?.chapterId || `chapter-${index}`,
          displayIndex: orderIndex,
          normalizedTitle: chapter?.chapterName || chapter?.courseData?.chapterName || getDisplayTitle(chapter,index),
          chapterSubTopics: getChapterSubTopics(chapter),
          originalIndex: index
        };
      })
      .sort((a, b) => a.displayIndex - b.displayIndex);
  }, [courseContent]);



  return (
    <div className="flex flex-col h-full bg-card/40">
      {/* Progress Header */}
      <div className="p-4 border-b border-border/70 bg-card">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" />
            Course progress
          </span>
          <span className="text-xs font-bold text-primary">
            {progressPercent}%
          </span>
        </div>
        <div role="progressbar" aria-label="Course completion" aria-valuenow={progressPercent} className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-500 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <span>{completedChapter.length} of {chaptersWithData.length} completed</span>
          <span>{chaptersWithData.length - completedChapter.length} remaining</span>
        </div>
      </div>

      {/* Chapter List */}
      <div ref={list} className="flex-1 overflow-y-auto p-3 space-y-1">
        <Accordion type="single" collapsible defaultValue={chaptersWithData[selectedChapterIndex]?.uniqueKey}>
          {chaptersWithData.map((chapter) => {
            const { uniqueKey, originalIndex, normalizedTitle, chapterSubTopics } = chapter;
            const isSelected = selectedChapterIndex === originalIndex;
            const isCompleted = completedChapter.includes(originalIndex);

            return (
              <AccordionItem
                value={uniqueKey}
                key={uniqueKey}
                className="border-none mb-1.5"
              >
                <div
                  className={`rounded-lg border transition-all text-left overflow-hidden ${
                    isSelected
                      ? "bg-primary/10 border-primary/40 shadow-sm"
                      : "bg-card hover:bg-accent/40 border-border/60"
                  }`}
                >
                  <AccordionTrigger
                    aria-current={isSelected ? "step" : undefined} className="px-3 py-3 hover:no-underline text-sm"
                    onClick={fileCourse?undefined:() => setSelectedChapterIndex(originalIndex)}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                      ) : (
                        <div
                          className={`h-4 w-4 rounded-full border flex items-center justify-center text-[10px] font-semibold flex-shrink-0 ${
                            isSelected
                              ? "border-primary text-primary bg-primary/10"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {originalIndex + 1}
                        </div>
                      )}
                      <span
                        className={`font-medium [overflow-wrap:anywhere] text-left ${
                          isSelected ? "text-primary font-semibold" : "text-foreground"
                        }`}
                      >
                        {normalizedTitle}
                      </span>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="px-3 pb-3 pt-0">
                    <div className="pl-6 border-l border-border/70 ml-2 space-y-1.5 mt-1">
                      {chapterSubTopics.length > 0 ? (
                        chapterSubTopics.map((topic, topicIndex) => {
                          const rawText =
                            typeof topic === "string"
                              ? topic
                              : topic?.topic || topic?.name || "";
                          const topicText = sanitizeSubTopic(rawText);

                          if (!topicText) return null;

                          return (
                            <button aria-current={fileCourse && fileCourse.id===topic?.id?"page":undefined} key={`${uniqueKey}-topic-${topicIndex}`}
                              onClick={() => setSelectedChapterIndex(originalIndex, topicIndex)}
                              className="aria-[current=page]:font-semibold aria-[current=page]:text-primary w-full text-sm text-muted-foreground hover:text-foreground py-2 px-2 rounded-md hover:bg-muted/40 transition-colors cursor-pointer flex items-center gap-2"
                            >
                              {topic?.done?<CheckCircle2 className="size-3 shrink-0 text-primary"/>:<span className="h-1 w-1 rounded-full bg-border flex-shrink-0" />}
                              <span className="text-left [overflow-wrap:anywhere]">{topicText}</span>
                            </button>
                          );
                        })
                      ) : (
                        <p className="text-xs text-muted-foreground py-1">
                          Core conceptual overview
                        </p>
                      )}
                    </div>
                  </AccordionContent>
                </div>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </div>
  );
}

export default ChapterListSidebar;
