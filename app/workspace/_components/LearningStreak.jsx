"use client";
import { Flame, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLearning } from "../../../context/LearningContext";

export default function LearningStreak() {
  const { feed, error, refresh } = useLearning();
  const streak = feed?.streak;
  return (
    <Card className="flex flex-col justify-between gap-4 p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Flame className="size-5 text-orange-600 dark:text-orange-400" />
        Learning streak
      </h2>
      {!streak ? (
        <div role="status">
          {error ? (
            <Button variant="outline" onClick={refresh}>
              Retry streak
            </Button>
          ) : (
            "Loading streak…"
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <strong className="text-3xl tracking-tight">
              {streak.current} {streak.current === 1 ? "day" : "days"}
            </strong>
            <span className="text-xs text-muted-foreground">
              Best · {streak.longest} {streak.longest === 1 ? "day" : "days"}
            </span>
          </div>
          <ol
            className="grid grid-cols-7 gap-1 text-center text-xs"
            aria-label="Last seven days"
          >
            {streak.week.map(({ date, active }) => {
              const day = new Date(date + "T12:00:00");
              return (
                <li
                  key={date}
                  aria-label={
                    day.toLocaleDateString() +
                    (active ? ", active" : ", no activity")
                  }
                >
                  <span className="text-muted-foreground">
                    {day.toLocaleString(undefined, { weekday: "short" })}
                  </span>
                  <span
                    className={
                      "mx-auto mt-2 grid aspect-square w-full max-w-9 place-items-center rounded-full " +
                      (active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground")
                    }
                  >
                    {active ? <Check className="size-4" /> : day.getDate()}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {streak.today
              ? "Today counts. Come back tomorrow to keep it going."
              : "Finish a chapter, quiz or focus session to count today."}
          </p>
        </>
      )}
    </Card>
  );
}
