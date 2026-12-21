"use client";

import React from "react";
import { Play, Pause, RotateCcw, Coffee, Zap, Sparkles } from "lucide-react";
import { Card, CardContent } from "../../../@/components/ui/card";
import { Button } from "../../../@/components/ui/button";
import { cn } from "../../../@/lib/utils";
import { useLearning } from "../../../context/LearningContext";
import { useFocusTimer } from "../../../context/FocusTimerContext";

const StudyTimer = ({ className }) => {
  const {
    isFocusActive,
    isOnBreak,
    remainingTime,
    sessionType,
    sessionsCompleted: localCount,
    startFocus,
    pauseFocus,
    resumeFocus,
    startBreak,
    stopFocusMode,
    FOCUS_DURATION,
    BREAK_DURATION
  } = useFocusTimer();

  const {feed} = useLearning();
  const sessionsCompleted = feed?.focusToday ?? localCount;
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const isRunning = isFocusActive || isOnBreak;
  const initialTime = sessionType === "focus" ? FOCUS_DURATION : BREAK_DURATION;

  const handleToggle = () => {
    if (isRunning) {
      pauseFocus();
    } else {
      if (remainingTime < initialTime && remainingTime > 0) {
        resumeFocus();
      } else {
        startFocus();
      }
    }
  };

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const progressOffset = circumference - ((initialTime - remainingTime) / initialTime) * circumference;

  return (
    <Card className={cn("border border-border/80 bg-card overflow-hidden shadow-xs", className)}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold",
              sessionType === "focus" 
                ? "bg-primary/10 text-primary border border-primary/20" 
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
            )}>
              {sessionType === "focus" ? <Zap className="w-3.5 h-3.5" /> : <Coffee className="w-3.5 h-3.5" />}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {sessionType === "focus" ? "Focus Pomodoro" : "Break Time"}
              </h3>
              <p className="text-[11px] text-muted-foreground">
                {sessionsCompleted} completed today
              </p>
            </div>
          </div>

          <div className="flex gap-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <span 
                key={i} 
                className={cn(
                  "w-2 h-2 rounded-full transition-colors",
                  i < (sessionsCompleted % 4) ? "bg-primary" : "bg-secondary border border-border/80"
                )}
                title={`Cycle ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Circular Countdown Display */}
        <div className="flex flex-wrap items-center justify-center gap-4 my-2">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="50%" cy="50%" r={radius}
                className="stroke-secondary fill-none"
                strokeWidth="6"
              />
              <circle
                cx="50%" cy="50%" r={radius}
                className={cn(
                  "fill-none transition-all duration-500 ease-linear",
                  sessionType === "focus" ? "stroke-primary" : "stroke-amber-500"
                )}
                strokeWidth="6"
                strokeDasharray={circumference}
                strokeDashoffset={progressOffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold font-mono tracking-tight text-foreground">
                {formatTime(remainingTime)}
              </span>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">
                {isRunning ? (sessionType === "focus" ? "Focus" : "Break") : "Paused"}
              </span>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col gap-2">
            <Button
              size="sm"
              onClick={handleToggle}
              variant={isRunning ? "secondary" : "default"}
              className="gap-1.5 w-28 text-xs font-semibold"
            >
              {isRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Start
                </>
              )}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={stopFocusMode}
              className="gap-1.5 w-28 text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </Button>

            {!isOnBreak && (
              <Button
                size="sm"
                variant="ghost"
                onClick={startBreak}
                className="w-28 text-xs text-muted-foreground hover:text-foreground h-7"
              >
                Take Break
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StudyTimer;
