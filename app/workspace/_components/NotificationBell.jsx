"use client";

import { Bell, BookOpen, CheckCheck, ListChecks, Timer, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useLearning } from "../../../context/LearningContext";

export default function NotificationBell() {
  const {feed,error,refresh,markRead,loadMore} = useLearning();
  const unread = feed?.unread ?? 0;
  return <Sheet onOpenChange={open => open && refresh()}>
    <SheetTrigger asChild>
      <Button aria-label={"Notifications, " + unread + " unread"} size="icon" variant="ghost" className="relative size-10 rounded-full">
        <Bell className="size-5" />
        {unread > 0 && <span className="absolute -right-1 top-0 min-w-4 rounded-full bg-primary px-1 text-[11px] leading-4 text-primary-foreground">
          {unread > 99 ? "99+" : unread}
        </span>}
      </Button>
    </SheetTrigger>
    <SheetContent className="w-full gap-0 sm:max-w-md">
      <div className="border-b p-5">
        <SheetTitle>Notifications</SheetTitle>
        <SheetDescription aria-live="polite" className="mt-1">{unread} unread · Learning activity and awards</SheetDescription>
        <Button className="mt-3" variant="outline" size="sm" disabled={!unread} onClick={()=>markRead("all")}>
          <CheckCheck /> Mark all as read
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {error && <div role="alert" className="p-5 text-sm">Updates unavailable. <Button variant="link" onClick={refresh}>Retry</Button></div>}
        {!feed && !error && <p role="status" className="p-6">Loading notifications…</p>}
        {feed?.total === 0 && <div className="space-y-2 px-8 py-16 text-center">
          <Bell className="mx-auto mb-4 text-primary" />
          <h3 className="font-semibold">You’re all caught up</h3>
          <p className="text-sm text-muted-foreground">Your next lesson, quiz or achievement will appear here.</p>
        </div>}
        <ul className="divide-y">
          {feed?.items.map(item => {
            const award = item.kind === "achievement";
            const Icon = award ? Trophy : item.kind.startsWith("quiz") ? ListChecks : item.kind === "focus_complete" ? Timer : BookOpen;
            return <li key={item.key} className={"flex gap-3 p-5 " + (item.read ? "" : "bg-primary/5")}>
              <Icon className={"mt-1 size-5 shrink-0 " + (award ? "text-amber-600 dark:text-amber-400" : "text-primary")} />
              <div className="min-w-0 flex-1 space-y-1 text-sm [overflow-wrap:anywhere]">
                {award && <p className="text-xs font-medium text-primary">Achievement unlocked</p>}
                <p className="font-semibold">{item.title}</p>
                {item.detail && <p className="text-muted-foreground">{item.detail}</p>}
                <time dateTime={item.time} className="block text-xs text-muted-foreground">{new Date(item.time).toLocaleString()}</time>
                {!item.read && <button onClick={()=>markRead(item.key)} className="min-h-8 text-xs font-medium text-primary hover:underline">Mark as read</button>}
              </div>
              {!item.read && <span aria-label="Unread" className="mt-2 size-2 rounded-full bg-primary" />}
            </li>;
          })}
        </ul>
        {feed && feed.items.length < Math.min(500,feed.total) && <Button className="m-5" variant="outline" onClick={loadMore}>Older notifications</Button>}
      </div>
    </SheetContent>
  </Sheet>;
}
