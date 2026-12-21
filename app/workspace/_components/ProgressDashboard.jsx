"use client";

import Link from "next/link";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../../../@/components/ui/card";
import { Progress } from "../../../@/components/ui/progress";
import { Skeleton } from "../../../@/components/ui/skeleton";
import {
  BookOpen,
  Target,
  TrendingUp,
  CheckCircle,
  Award,
  Activity
} from "lucide-react";

function formatTimeAgo(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes > 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function ProgressSkeleton() {
  return (
    <div className="min-w-0">
      <Skeleton className="h-6 w-48 mb-4" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

const ProgressDashboard = ({ progress, recentActivity = [], loading = false }) => {
  if (loading) {
    return <ProgressSkeleton />;
  }

  const stats = {
    totalCourses: progress?.totalCourses || 0,
    completedCourses: progress?.completedCourses || 0,
    inProgressCourses: progress?.inProgressCourses || 0,
    totalChapters: progress?.totalChapters || 0,
    completedChapters: progress?.completedChapters || 0,
    averageProgress: progress?.overallPercentage || 0
  };

  const courseProgressList = (progress?.perCourse || []).map(course => ({
    id: course.courseId,
    title: course.courseName,
    progress: course.progress,
    chapters: course.totalChapters,
    completed: course.completedChapters
  }));

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-foreground">Learning Metrics</h2>
          <p className="text-xs text-muted-foreground">Your performance overview across all enrolled topics</p>
        </div>
      </div>

      {/* 4 Quick Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 mb-5">
        <Card className="border border-border/80 bg-card shadow-xs">
          <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-1">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Courses</p>
              <p className="text-2xl font-bold font-mono tracking-tight text-foreground mt-0.5">{stats.totalCourses}</p>
            </div>
            <div className="max-[480px]:hidden shrink-0 h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <BookOpen className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/80 bg-card shadow-xs">
          <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-1">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Completed</p>
              <p className="text-2xl font-bold font-mono tracking-tight text-foreground mt-0.5">{stats.completedCourses}</p>
            </div>
            <div className="max-[480px]:hidden shrink-0 h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/80 bg-card shadow-xs">
          <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-1">
            <div>
              <p className="text-xs font-medium text-muted-foreground">In Progress</p>
              <p className="text-2xl font-bold font-mono tracking-tight text-foreground mt-0.5">{stats.inProgressCourses}</p>
            </div>
            <div className="max-[480px]:hidden shrink-0 h-9 w-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Target className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/80 bg-card shadow-xs">
          <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-1">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Avg. Progress</p>
              <p className="text-2xl font-bold font-mono tracking-tight text-foreground mt-0.5">{stats.averageProgress}%</p>
            </div>
            <div className="max-[480px]:hidden shrink-0 h-9 w-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2-Pane Detailed Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden flex flex-col">
          <CardHeader className="py-3 px-5 border-b border-border/60 bg-muted/20">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              Course Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4 max-h-[360px] overflow-y-auto">
            {courseProgressList.length > 0 ? (
              courseProgressList.map((course) => (
                <Link key={course.id} href={"/course/"+encodeURIComponent(course.id)+"/roadmap"} className="block space-y-1.5 group">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {course.title}
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground ml-2 shrink-0">
                      {course.completed}/{course.chapters} chapters
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress aria-label={course.title || "Course progress"} value={course.progress} className="flex-1 h-1.5" />
                    <span className="text-xs font-mono font-semibold text-foreground w-8 text-right">
                      {course.progress}%
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8">
                <BookOpen className="h-7 w-7 text-muted-foreground/60 mx-auto mb-2" />
                <p className="text-xs font-medium text-foreground">No active courses yet</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Enroll in a course to track chapter progress</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden flex flex-col">
          <CardHeader className="py-3 px-5 border-b border-border/60 bg-muted/20">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 max-h-[360px] overflow-y-auto">
            {recentActivity.length > 0 ? (
              <div className="space-y-3.5">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-md bg-secondary flex items-center justify-center text-muted-foreground flex-shrink-0 mt-0.5">
                      {activity.type === 'success' ? <CheckCircle className="h-3.5 w-3.5 text-emerald-500" /> :
                        activity.type === 'award' ? <Award className="h-3.5 w-3.5 text-amber-500" /> :
                          <BookOpen className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                      <p className="font-medium text-foreground leading-snug">{activity.title}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{formatTimeAgo(activity.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-7 w-7 text-muted-foreground/60 mx-auto mb-2" />
                <p className="text-xs font-medium text-foreground">No recent activity recorded</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Complete lessons and quizzes to build your feed</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProgressDashboard;
