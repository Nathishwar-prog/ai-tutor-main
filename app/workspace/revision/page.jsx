'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, BookOpen, ArrowLeft, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';

export default function RevisionPage() {
    const router = useRouter();
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchTasks = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get('/api/revision-tasks');
            if (response.data?.success) {
                setTasks(response.data.data || []);
            }
        } catch (err) {
            console.error('Failed to fetch revision tasks:', err);
            setError('Failed to load revision tasks');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    const getPriorityColor = (priority) => {
        switch (priority) {
            case 'high': return 'text-red-500 bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800';
            case 'medium': return 'text-orange-500 bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800';
            case 'low': return 'text-amber-500 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800';
            default: return 'text-muted-foreground bg-muted/50';
        }
    };

    const getPriorityLabel = (priority) => {
        switch (priority) {
            case 'high': return 'High Priority';
            case 'medium': return 'Medium Priority';
            case 'low': return 'Low Priority';
            default: return 'Review';
        }
    };

    return (
        <div className="container mx-auto p-4 sm:p-6 max-w-4xl">
            <Button
                variant="ghost"
                onClick={() => router.back()}
                className="mb-6 gap-2"
            >
                <ArrowLeft className="h-4 w-4" />
                Back
            </Button>

            <Card className="mb-8 border-amber-200 dark:border-amber-900/50 bg-gradient-to-br from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <div className="p-3 rounded-full bg-amber-100 dark:bg-amber-900/50">
                            <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div>
                            <CardTitle className="text-xl">Revision Recommended</CardTitle>
                            <CardDescription className="text-base mt-1">
                                Review these topics before moving forward to strengthen your understanding
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold">Revision Tasks</h2>
                <Button variant="ghost" size="sm" onClick={fetchTasks} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {loading ? (
                <div className="space-y-4">
                    {[0, 1, 2].map((i) => (
                        <Skeleton key={i} className="h-24 w-full rounded-lg" />
                    ))}
                </div>
            ) : error ? (
                <Card className="border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-10">
                        <AlertTriangle className="h-10 w-10 text-muted-foreground mb-4" />
                        <p className="text-muted-foreground mb-4">{error}</p>
                        <Button variant="outline" onClick={fetchTasks}>
                            Try Again
                        </Button>
                    </CardContent>
                </Card>
            ) : tasks.length === 0 ? (
                <Card className="border-dashed border-green-200 dark:border-green-800">
                    <CardContent className="flex flex-col items-center justify-center py-10">
                        <CheckCircle2 className="h-10 w-10 text-green-500 mb-4" />
                        <p className="text-lg font-medium mb-2">All caught up!</p>
                        <p className="text-muted-foreground mb-4">No revision tasks at the moment</p>
                        <Link href="/workspace">
                            <Button>Continue Learning</Button>
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-4">
                    {tasks.map((task) => (
                        <Card key={task.id} className="overflow-hidden hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                                <div className="flex items-start gap-4">
                                    <div className={`flex-shrink-0 p-2 rounded-lg ${getPriorityColor(task.priority)}`}>
                                        <BookOpen className="h-5 w-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h3 className="font-semibold">{task.topicName}</h3>
                                            <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(task.priority)}`}>
                                                {getPriorityLabel(task.priority)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-muted-foreground mb-3">{task.reason}</p>
                                        <div className="flex items-center gap-4 text-sm">
                                            {task.estimatedMinutes && (
                                                <span className="flex items-center gap-1 text-muted-foreground">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    ~{task.estimatedMinutes} min
                                                </span>
                                            )}
                                            {task.suggestedChapterName && (
                                                <span className="text-muted-foreground">
                                                    Chapter: {task.suggestedChapterName}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex-shrink-0">
                                        {task.suggestedChapterId ? (
                                            <Link href={`/course/${task.suggestedChapterId}`}>
                                                <Button size="sm">Review</Button>
                                            </Link>
                                        ) : (
                                            <Link href="/workspace/resources">
                                                <Button variant="outline" size="sm">Resources</Button>
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <div className="mt-8 pt-6 border-t">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Completing these tasks will help reinforce your understanding
                    </p>
                    <Link href="/workspace">
                        <Button variant="outline">
                            Skip for now
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
