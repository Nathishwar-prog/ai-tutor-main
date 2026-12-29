"use client";

import {Progress as GardenProgress} from "./garden/Progress";
import React, { useEffect, useState } from "react";
import WelcomeBanner from "./_components/WelcomeBanner";
import CourseCard from "./_components/CourseCard";
import EnrollCourseCard from "./_components/EnrollCourseCard";
import RecommendedCourses from "./_components/RecommendedCourses";
import ProgressDashboard from "./_components/ProgressDashboard";
import StudyTimer from "./_components/StudyTimer";
import WeakConceptsIndicator from "./_components/WeakConceptsIndicator";
import AILearningInsights from "./_components/AILearningInsights";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  BookOpen,
  Plus,
  Trophy,
  Star,
  Award,
  Target,
  BrainCircuit,
  HelpCircle,
  Lightbulb,
  Compass,
  ArrowRight,
} from "lucide-react";
import AddNewCourseDialog from "./_components/AddNewCourseDialog";
import { useLearning } from "../../context/LearningContext";
import LearningStreak from "./_components/LearningStreak";
import { OnboardingTour } from "@/components/ui/onboarding-tour";
import { useDashboard } from "../../context/DashboardContext";
import axios from "axios";
import Link from "next/link";

function AchievementsSection({ achievements, loading }) {
  const achievementIcons = {
    first_course: <BookOpen className="w-5 h-5 text-amber-500" />,
    quiz_master: <Target className="w-5 h-5 text-indigo-500" />,
    streak_7: <Star className="w-5 h-5 text-amber-500 fill-amber-500" />,
    streak_30: <Trophy className="w-5 h-5 text-amber-500" />,
    course_completed: <Award className="w-5 h-5 text-emerald-500" />,
  };

  if (loading) {
    return (
      <div className="mb-8">
        <Skeleton className="h-6 w-40 mb-3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="w-full h-20 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!achievements || achievements.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <h2 className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            Your Achievements
          </h2>
          <p className="text-xs text-muted-foreground">
            Milestones unlocked along your path
          </p>
        </div>
        <span className="text-xs font-semibold text-muted-foreground bg-secondary px-2.5 py-1 rounded-full border border-border/50">
          {achievements.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {achievements.map((achievement, index) => (
          <div
            key={achievement.id || index}
            className="bg-card border border-border/80 rounded-xl p-3.5 flex items-center gap-3.5 hover:border-amber-500/30 transition-colors shadow-xs"
          >
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              {achievementIcons[achievement.achievementType] || (
                <Trophy className="w-5 h-5 text-amber-500" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-xs text-foreground truncate">
                {achievement.achievementName}
              </h3>
              <p className="text-xs text-muted-foreground break-words">
                {achievement.description}
              </p>
              {achievement.points > 0 && (
                <span className="inline-flex items-center text-[10px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
                  <Star className="w-2.5 h-2.5 mr-1 fill-current" />
                  {achievement.points} pts
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <AlertCircle className="h-10 w-10 text-destructive mb-3" />
        <h3 className="text-base font-semibold text-foreground mb-1">
          Failed to Load Dashboard
        </h3>
        <p className="text-xs text-muted-foreground mb-4 max-w-sm">
          {error ||
            "Something went wrong while loading your dashboard. Please try again."}
        </p>
        <Button onClick={onRetry} variant="outline" size="sm" className="gap-2">
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
      </CardContent>
    </Card>
  );
}

function Workspace() {
  const { data, loading, error, refresh, isReady } = useDashboard();
  const [showOnboarding, setShowOnboarding] = useState(false);

  const enrolledCourses = data?.courses?.enrolled || [];
  const userCourses = data?.courses?.created || [];
  const { feed } = useLearning();
  const achievements = feed?.achievements ?? data?.achievements ?? [];
  const progress = data?.progress || null;
  const recentActivity = data?.recentActivity || [];
  const isOnboarded = data?.user?.isOnboarded ?? true;

  useEffect(() => {
    if (isReady && !isOnboarded) {
      const timer = setTimeout(() => setShowOnboarding(true), 500);
      return () => clearTimeout(timer);
    }
  }, [isReady, isOnboarded]);

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    try {
      await axios.patch("/api/user", { isOnboarded: true });
    } catch (err) {
      console.error("Error updating onboarding status:", err);
    }
  };

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return <DashboardError error={error} onRetry={refresh} />;
  }

  return (
    <div>
      <OnboardingTour
        isOpen={showOnboarding}
        onComplete={handleOnboardingComplete}
      />

      <WelcomeBanner />
      <section className="my-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link className="text-xl font-semibold text-primary hover:underline" href="/workspace/garden">Knowledge Garden →</Link>
          <div className="flex gap-3 text-sm font-medium">
            <Link href="/workspace/garden/today" className="hover:underline">Today</Link>
            <Link href="/workspace/garden/knowledge" className="hover:underline">Library</Link>
            <Link href="/workspace/garden/quizzes" className="hover:underline">Practice</Link>
            <Link href="/workspace/garden/revision" className="hover:underline">Revision</Link>
          </div>
        </div>
      {data?.garden?.reminder&&<a className="block rounded-xl border p-4" href="/workspace/garden/revision">Study time · Open today’s due reviews</a>}
      {data?.garden?.stats&&<GardenProgress compact {...data.garden}/>}
      {!!data?.garden?.recent?.length&&<section className="rounded-xl border p-4"><h2 className="font-semibold">Recent knowledge</h2>{data.garden.recent.map(n=><a className="block text-primary underline break-words" href={"/workspace/garden/knowledge/"+n.id} key={n.id}>{n.title}</a>)}</section>}

      </section>
      <div className="space-y-7">
        <AILearningInsights hasCourses={enrolledCourses.length > 0} />
        <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
          {/* Pomodoro Focus Timer */}
          <StudyTimer />

          {/* Learning Streak Tracker */}
          <LearningStreak />

          {/* Quick AI Accelerator Actions */}
          <Card className="border border-border/80 bg-card shadow-xs md:col-span-2 xl:col-span-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <BrainCircuit className="h-3.5 w-3.5 text-primary" />
                AI Accelerators
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-5 pt-0">
              <Link href="/workspace/doubt-clarification" className="block">
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 hover:border-primary/40 hover:bg-accent/40 transition-all text-xs group cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                      <HelpCircle className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                        AI Tutor
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Simple explanations and examples
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>

              <Link href="/workspace/ai-quiz" className="block">
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 hover:border-primary/40 hover:bg-accent/40 transition-all text-xs group cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                      <BrainCircuit className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                        AI Quiz Generator
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Test knowledge retention
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>

              <Link href="/workspace/project-guidance" className="block">
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 hover:border-primary/40 hover:bg-accent/40 transition-all text-xs group cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Lightbulb className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                        Project Guidance
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        Real-world build roadmaps
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
        <ProgressDashboard
          progress={progress}
          recentActivity={recentActivity}
        />
        {/* Continue Learning Section */}
        <section>
          <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Continue Learning
              </h2>
              <p className="text-xs text-muted-foreground">
                View your roadmap and progress
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={refresh}
                disabled={loading}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1.5"
                title="Refresh dashboard data"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </Button>
            </div>
          </div>

          {enrolledCourses.length === 0 ? (
            <Card className="border-dashed border-border/80 bg-muted/10">
              <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-2.5 text-muted-foreground">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-sm text-foreground">
                  No enrolled courses yet
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3.5 max-w-xs">
                  Once you enroll, your courses and roadmaps will appear here.
                </p>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="text-xs gap-1.5"
                >
                  <Link href="/workspace/explore">
                    <Compass className="h-3.5 w-3.5" />
                    Browse Courses
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
              {enrolledCourses.map((course, index) => (
                <EnrollCourseCard
                  course={course?.courses}
                  enrollCourse={course?.enrollCourse}
                  key={course?.enrollCourse?.id || index}
                />
              ))}
            </div>
          )}
        </section>

        {/* Your Created Courses */}
        <section className="pt-2">
          <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Your Created Courses
              </h2>
              <p className="text-xs text-muted-foreground">
                Courses authored and generated by you
              </p>
            </div>
            <AddNewCourseDialog>
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                <Plus className="h-3.5 w-3.5" />
                New Course
              </Button>
            </AddNewCourseDialog>
          </div>

          {userCourses.length === 0 ? (
            <Card className="border-dashed border-border/80 bg-muted/10">
              <CardContent className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-2.5 text-muted-foreground">
                  <Plus className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-sm text-foreground">
                  No custom courses authored
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3.5 max-w-xs">
                  Generate custom curriculum tailored to your specific goals.
                </p>
                <AddNewCourseDialog>
                  <Button size="sm" className="text-xs gap-1.5">
                    <Plus className="h-3.5 w-3.5" />
                    Create Course
                  </Button>
                </AddNewCourseDialog>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
              {userCourses.map((course, index) => (
                <CourseCard course={course} key={course.cid || index} />
              ))}
            </div>
          )}
        </section>
        {/* Recommended Next Courses */}
        <RecommendedCourses enrolledCourses={enrolledCourses} />

        {/* Weak Concepts Reinforcement */}
        <WeakConceptsIndicator enrolledCourses={enrolledCourses} />

        {/* Achievements Showcase */}
        <AchievementsSection
          achievements={achievements}
          loading={loading && !data}
        />
      </div>
    </div>
  );
}

export default Workspace;
