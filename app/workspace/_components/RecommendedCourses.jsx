"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "../../../@/components/ui/card";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import { Skeleton } from "../../../@/components/ui/skeleton";
import { BookOpen, Star, Clock } from "lucide-react";
import axios from "axios";
import { useIdentity } from "@/components/account";
import { useRouter } from "next/navigation";
import { logActivity } from "./ActivityLogger";
import { useAIBrainStatus } from "../../../context/AIBrainStatusContext";

const RecommendedCourses = ({ enrolledCourses = [] }) => {
  const [recommendedCourses, setRecommendedCourses] = useState([]);
  const [loading, setLoading] = useState(false);

  const { isLoaded, isSignedIn } = useIdentity();
  const router = useRouter();
  const { reportFailure, reportSuccess } = useAIBrainStatus();
  const hasFetched = useRef(false);

  useEffect(() => {
    if (isLoaded && isSignedIn && !hasFetched.current) {
      hasFetched.current = true;
      fetchRecommendedCourses();
    }
  }, [isLoaded, isSignedIn]);

  const fetchRecommendedCourses = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/api/recommendations");
      if (response.data?.success && response.data?.data?.length > 0) {
        reportSuccess();
        setRecommendedCourses(response.data.data.slice(0, 3));
      } else {
        setRecommendedCourses([]);
      }
    } catch (err) {
      console.error("Error fetching recommended courses:", err);
      reportFailure(err);
      setRecommendedCourses([]);
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="mb-8">
        <div className="h-6 w-48 mb-4">
          <Skeleton className="h-full w-full rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!isSignedIn || recommendedCourses.length === 0) {
    return null;
  }

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            Recommended For You
          </h2>
          <p className="text-xs text-muted-foreground">Based on your learning history and interests</p>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => router.push('/workspace/explore')}
          className="text-primary hover:text-primary/90 text-xs font-semibold"
        >
          View Catalog
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {recommendedCourses.map((course, index) => (
          <Card key={index} className="border border-border/80 bg-card hover:border-primary/40 hover:shadow-xs transition-all duration-200 flex flex-col">
            <CardContent className="p-4 sm:p-5 flex flex-col flex-1">
              <div className="flex items-start justify-between mb-3">
                <div className="w-9 h-9 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-center text-primary">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="flex items-center text-amber-500 text-xs font-semibold">
                  <Star className="w-3.5 h-3.5 fill-current mr-1" />
                  <span>4.8</span>
                </div>
              </div>

              <h3 className="font-semibold text-sm sm:text-base text-foreground leading-snug line-clamp-2">
                {course.name}
              </h3>

              <p className="text-muted-foreground text-xs leading-relaxed mt-1.5 line-clamp-2 flex-1">
                {course.description}
              </p>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/60 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{course.noOfChapters || 10} chapters</span>
                </div>
                <Badge variant="secondary" className="text-[10px]">
                  {course.level || 'Beginner'}
                </Badge>
              </div>

              <Button
                size="sm"
                className="w-full mt-4"
                onClick={() => {
                  logActivity(`Started ${course.name}`, 'info');
                  router.push(`/course/${course.cid}/roadmap`);
                }}
              >
                Start Learning
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RecommendedCourses;
