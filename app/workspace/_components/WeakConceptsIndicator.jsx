'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, BookOpen, RefreshCw, ExternalLink, TrendingDown } from 'lucide-react';
import Link from 'next/link';
import axios from 'axios';

function WeakConceptsIndicator({ enrolledCourses = [] }) {
    const [weakConcepts, setWeakConcepts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchWeakConcepts = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get('/api/weak-concepts?limit=5');
            if (response.data?.success) {
                // Now receiving { weakConcepts: [], count: n } from API
                setWeakConcepts(response.data.data?.weakConcepts || []);
            }
        } catch (err) {
            console.error('Failed to fetch weak concepts:', err);
            setError('Failed to load');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWeakConcepts();
    }, []);

    const findChapterLink = (topicName) => {
        if (!enrolledCourses || enrolledCourses.length === 0) return null;

        for (const enrollment of enrolledCourses) {
            const course = enrollment?.courses;
            const courseContent = course?.courseContent;

            if (!courseContent) continue;

            const chapterIndex = courseContent.findIndex(chapter => {
                const chapterName = chapter?.chapterName || chapter?.title || '';
                const chapterTopic = chapter?.topic || '';
                return chapterName.toLowerCase().includes(topicName.toLowerCase()) ||
                    chapterTopic.toLowerCase().includes(topicName.toLowerCase()) ||
                    topicName.toLowerCase().includes(chapterName.toLowerCase());
            });

            if (chapterIndex !== -1) {
                return {
                    courseId: course?.cid,
                    chapterIndex,
                    courseName: course?.courseJson?.course?.title || course?.name || 'Course',
                    chapterName: courseContent[chapterIndex]?.chapterName || courseContent[chapterIndex]?.title
                };
            }
        }
        return null;
    };

    const getConfidenceColor = (score) => {
        if (score <= 30) return 'text-red-500 bg-red-50 dark:bg-red-950/30';
        if (score <= 50) return 'text-orange-500 bg-orange-50 dark:bg-orange-950/30';
        return 'text-amber-500 bg-amber-50 dark:bg-amber-950/30';
    };

    const getConfidenceLabel = (score) => {
        if (score <= 30) return 'Needs Review';
        if (score <= 50) return 'Weak';
        return 'Could Improve';
    };

    if (loading) {
        return (
            <Card className="mb-10">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <TrendingDown className="h-5 w-5 text-amber-500" />
                        <span className="bg-gradient-to-r from-amber-500 to-red-500 bg-clip-text text-transparent">
                            Areas to Strengthen
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                            <Skeleton key={i} className="h-16 w-full rounded-lg" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (error) {
        return (
            <Card className="mb-10">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <TrendingDown className="h-5 w-5 text-amber-500" />
                        <span className="bg-gradient-to-r from-amber-500 to-red-500 bg-clip-text text-transparent">
                            Areas to Strengthen
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center py-6 text-muted-foreground">
                        <Button variant="ghost" size="sm" onClick={fetchWeakConcepts} className="gap-2">
                            <RefreshCw className="h-4 w-4" />
                            Retry
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!weakConcepts || weakConcepts.length === 0) {
        return null;
    }

    return (
        <Card className="mb-10 border-amber-200 dark:border-amber-900/30">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <TrendingDown className="h-5 w-5 text-amber-500" />
                        <span className="bg-gradient-to-r from-amber-500 to-red-500 bg-clip-text text-transparent">
                            Areas to Strengthen
                        </span>
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={fetchWeakConcepts} className="h-8 w-8 p-0">
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                    Focus on these concepts to improve your understanding
                </p>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {weakConcepts.map((concept) => {
                        const chapterLink = findChapterLink(concept.topicName);
                        const confidencePercent = Math.round(concept.confidenceScore * 100);

                        return (
                            <div
                                key={concept.id || concept.topicId}
                                className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50 hover:border-amber-300 dark:hover:border-amber-800 transition-colors"
                            >
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <div className={`flex-shrink-0 p-2 rounded-full ${getConfidenceColor(confidencePercent)}`}>
                                        <AlertTriangle className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium text-sm truncate">{concept.topicName}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getConfidenceColor(confidencePercent)}`}>
                                                {getConfidenceLabel(confidencePercent)}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {confidencePercent}% confidence
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {chapterLink ? (
                                    <Link
                                        href={`/course/${chapterLink.courseId}?chapter=${chapterLink.chapterIndex}`}
                                        className="flex-shrink-0"
                                    >
                                        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                                            <BookOpen className="h-3.5 w-3.5" />
                                            Review
                                        </Button>
                                    </Link>
                                ) : (
                                    <Link href="/workspace/resources" className="flex-shrink-0">
                                        <Button variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground">
                                            <ExternalLink className="h-3.5 w-3.5" />
                                            Resources
                                        </Button>
                                    </Link>
                                )}
                            </div>
                        );
                    })}
                </div>

                {weakConcepts.length >= 5 && (
                    <div className="mt-4 pt-3 border-t">
                        <Link href="/workspace/resources?view=weak-concepts">
                            <Button variant="ghost" size="sm" className="w-full text-muted-foreground">
                                View all weak concepts
                            </Button>
                        </Link>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export default WeakConceptsIndicator;
