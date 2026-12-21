"use client";

import React, { useState, useEffect } from "react";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import { Skeleton } from "../../../@/components/ui/skeleton";
import { Input } from "../../../@/components/ui/input";
import { 
  Loader2, 
  AlertCircle, 
  RefreshCw, 
  FileQuestion, 
  Search, 
  Calendar,
  Target,
  Trash2,
  Eye,
  Sparkles,
  ArrowRight
} from "lucide-react";
import { useIdentity } from "@/components/account";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";

function Quizzes() {
    const [quizzes, setQuizzes] = useState([]);
    const [filteredQuizzes, setFilteredQuizzes] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [deletingQuizId, setDeletingQuizId] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);
    const { user } = useIdentity();
    const router = useRouter();

    useEffect(() => {
        if (user) {
            GetAllQuizzes();
        }
    }, [user]);

    useEffect(() => {
        if (searchQuery.trim() === "") {
            setFilteredQuizzes(quizzes);
        } else {
            const filtered = quizzes.filter(quiz => {
                const searchLower = searchQuery.toLowerCase();
                return (
                    quiz?.title?.toLowerCase().includes(searchLower) ||
                    quiz?.description?.toLowerCase().includes(searchLower) ||
                    quiz?.topic?.toLowerCase().includes(searchLower)
                );
            });
            setFilteredQuizzes(filtered);
        }
    }, [searchQuery, quizzes]);

    const GetAllQuizzes = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const result = await axios.get('/api/quizzes');
            if (result.data.success) {
                setQuizzes(result.data.quizzes || []);
                setFilteredQuizzes(result.data.quizzes || []);
                setCurrentUserId(result.data.currentUserId);
            }
        } catch (err) {
            console.error('Error fetching quizzes:', err);
            setError('Failed to load quizzes. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteQuiz = async (quizId) => {
        if (!confirm('Are you sure you want to delete this quiz?')) return;

        setDeletingQuizId(quizId);
        try {
            const response = await axios.delete(`/api/quizzes/${quizId}`);
            const data = response.data;
            
            if (data.success) {
                toast.success('Quiz deleted successfully');
                setQuizzes(prev => prev.filter(q => q.quizId !== quizId));
                setFilteredQuizzes(prev => prev.filter(q => q.quizId !== quizId));
            } else {
                toast.error(data.error || 'Failed to delete quiz');
            }
        } catch (err) {
            console.error('Error deleting quiz:', err);
            const errorMsg = err.response?.data?.error || 'Failed to delete quiz';
            toast.error(errorMsg);
        } finally {
            setDeletingQuizId(null);
        }
    };

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <h1 className="font-bold text-2xl tracking-tight text-foreground">Interactive Quizzes</h1>
                        <Badge variant="subtle" className="text-primary text-[10px]">Assessments</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Review past evaluations, take adaptive knowledge checks, or generate a new assessment
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button 
                        variant="outline" 
                        size="sm"
                        onClick={GetAllQuizzes}
                        disabled={isLoading}
                        className="gap-1.5 text-xs h-8"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Link href="/workspace/ai-quiz">
                        <Button size="sm" className="gap-1.5 text-xs h-8 shadow-sm">
                            <Sparkles className="h-3.5 w-3.5" />
                            Create Quiz
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Search Input */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Search quizzes by title or topic..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs sm:text-sm"
                />
            </div>

            {/* Loading */}
            {isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[0, 1, 2].map((item) => (
                        <Skeleton key={item} className="w-full h-[200px] rounded-xl" />
                    ))}
                </div>
            )}

            {/* Error */}
            {error && (
                <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={GetAllQuizzes}
                        className="h-7 text-xs"
                    >
                        Retry
                    </Button>
                </div>
            )}

            {/* Quiz Grid */}
            {!isLoading && !error && (
                <div className="space-y-4">
                    {filteredQuizzes.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border/70 p-12 text-center bg-card/40 space-y-3">
                            <FileQuestion className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                            <div className="space-y-1">
                                <h3 className="text-base font-semibold text-foreground">No quizzes found</h3>
                                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                    {searchQuery 
                                        ? `No quizzes matched "${searchQuery}".`
                                        : "You haven't generated or saved any assessments yet."}
                                </p>
                            </div>
                            <div className="pt-2">
                                <Link href="/workspace/ai-quiz">
                                    <Button size="sm" className="gap-1.5 text-xs shadow-sm">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        Generate New Quiz
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredQuizzes.map((quiz) => (
                                <div
                                    key={quiz.quizId}
                                    className="rounded-xl border border-border/70 bg-card p-5 shadow-sm hover:border-border transition-all flex flex-col justify-between"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge variant="subtle" className="text-primary text-[10px] capitalize">
                                                {quiz.difficulty || "Standard"}
                                            </Badge>
                                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                                                <Target className="h-3 w-3" />
                                                {quiz.questionCount || 5} Questions
                                            </span>
                                        </div>

                                        <h3 className="font-semibold text-sm text-foreground line-clamp-1">
                                            {quiz.title}
                                        </h3>

                                        {quiz.description && (
                                            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                                {quiz.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="pt-4 mt-4 border-t border-border/50 flex items-center justify-between">
                                        <Link href={`/workspace/quizzes/${quiz.quizId}`}>
                                            <Button size="sm" className="h-8 text-xs gap-1.5 shadow-sm">
                                                <Eye className="h-3.5 w-3.5" />
                                                Start Assessment
                                            </Button>
                                        </Link>

                                        {currentUserId && quiz.userId === currentUserId && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleDeleteQuiz(quiz.quizId)}
                                                disabled={deletingQuizId === quiz.quizId}
                                                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                            >
                                                {deletingQuizId === quiz.quizId ? (
                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                ) : (
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                )}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default Quizzes;
