'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, BookOpen, ArrowLeft, Clock, RefreshCw, CheckCircle2, Sparkles, Layers } from 'lucide-react';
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

    const getPriorityBadge = (priority) => {
        switch (priority) {
            case 'high':
                return <Badge variant="warning" className="text-[10px]">High Priority</Badge>;
            case 'medium':
                return <Badge variant="subtle" className="text-amber-500 text-[10px]">Medium Priority</Badge>;
            default:
                return <Badge variant="outline" className="text-[10px]">Low Priority</Badge>;
        }
    };

    return (
        <div className="space-y-6 pb-12 max-w-4xl mx-auto">
            <Link className="text-primary underline font-medium" href="/workspace/garden/revision">Open my Garden revision planner</Link>
            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.back()}
                    className="gap-1.5 text-xs h-8"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                </Button>
            </div>

            {/* Revision Banner */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6 shadow-sm space-y-2">
                <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center">
                        <AlertCircle className="h-4 w-4" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-foreground">Adaptive Spaced Revision</h2>
                        <p className="text-xs text-muted-foreground">
                            Reinforce key conceptual foundations to maintain long-term memory consolidation
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="space-y-0.5">
                    <h3 className="font-semibold text-sm text-foreground">Recommended Revision Tasks</h3>
                    <p className="text-xs text-muted-foreground">
                        {tasks.length > 0 ? `${tasks.length} topics flagged for review` : 'All concept milestones currently up to date'}
                    </p>
                </div>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={fetchTasks} 
                    disabled={loading}
                    className="gap-1.5 text-xs h-8"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {loading ? (
                <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                        <Skeleton key={i} className="h-20 w-full rounded-xl" />
                    ))}
                </div>
            ) : error ? (
                <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4" />
                        <span>{error}</span>
                    </div>
                    <Button variant="outline" size="sm" onClick={fetchTasks} className="h-7 text-xs">
                        Retry
                    </Button>
                </div>
            ) : tasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/70 p-12 text-center bg-card/40 space-y-3">
                    <CheckCircle2 className="h-10 w-10 text-primary mx-auto" />
                    <div className="space-y-1">
                        <h4 className="text-base font-semibold text-foreground">Comprehension in Great Shape!</h4>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                            No urgent weak concepts detected. Continue advancing through your active course chapters.
                        </p>
                    </div>
                    <div className="pt-2">
                        <Link href="/workspace">
                            <Button size="sm" className="gap-1.5 text-xs shadow-sm">
                                Go to Workspace
                            </Button>
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="space-y-3">
                    {tasks.map((task, index) => (
                        <div 
                            key={task.id || index}
                            className="rounded-xl border border-border/70 bg-card p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-border transition-all"
                        >
                            <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    {getPriorityBadge(task.priority)}
                                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <Clock className="h-3 w-3" /> ~10 min review
                                    </span>
                                </div>
                                <h4 className="font-semibold text-sm text-foreground">
                                    {task.title || task.topic}
                                </h4>
                                {task.reason && (
                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                        {task.reason}
                                    </p>
                                )}
                            </div>

                            <Link href={`/workspace/doubt-clarification`}>
                                <Button size="sm" variant="outline" className="text-xs h-8 flex-shrink-0">
                                    Review Topic
                                </Button>
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
