
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, Sparkles, TrendingUp, AlertTriangle, BookOpen, ArrowRight } from 'lucide-react';
import { useAIInsights } from '../_hooks/useAIInsights';

const AILearningInsights = () => {
    const { recommendations, weakConcepts, loading, error, adaptationMode, primaryAction } = useAIInsights();

    if (loading) {
        return <Skeleton className="w-full h-48 rounded-xl" />;
    }

    if (error) return null; // Use soft failing as requested

    return (
        <Card className="mb-8 border-indigo-100 dark:border-indigo-900/30 bg-gradient-to-r from-indigo-50/50 to-purple-50/30 dark:from-indigo-950/10 dark:to-purple-950/10">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-lg text-indigo-900 dark:text-indigo-100">
                        <Brain className="h-5 w-5 text-indigo-500" />
                        AI Learning Insights
                    </CardTitle>
                    <div className={`flex items-center gap-2 px-3 py-1 rounded-full bg-white/50 dark:bg-black/20 border text-sm font-medium ${adaptationMode.color}`}>
                        <Sparkles className="h-3.5 w-3.5" />
                        {adaptationMode.mode} Mode
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Action Column */}
                    <div className="space-y-4">
                        <div>
                            <p className="text-sm text-muted-foreground mb-1">Recommended Action</p>
                            <div className="flex items-center gap-3">
                                <h3 className="text-2xl font-bold text-foreground">
                                    {primaryAction === 'REVISE' && "Strengthen Your Basics"}
                                    {primaryAction === 'ADVANCE' && "Move Forward"}
                                    {primaryAction === 'EXPLORE' && "Explore New Topics"}
                                </h3>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">
                                {primaryAction === 'REVISE' && `We noticed ${weakConcepts.length} concepts that could use a quick review.`}
                                {primaryAction === 'ADVANCE' && "You're doing correctly! Ready to tackle more advanced material."}
                                {primaryAction === 'EXPLORE' && "Great progress. Check out our library to find your next challenge."}
                            </p>
                        </div>

                        {recommendations[0] && (
                            <Button className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white gap-2 group">
                                <BookOpen className="h-4 w-4" />
                                Start: {recommendations[0].title}
                                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        )}
                    </div>

                    {/* Details Column */}
                    <div className="bg-white/60 dark:bg-black/20 rounded-lg p-4 border border-indigo-100/50 dark:border-indigo-500/10">
                        {weakConcepts.length > 0 ? (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium text-sm">
                                    <AlertTriangle className="h-4 w-4" />
                                    Focus Areas
                                </div>
                                <div className="space-y-2">
                                    {weakConcepts.slice(0, 3).map((concept, i) => (
                                        <div key={i} className="flex justify-between items-center text-sm">
                                            <span className="text-foreground/80">{concept.topicName}</span>
                                            <span className="text-xs text-muted-foreground bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 rounded-full">
                                                {Math.round(concept.confidenceScore * 100)}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-center space-y-2 py-2">
                                <div className="p-2 bg-emerald-100 dark:bg-emerald-900/20 rounded-full text-emerald-600">
                                    <TrendingUp className="h-5 w-5" />
                                </div>
                                <p className="font-medium text-foreground">All systems go! 🎉</p>
                                <p className="text-xs text-muted-foreground">No weak concepts detected recently.</p>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default AILearningInsights;
