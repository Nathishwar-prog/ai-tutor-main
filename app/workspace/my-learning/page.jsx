"use client";

import PythonCard from "../_components/PythonCard";
import React, { useState, useEffect } from "react";
import WelcomeBanner from "../_components/WelcomeBanner";
import EnrollCourseCard from "../_components/EnrollCourseCard";
import { Skeleton } from "../../../@/components/ui/skeleton";
import { Card, CardContent } from "../../../@/components/ui/card";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import { Loader2, AlertCircle, RefreshCw, BookOpen, Layers, ArrowRight } from "lucide-react";
import { useIdentity } from "@/components/account";
import Link from "next/link";
import axios from "axios";

function MyLearning() {
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const { user } = useIdentity();

    useEffect(() => {
        if (user) {
            GetEnrolledCourses();
        }
    }, [user]);

    const GetEnrolledCourses = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const result = await axios.get('/api/enroll-course');
            setEnrolledCourses(result.data.data || []);
        } catch (err) {
            console.error('Error fetching enrolled courses:', err);
            setError('Failed to load your enrolled courses. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    return ( 
        <div className="space-y-6 pb-12">
            <WelcomeBanner />
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <h1 className="font-bold text-2xl tracking-tight text-foreground">My Enrolled Courses</h1>
                        <Badge variant="subtle" className="text-primary text-[10px]">Active Track</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        {enrolledCourses.length > 0 
                            ? `You have ${enrolledCourses.length} active enrolled learning track${enrolledCourses.length !== 1 ? 's' : ''}` 
                            : 'Continue active modules and track completion progression'}
                    </p>
                </div>

                <Button 
                    variant="outline" 
                    size="sm"
                    onClick={GetEnrolledCourses}
                    disabled={isLoading}
                    className="gap-1.5 text-xs h-8"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <PythonCard enrolled/>
            {/* Loading State */}
            {isLoading && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span>Synchronizing enrolled tracks...</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[0, 1, 2].map((item) => (
                            <Skeleton key={item} className="w-full h-[260px] rounded-xl" />
                        ))}
                    </div>
                </div>
            )}

            {/* Error State */}
            {error && (
                <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={GetEnrolledCourses}
                        className="h-7 text-xs"
                    >
                        Retry
                    </Button>
                </div>
            )}

            {/* Courses Content */}
            {!isLoading && !error && (
                <>
                    {/* No Enrolled Courses */}
                    {enrolledCourses.length === 0 && (
                        <div className="rounded-xl border border-dashed border-border/70 p-12 text-center bg-card/40 space-y-3">
                            <BookOpen className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                            <div className="space-y-1">
                                <h3 className="text-base font-semibold text-foreground">No enrolled courses yet</h3>
                                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                    Explore the course catalog or generate a tailored AI syllabus to start learning.
                                </p>
                            </div>
                            <div className="pt-2">
                                <Link href="/workspace/explore">
                                    <Button size="sm" className="gap-1.5 text-xs shadow-sm">
                                        Explore Courses <ArrowRight className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    )}

                    {/* Enrolled Courses Grid */}
                    {enrolledCourses.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {enrolledCourses.map((course, index) => (
                                <EnrollCourseCard 
                                    course={course?.courses} 
                                    enrollCourse={course?.enrollCourse} 
                                    key={course?.enrollCourse?.id || index}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}
        </div> 
    );
}

export default MyLearning;
