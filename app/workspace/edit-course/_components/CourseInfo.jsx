"use client";

import { BookOpen, Clock, PlayCircle, Settings, TrendingUp, Sparkles, Eye, ArrowRight, X } from "lucide-react";
import React, { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import GenerationExperience from "../../_components/GenerationExperience";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { invalidateDashboard } from "@/lib/dashboardEvents";

function CourseInfo({ course, viewCourse }) {
    const courseLayout = course?.courseJson?.course;
    const [loading, setLoading] = useState(false);
    const [progressMessage, setProgressMessage] = useState("");
    const [progress, setProgress] = useState(0);
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);
    const [generationComplete, setGenerationComplete] = useState(false);
    const router = useRouter();
    const abortControllerRef = useRef(null);
    const toastIdRef = useRef(null);

    const GenerateCourseContent = useCallback(async () => {
        if (loading) return;
        
        setLoading(true);
        setProgressMessage("Initializing...");
        setProgress(0);

        toastIdRef.current = toast.loading("Starting course generation...", {
            duration: Infinity,
        });

        try {
            abortControllerRef.current = new AbortController();

            const response = await fetch('/api/generate-course-content', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    courseJson: courseLayout,
                    courseTitle: course?.name,
                    courseId: course?.cid
                }),
                signal: abortControllerRef.current.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error('No response body');
            }

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));
                            handleProgressEvent(data);
                        } catch (e) {
                            console.error('Failed to parse SSE data:', e);
                        }
                    }
                }
            }

            if (buffer.startsWith('data: ')) {
                try {
                    const data = JSON.parse(buffer.slice(6));
                    handleProgressEvent(data);
                } catch (e) {}
            }

        } catch (e) {
            if (e.name === 'AbortError') {
                toast.dismiss(toastIdRef.current);
                toast.info("Generation cancelled");
            } else {
                console.error('Generation error:', e);
                toast.dismiss(toastIdRef.current);
                toast.error("Server error. Please try again!");
            }
            setLoading(false);
            setProgressMessage("");
            setProgress(0);
        }
    }, [course, courseLayout, loading, router]);

    const handleProgressEvent = (event) => {
        const { type, message, data } = event;

        switch (type) {
            case 'progress':
                setProgressMessage(message);
                if (data?.progress) {
                    setProgress(data.progress);
                }
                toast.loading(message, {
                    id: toastIdRef.current,
                    duration: Infinity,
                });
                break;

            case 'warning':
                toast.warning(message, { duration: 3000 });
                break;

            case 'error':
                toast.dismiss(toastIdRef.current);
                toast.error(message, { duration: 5000 });
                setLoading(false);
                setProgressMessage("");
                setProgress(0);
                break;

            case 'done':
                console.log('[CourseInfo] Done event received, showing success dialog');
                toast.dismiss(toastIdRef.current);
                toast.success(message, { duration: 4000 });
                setLoading(false);
                setProgressMessage("");
                setProgress(0);
                setGenerationComplete(true);
                setShowSuccessDialog(true);
                break;

            default:
                break;
        }
    };

    const cancelGeneration = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setLoading(false);
        setProgressMessage("");
        setProgress(0);
    }, []);

    const hasContent = course?.courseContent && 
        (Array.isArray(course?.courseContent) ? course?.courseContent?.length > 0 : Object.keys(course?.courseContent).length > 0);

    const showGenerateSection = !viewCourse && !hasContent && !generationComplete;

    return (
        <div className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
            <div className="flex flex-col-reverse lg:flex-row gap-6 lg:items-start justify-between">
                <div className="flex flex-col gap-4 flex-1 min-w-0">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="subtle" className="text-primary font-semibold">
                                Curriculum Studio
                            </Badge>
                            {course?.level && (
                                <Badge variant="outline" className="text-xs capitalize">
                                    {course.level}
                                </Badge>
                            )}
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                            {courseLayout?.name || course?.name}
                        </h1>
                        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                            {courseLayout?.description}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-muted/30">
                            <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                                <Clock className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">Estimated</span>
                                <span className="text-sm font-semibold text-foreground">3 Hours</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-muted/30">
                            <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                                <BookOpen className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">Modules</span>
                                <span className="text-sm font-semibold text-foreground">{courseLayout?.noOfChapters || 0} Chapters</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60 bg-muted/30">
                            <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                                <TrendingUp className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">Proficiency</span>
                                <span className="text-sm font-semibold text-foreground capitalize">{course?.level || "Beginner"}</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-2">
                        {showGenerateSection ? (
                            <div className="flex flex-col gap-4">
                                {loading && (
                                    <GenerationExperience 
                                        progress={progress} 
                                        progressMessage={progressMessage} 
                                        isVisible={loading} 
                                    />
                                )}
                                
                                <div className="flex items-center gap-3">
                                    <Button
                                        onClick={GenerateCourseContent}
                                        disabled={loading}
                                        className="gap-2 shadow-sm"
                                    >
                                        {loading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                Generating Curriculum...
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles className="h-4 w-4 text-emerald-100" />
                                                Generate AI Content
                                            </>
                                        )}
                                    </Button>
                                    {loading && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={cancelGeneration}
                                            className="text-destructive border-destructive/30 hover:bg-destructive/10"
                                        >
                                            <X className="h-4 w-4 mr-1" /> Cancel
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ) : generationComplete ? (
                            <div className="flex items-center justify-between p-3.5 rounded-lg border border-primary/20 bg-primary/5">
                                <div className="flex items-center gap-2.5 text-primary text-sm font-medium">
                                    <Sparkles className="h-4 w-4 flex-shrink-0" />
                                    <span>Course content ready for interactive learning</span>
                                </div>
                                <Link href={'/course/' + course?.cid}>
                                    <Button size="sm" className="gap-1.5">
                                        Open Player <ArrowRight className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                            </div>
                        ) : (
                            <Link href={'/course/' + course?.cid}>
                                <Button className="gap-2 shadow-sm">
                                    <PlayCircle className="h-4 w-4" />
                                    {hasContent ? 'Start Interactive Course' : 'Continue Learning'}
                                </Button>
                            </Link>
                        )}
                    </div>
                </div>

                {course?.bannerImageUrl && (
                    <div className="w-full lg:w-[320px] flex-shrink-0">
                        <div className="relative aspect-video rounded-lg overflow-hidden border border-border/70 shadow-sm bg-muted">
                            <Image
                                src={course.bannerImageUrl}
                                alt="Course Banner"
                                fill
                                sizes="(max-width: 1024px) 100vw, 320px"
                                className="object-cover"
                            />
                        </div>
                    </div>
                )}
            </div>

            <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
                <DialogContent className="sm:max-w-md border-border/70" showCloseButton={false}>
                    <DialogHeader className="text-center pt-2">
                        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                            <Sparkles className="h-7 w-7" />
                        </div>
                        <DialogTitle className="text-xl font-bold text-foreground">
                            Curriculum Generated!
                        </DialogTitle>
                        <DialogDescription className="text-sm text-muted-foreground mt-2 space-y-3">
                            <span className="block leading-relaxed">
                                Your personalized AI learning materials, practice concepts, and interactive syllabus have been compiled.
                            </span>
                            <span className="block text-foreground/90 font-medium text-xs bg-muted/40 p-3 rounded-lg border border-border/50 text-left">
                                “KnowGrow adapts as you learn. We’ll dynamically calibrate quizzes and concept reviews based on your comprehension rate.”
                            </span>
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex flex-col sm:flex-row gap-2.5 mt-5">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowSuccessDialog(false);
                                window.location.reload();
                            }}
                            className="flex-1"
                        >
                            <Eye className="mr-2 h-4 w-4" />
                            Review Chapters
                        </Button>
                        <Button
                            onClick={() => {
                                setShowSuccessDialog(false);
                                invalidateDashboard();
                                router.push('/workspace');
                            }}
                            className="flex-1"
                        >
                            Back to Dashboard
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default CourseInfo;
