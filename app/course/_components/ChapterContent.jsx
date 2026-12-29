"use client";

import React, { useContext, useMemo, useState, useRef, useEffect, useCallback } from "react";
import { SelectedChapterIndexContext } from "../../../context/SelectedChapterIndexContext";
import YouTube from "react-youtube";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import {
    CheckCircle2,
    Loader2,
    X,
    ArrowRight,
    ArrowLeft,
    ExternalLink,
    Play,
    Clock,
    Video as VideoIcon,
    BookOpen,
    Sparkles
} from "lucide-react";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import CodeEnhancer from "./CodeEnhancer";
import { onChapterComplete } from "../../../@/lib/dashboardEvents";
import { ConfidenceCapture } from "../../../@/components/ConfidenceCapture";
import { useRecommendationGate, RecommendationGateDialog } from "../../../@/components/RecommendationGate";

const CHAPTER_TIMEOUT_MS = 30 * 60 * 1000;
const MIN_TIME_FOR_ABANDON_MS = 10 * 1000;

function normalizeChapterTitle(chapter, fallbackIndex) {
    const rawTitle = chapter?.chapterName ||
                     chapter?.courseData?.chapterName ||
                     chapter?.rawChapterName ||
                     '';

    const cleaned = rawTitle
        .replace(/^chapter\s*\d+\s*[:\-–]\s*/i, '')
        .replace(/^\d+\.\s*/, '')
        .trim();

    return cleaned || `Chapter ${fallbackIndex + 1}`;
}

function LessonPlayer({ videos }) {
    const [active, setActive] = useState(0);
    const video = videos[active] ?? videos[0];
    return (
        <section aria-label="Lesson videos" className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <YouTube
                key={video.videoId}
                videoId={video.videoId}
                title={video.title || "Lesson video"}
                className="aspect-video bg-black"
                opts={{ height: "100%", width: "100%" }}
            />
            <div className="flex items-center justify-between gap-3 p-4">
                <div>
                    <h2 className="font-semibold">{video.title || "Lesson video"}</h2>
                    <p className="text-sm text-muted-foreground">{video.channelTitle}</p>
                </div>
                <Button asChild variant="outline" size="icon">
                    <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                       target="_blank" rel="noopener noreferrer" aria-label="Open on YouTube"><ExternalLink /></a>
                </Button>
            </div>
            {videos.length > 1 && (
                <div className="flex flex-wrap gap-2 px-4 pb-4">
                    {videos.map((item, i) => (
                        <Button key={item.videoId} size="sm" title={item.title}
                            variant={i === active ? "secondary" : "ghost"}
                            aria-pressed={i === active} onClick={() => setActive(i)}>
                            <Play /> Video {i + 1}
                        </Button>
                    ))}
                </div>
            )}
        </section>
    );
}

