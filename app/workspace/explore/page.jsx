"use client";

import PythonCard from "../_components/PythonCard";
import React, { useEffect, useState, useCallback } from "react";
import { Input } from "../../../@/components/ui/input";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import { Search, Loader2, AlertCircle, RefreshCw, Compass, Sparkles } from "lucide-react";
import { useIdentity } from "@/components/account";
import axios from "axios";
import CourseCard from "../_components/CourseCard";
import { Skeleton } from "../../../@/components/ui/skeleton";

function Explore() {
    const [courseList, setCourseList] = useState([]);
    const [filteredCourses, setFilteredCourses] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [error, setError] = useState(null);
    const { user } = useIdentity();

    useEffect(() => {
        if (user) {
            GetCourseList();
        }
    }, [user]);

    // Debounced search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchQuery.trim() === "") {
                setFilteredCourses(courseList);
            } else {
                handleSearch();
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const GetCourseList = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const result = await axios.get('/api/courses?courseId=0');
            setCourseList(result.data.data || []);
            setFilteredCourses(result.data.data || []);
        } catch (err) {
            console.error('Error fetching courses:', err);
            setError('Failed to load courses. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = useCallback(async () => {
        if (searchQuery.trim() === "") {
            setFilteredCourses(courseList);
            return;
        }

        setIsSearching(true);
        try {
            const result = await axios.get(`/api/courses?courseId=0&search=${encodeURIComponent(searchQuery)}`);
            setFilteredCourses(result.data.data || []);
        } catch (err) {
            console.error('Search error:', err);
            const filtered = courseList.filter(course => {
                const courseJson = course?.courseJson?.course;
                const searchLower = searchQuery.toLowerCase();
                
                return (
                    courseJson?.name?.toLowerCase().includes(searchLower) ||
                    courseJson?.description?.toLowerCase().includes(searchLower) ||
                    course?.name?.toLowerCase().includes(searchLower) ||
                    course?.description?.toLowerCase().includes(searchLower)
                );
            });
            setFilteredCourses(filtered);
        } finally {
            setIsSearching(false);
        }
    }, [searchQuery, courseList]);

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };

    return ( 
        <div className="space-y-6 pb-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                        <h1 className="font-bold text-2xl tracking-tight text-foreground">Explore Courses</h1>
                        <Badge variant="subtle" className="text-primary text-[10px]">Catalog</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Browse community-curated courses and AI-generated engineering curricula
                    </p>
                </div>

                <Button 
                    variant="outline" 
                    size="sm"
                    onClick={GetCourseList}
                    disabled={isLoading}
                    className="gap-1.5 text-xs h-8"
                >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>
            
            {/* Search Input */}
            <div className="flex gap-2 max-w-xl">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search courses by topic, language, or concept..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleKeyPress}
                        className="pl-9 h-10 text-xs sm:text-sm"
                    />
                </div>
                <Button 
                    onClick={handleSearch}
                    disabled={isSearching}
                    size="sm"
                    className="h-10 px-4 text-xs shadow-sm"
                >
                    {isSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        "Search"
                    )}
                </Button>
            </div>

            <PythonCard search={searchQuery}/>
            {/* Loading Skeleton */}
            {isLoading && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span>Fetching courses...</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {[0, 1, 2, 3, 4, 5].map((item) => (
                            <Skeleton key={item} className="w-full h-[260px] rounded-xl" />
                        ))}
                    </div>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                        <span>{error}</span>
                    </div>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={GetCourseList}
                        className="h-7 text-xs"
                    >
                        Retry
                    </Button>
                </div>
            )}

            {/* Courses Grid */}
            {!isLoading && !error && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                            {searchQuery ? (
                                `Found ${filteredCourses.length} course${filteredCourses.length !== 1 ? 's' : ''} matching "${searchQuery}"`
                            ) : (
                                `Showing ${filteredCourses.length} available course${filteredCourses.length !== 1 ? 's' : ''}`
                            )}
                        </span>
                        {searchQuery && (
                            <button
                                onClick={() => {
                                    setSearchQuery("");
                                    setFilteredCourses(courseList);
                                }}
                                className="text-primary hover:underline text-xs"
                            >
                                Clear search
                            </button>
                        )}
                    </div>

                    {filteredCourses.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border/70 p-12 text-center bg-card/40 space-y-3">
                            <Compass className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                            <div className="space-y-1">
                                <h3 className="text-base font-semibold text-foreground">No matching courses</h3>
                                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                                    {searchQuery 
                                        ? `No courses matched "${searchQuery}". Try different keywords or generate a course using AI.`
                                        : "No courses are currently available in the public catalog."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {filteredCourses.map((course, index) => (
                                <CourseCard course={course} key={course.cid || index} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default Explore;
