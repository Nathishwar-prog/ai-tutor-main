import React, { useContext, useMemo, useState, useRef, useEffect, useCallback } from "react";
import { SelectedChapterIndexContext } from "../../../context/SelectedChapterIndexContext";
import YouTube from "react-youtube";
import { Button } from "../../../@/components/ui/button";
import { CheckCircle, Loader2Icon, X, ArrowRight, ExternalLink, Play } from "lucide-react";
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

function ChapterContent({ courseInfo, refreshData }) {
    const { courseId } = useParams();
    const router = useRouter();
    const enrollCourse = courseInfo?.enrollCourse;
    const courseContent = courseInfo?.courses?.courseContent;
    const { selectedChapterIndex, setSelectedChapterIndex } = useContext(SelectedChapterIndexContext);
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
        return videos.slice(0, 2);
    }, [currentChapter]);

    const topics = useMemo(() => {
        return currentChapter?.courseData?.topics || [];
    }, [currentChapter]);

    const chapterName = useMemo(() => {
        return normalizeChapterTitle(currentChapter, selectedChapterIndex);
    }, [currentChapter, selectedChapterIndex]);

    let completedChapter = enrollCourse?.completedChapters ?? [];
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

    const markChapterCompleted = async () => {
        setLoading(true);
        hasCompletedRef.current = true;
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        completedChapter.push(selectedChapterIndex);
        const result = await axios.put('/api/enroll-course', {
            courseId: courseId,
            completedChapter: completedChapter,
            chapterName: chapterName
        });

        console.log(result);
        refreshData();

        onChapterComplete();
        toast.success('Chapter Marked Completed!');
        setLoading(false);
        setShowConfidence(true);
    };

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

    const markInCompletedChapter = async () => {
        setLoading(true);
        const completeChap = completedChapter.filter(item => item != selectedChapterIndex);
        const result = await axios.put('/api/enroll-course', {
            courseId: courseId,
            completedChapter: completeChap
        });

        console.log(result);
        refreshData();
        onChapterComplete();
        toast.success('Chapter Marked InCompleted!');
        setLoading(false);
    };

    const readingTime = useMemo(() => {
        if (!topics || topics.length === 0) return 0;
        const totalWords = topics.reduce((acc, topic) => acc + (topic?.content?.split(' ').length || 0), 0);
        return Math.ceil(totalWords / 200);
    }, [topics]);

    if (!currentChapter) {
        return (
            <div className="p-10 min-h-full flex items-center justify-center">
                <p className="text-muted-foreground">Select a chapter to view content</p>
            </div>
        );
    }

    return (
        <div className='p-10 min-h-full'>
            <div className='flex justify-between items-center'>
                <h2 className='font-bold text-2xl'>
                    {selectedChapterIndex + 1}. {chapterName}
                </h2>
                {!completedChapter?.includes(selectedChapterIndex) ? (
                    <Button onClick={() => markChapterCompleted()} disabled={loading}>
                        {loading ? <Loader2Icon className='animate-spin' /> : <CheckCircle />}
                        Mark as Completed
                    </Button>
                ) : (
                    <Button variant={'outline'} onClick={markInCompletedChapter} disabled={loading}>
                        {loading ? <Loader2Icon className='animate-spin' /> : <X />} Mark Incomplete
                    </Button>
                )}
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2 mb-6">
                <span>~{readingTime} min read</span>
                {videoData.length > 0 && (
                    <span className="ml-2">{videoData.length} video{videoData.length !== 1 ? 's' : ''} available</span>
                )}
            </div>

            {videoData.length > 0 && (
                <>
                    <h2 className='my-2 font-bold text-lg'>Related Videos</h2>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
                        {videoData.map((video, index) => (
                            <div key={`${chapterId}-video-${video?.videoId || index}`} className="video-container">
                                {video?.videoId ? (
                                    <div className="video-responsive">
                                        <YouTube
                                            videoId={video.videoId}
                                            opts={{
                                                height: '100%',
                                                width: '100%',
                                                playerVars: {
                                                    autoplay: 0,
                                                },
                                            }}
                                            className="absolute top-0 left-0 w-full h-full"
                                        />
                                    </div>
                                ) : video?.thumbnail ? (
                                    <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                                        <img 
                                            src={video.thumbnail} 
                                            alt={video.title || 'Video thumbnail'}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                            <Play className="w-12 h-12 text-white" />
                                        </div>
                                    </div>
                                ) : null}
                                {video?.title && (
                                    <div className="mt-2 flex items-start justify-between gap-2">
                                        <p className="text-sm font-medium line-clamp-2">{video.title}</p>
                                        {video?.videoUrl && (
                                            <a 
                                                href={video.videoUrl} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex-shrink-0 text-muted-foreground hover:text-primary"
                                            >
                                                <ExternalLink className="w-4 h-4" />
                                            </a>
                                        )}
                                    </div>
                                )}
                                {video?.channelTitle && (
                                    <p className="text-xs text-muted-foreground mt-1">{video.channelTitle}</p>
                                )}
                            </div>
                        ))}
                    </div>
                </>
            )}

            <div className='mt-7'>
                {topics.length > 0 ? (
                    topics.map((topic, index) => (
                        <div key={`${chapterId}-topic-${index}`} className='mt-10 p-5 bg-secondary rounded-2xl'>
                            <h2 className='font-bold text-2xl text-primary'>
                                {index + 1}. {topic?.topic}
                            </h2>
                            <div id={`chapter-content-${chapterId}-${index}`}
                                className='prose prose-emerald dark:prose-invert max-w-none'
                                dangerouslySetInnerHTML={{ __html: topic?.content }}
                                style={{ lineHeight: '2.1' }}
                            />
                            <CodeEnhancer containerId={`chapter-content-${chapterId}-${index}`} />
                        </div>
                    ))
                ) : (
                    <div className="mt-10 p-5 bg-secondary rounded-2xl text-center">
                        <p className="text-muted-foreground">Content is being generated. Please refresh in a moment.</p>
                    </div>
                )}
            </div>

            <div className="flex justify-end mt-10">
                {courseContent && selectedChapterIndex < courseContent.length - 1 && (
                    <Button
                        onClick={handleNextChapterClick}
                        disabled={isCheckingGate}
                        className="gap-2"
                    >
                        {isCheckingGate ? (
                            <Loader2Icon className="h-4 w-4 animate-spin" />
                        ) : (
                            <>Next Chapter <ArrowRight className="h-4 w-4" /></>
                        )}
                    </Button>
                )}
            </div>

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