function ChapterContent({ courseInfo, onProgress }) {
    const { courseId } = useParams();
    const router = useRouter();
    const enrollCourse = courseInfo?.enrollCourse;
    const courseContent = courseInfo?.courses?.courseContent;
    const { selectedChapterIndex, setSelectedChapterIndex,fileCourse:file } = useContext(SelectedChapterIndexContext);
    const [simplifiedMode, setSimplifiedMode] = useState(false);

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

    const currentChapter = useMemo(() => {
        if (!courseContent || !Array.isArray(courseContent)) return null;
        return courseContent[selectedChapterIndex] || null;
    }, [courseContent, selectedChapterIndex]);

    const chapterId = useMemo(() => {
        return currentChapter?.chapterId || `chapter-${selectedChapterIndex}`;
    }, [currentChapter, selectedChapterIndex]);

    const videoData = useMemo(() => {
        const videos = currentChapter?.youtubeVideo || [];
        return Array.isArray(videos) ? videos.filter(video => video?.videoId) : [];
    }, [currentChapter]);

    const topics = useMemo(() => {
        if(file)return [{topic:file.page.title}];
        return currentChapter?.courseData?.topics || [];
    }, [currentChapter,file]);

    const chapterName = useMemo(() => {
        return normalizeChapterTitle(currentChapter, selectedChapterIndex);
    }, [currentChapter, selectedChapterIndex]);

    let completedChapter = enrollCourse?.completedChapters ?? [];
    const isCompleted = file?file.completed:completedChapter.includes(selectedChapterIndex);
    const [loading, setLoading] = useState(false);
    const [showConfidence, setShowConfidence] = useState(false);
    const chapterStartTime = useRef(Date.now());
    const timeoutRef = useRef(null);
    const hasCompletedRef = useRef(false);
    const previousChapterRef = useRef(selectedChapterIndex);

    const sendAbandonedOutcome = useCallback(async (refId) => {
        const timeSpent = Date.now() - chapterStartTime.current;
        if (timeSpent < MIN_TIME_FOR_ABANDON_MS) return;
        if (hasCompletedRef.current) return;

        try {
            await axios.post('/api/outcomes', {
                sourceType: 'LMS_CHAPTER',
                externalRefId: refId,
                outcomeType: 'ABANDONED',
                attempts: 1,
            });
        } catch (error) {
            console.error('Failed to send abandoned outcome:', error);
        }
    }, []);

    useEffect(() => {
        if (file) return;
        chapterStartTime.current = Date.now();
        hasCompletedRef.current = completedChapter?.includes(selectedChapterIndex);

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            if (!hasCompletedRef.current) {
                sendAbandonedOutcome(chapterId);
            }
        }, CHAPTER_TIMEOUT_MS);

        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [selectedChapterIndex, chapterId, sendAbandonedOutcome]);

    useEffect(() => {
        if (file) return;
        if (previousChapterRef.current !== selectedChapterIndex) {
            const prevChapterId = `chapter-${previousChapterRef.current}`;
            const wasCompleted = completedChapter?.includes(previousChapterRef.current);

            if (!wasCompleted && !hasCompletedRef.current) {
                sendAbandonedOutcome(prevChapterId);
            }

            previousChapterRef.current = selectedChapterIndex;
            hasCompletedRef.current = completedChapter?.includes(selectedChapterIndex);
        }
    }, [selectedChapterIndex, completedChapter, sendAbandonedOutcome]);

    useEffect(() => {
        if (file) return;
        const handleBeforeUnload = () => {
            if (!hasCompletedRef.current) {
                navigator.sendBeacon('/api/outcomes', JSON.stringify({
                    sourceType: 'LMS_CHAPTER',
                    externalRefId: chapterId,
                    outcomeType: 'ABANDONED',
                    attempts: 1,
                }));
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [chapterId]);

    const handleConfidenceSubmit = async (payload) => {
        try {
            await axios.post('/api/confidence', payload);
        } catch (error) {
            console.error('Failed to submit confidence:', error);
        }
    };

    const navigateToNextChapter = useCallback((targetIndex) => {
        setSelectedChapterIndex(targetIndex);
        setSimplifiedMode(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [setSelectedChapterIndex]);

    const handleNextChapterClick = useCallback(() => {
        const nextIndex = selectedChapterIndex + 1;
        const nextChapterId = courseContent?.[nextIndex]?.chapterId || `chapter-${nextIndex}`;

        checkGate({
            context: 'CHAPTER_NAVIGATION',
            currentContentId: chapterId,
            targetContentId: nextChapterId,
            onAllow: () => navigateToNextChapter(nextIndex),
            onRevise: (topics) => {
                router.push(`/workspace/resources?revision=true&topics=${encodeURIComponent(JSON.stringify(topics))}`);
            },
            onSimplify: () => {
                setSimplifiedMode(true);
            },
        });
    }, [selectedChapterIndex, courseContent, chapterId, checkGate, navigateToNextChapter, router]);

    const saveProgress = async () => {
        const next = isCompleted
            ? completedChapter.filter(i => i !== selectedChapterIndex)
            : [...completedChapter, selectedChapterIndex];
        setLoading(true);
        try {
            await axios.put("/api/enroll-course", {
                courseId, completedChapter: next, chapterName: isCompleted ? undefined : chapterName
            });
        } catch {
            toast.error("Could not save your progress. Please try again.");
            return;
        } finally {
            setLoading(false);
        }
        hasCompletedRef.current = !isCompleted;
        if (!isCompleted) {
            clearTimeout(timeoutRef.current);
            setShowConfidence(true);
        }
        onProgress(next);
        onChapterComplete();
        toast.success(isCompleted ? "Chapter marked incomplete" : "Chapter completed");
    };

    const readingTime = useMemo(() => {
        if (!topics || topics.length === 0) return 0;
        const totalWords = topics.reduce((acc, topic) => acc + (topic?.content?.split(' ').length || 0), 0);
        return Math.ceil(totalWords / 200);
    }, [topics]);

    if (!currentChapter) {
        return (
            <div className="p-12 min-h-[60vh] flex flex-col items-center justify-center text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <h3 className="text-base font-semibold text-foreground">Lessons unavailable</h3>
                <p className="text-xs text-muted-foreground mt-1">This course has no published chapters yet.</p>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto [overflow-wrap:anywhere] px-4 sm:px-8 pt-5 sm:pt-8 pb-20 space-y-8">
            {/* Chapter Header Banner */}
            <div className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="subtle" className="text-primary font-semibold text-[11px]">
                                Chapter {selectedChapterIndex + 1} of {courseContent?.length || 1}
                            </Badge>
                            {isCompleted && (
                                <Badge variant="outline" className="text-primary border-emerald-500/30 bg-emerald-500/10 text-[11px] gap-1">
                                    <CheckCircle2 className="h-3 w-3" /> Completed
                                </Badge>
                            )}
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                            {chapterName}
                        </h1>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1">
                            <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5 text-primary" />
                                {file?file.page.minutes+" min · "+file.page.kind+" · "+enrollCourse.xp+" XP":"~"+readingTime+" min read"}
                            </span>
                            {videoData.length > 0 && (
                                <span className="flex items-center gap-1">
                                    <VideoIcon className="h-3.5 w-3.5 text-primary" />
                                    {videoData.length} video{videoData.length !== 1 ? 's' : ''}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        {!isCompleted ? (
                            <Button
                                onClick={file?file.finish:saveProgress}
                                disabled={loading||file?.busy}
                                className="gap-2 shadow-sm"
                            >
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <CheckCircle2 className="h-4 w-4" />
                                )}
                                Mark Completed
                            </Button>
                        ) : file ? null : (
                            <Button
                                variant="outline"
                                onClick={saveProgress}
                                disabled={loading}
                                className="gap-2"
                            >
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <X className="h-4 w-4" />
                                )}
                                Mark Incomplete
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            {videoData.length > 0 && <LessonPlayer key={chapterId} videos={videoData} />}

            {/* Structured Concept Topics */}
            <div className="space-y-6">
                {topics.length > 0 ? (
                    topics.map((topic, index) => (
                        <div
                            data-topic={file?file.topicIndex:index} key={`${chapterId}-topic-${index}`}
                            className="rounded-xl border border-border/70 bg-card p-4 sm:p-8 shadow-sm space-y-4"
                        >
                            <div className="flex items-center gap-3 border-b border-border/60 pb-3">
                                <div className="h-7 w-7 rounded-md bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                                    {file?file.topicIndex+1:index + 1}
                                </div>
                                <h3 className="font-bold text-lg sm:text-xl text-foreground tracking-tight">
                                    {topic?.topic}
                                </h3>
                            </div>

                            {file ? <div className="space-y-6 text-sm leading-7 sm:text-base">{file.content}</div> : <>
                            <div
                                id={`chapter-content-${chapterId}-${index}`}
                                className="prose prose-emerald dark:prose-invert max-w-none text-sm sm:text-base leading-8 text-foreground/90 font-normal"
                                dangerouslySetInnerHTML={{ __html: topic?.content }}
                            />

                            <CodeEnhancer containerId={`chapter-content-${chapterId}-${index}`} /></>}
                        </div>
                    ))
                ) : (
                    <div className="rounded-xl border border-dashed border-border p-10 text-center bg-card/40">
                        <Sparkles className="h-8 w-8 text-primary mx-auto mb-2 opacity-50" />
                        <p className="text-sm font-medium text-foreground">Content is being formatted</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Please check back in a few seconds or trigger regeneration.</p>
                    </div>
                )}
            </div>

            {/* Bottom Chapter Navigation Bar */}
            <div className="flex flex-wrap gap-2 items-center justify-between pt-6 border-t border-border/70">
                {file || selectedChapterIndex > 0 ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            if(file)return router.push(file.previous);
                            setSelectedChapterIndex(selectedChapterIndex - 1);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="gap-2"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Previous
                    </Button>
                ) : (
                    <div />
                )}

                {(file?file.next:courseContent && selectedChapterIndex < courseContent.length - 1) && (
                    <Button
                        onClick={file?()=>router.push(file.next):handleNextChapterClick}
                        disabled={isCheckingGate}
                        className="gap-2 shadow-sm"
                    >
                        {isCheckingGate ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Checking...
                            </>
                        ) : (
                            <>
                                {file?"Next":"Next chapter"} <ArrowRight className="h-4 w-4" />
                            </>
                        )}
                    </Button>
                )}
            </div>

            {(file?!file.next:selectedChapterIndex === courseContent.length - 1) && (
                <div className="flex justify-end">
                    <Button variant="outline" onClick={() => router.push(file?"/course/python":"/course/"+encodeURIComponent(courseId)+"/roadmap")}>
                        View roadmap <ArrowRight />
                    </Button>
                </div>
            )}
            {/* Confidence & Gating Modals */}
            <ConfidenceCapture
                open={showConfidence}
                onOpenChange={setShowConfidence}
                onSubmit={handleConfidenceSubmit}
                sourceType="LMS_CHAPTER"
                externalRefId={chapterId}
                timeSpentSeconds={Math.floor((Date.now() - chapterStartTime.current) / 1000)}
                title="How confident do you feel about this chapter?"
            />

            <RecommendationGateDialog
                open={showGateDialog}
                onOpenChange={closeGate}
                gateResult={gateResult}
                onProceedAnyway={handleProceedAnyway}
                onRevise={handleRevise}
                onSimplify={handleSimplify}
            />
        </div>
    );
}

export default ChapterContent;
