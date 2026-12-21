"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent } from "../../../@/components/ui/card";
import { Zap, Trophy, Flame } from "lucide-react";

const LearningStreak = ({ className }) => {
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [isActiveToday, setIsActiveToday] = useState(false);

  useEffect(() => {
    const storedStreak = parseInt(localStorage.getItem('knowgrow_streak') || '0');
    const storedMaxStreak = parseInt(localStorage.getItem('knowgrow_max_streak') || '0');
    const storedLastVisit = localStorage.getItem('knowgrow_last_visit');
    const today = new Date().toDateString();

    if (storedLastVisit === today) {
      setStreak(storedStreak);
      setMaxStreak(storedMaxStreak);
      setIsActiveToday(true);
    } else {
      let newStreak = storedStreak;
      if (storedLastVisit) {
        const lastVisitDate = new Date(storedLastVisit);
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        if (lastVisitDate.toDateString() === yesterday.toDateString()) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      } else {
        newStreak = 1;
      }

      const newMaxStreak = Math.max(newStreak, storedMaxStreak);
      setStreak(newStreak);
      setMaxStreak(newMaxStreak);
      setIsActiveToday(true);
      localStorage.setItem('knowgrow_streak', newStreak.toString());
      localStorage.setItem('knowgrow_max_streak', newMaxStreak.toString());
      localStorage.setItem('knowgrow_last_visit', today);
    }
  }, []);

  return (
    <Card className={`border border-border/80 bg-card shadow-xs overflow-hidden ${className || ""}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Flame className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">Daily Learning Streak</h3>
              <p className="text-[11px] text-muted-foreground">Keep your momentum alive</p>
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span className="text-2xl font-bold font-mono tracking-tight text-foreground">{streak}</span>
              <span className="text-xs font-medium text-muted-foreground">days</span>
            </div>
            <div className="text-[10px] text-muted-foreground flex items-center justify-end gap-1">
              <Trophy className="w-2.5 h-2.5 text-amber-500" />
              Best: {maxStreak}d
            </div>
          </div>
        </div>

        {/* 7-Day Visualizer */}
        <div className="pt-2">
          <div className="flex justify-between items-center gap-1.5">
            {Array.from({ length: 7 }).map((_, i) => {
              const offset = i - 6;
              const isActive = (streak > Math.abs(offset)) || (offset === 0 && isActiveToday);
              const d = new Date();
              d.setDate(d.getDate() + offset);
              const dayName = d.toLocaleDateString('en-US', { weekday: 'narrow' });
              const isToday = offset === 0;

              return (
                <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
                  <span className={`text-[10px] font-medium ${isToday ? "text-primary font-bold" : "text-muted-foreground"}`}>
                    {dayName}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                      isActive
                        ? "bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400"
                        : "bg-secondary/60 border border-border/40 text-muted-foreground/60"
                    } ${isToday ? "ring-1.5 ring-primary/40 ring-offset-1 ring-offset-background" : ""}`}
                    title={isToday ? "Today" : `${dayName}`}
                  >
                    {isActive ? <Flame className="w-3.5 h-3.5 fill-current" /> : "·"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default LearningStreak;
