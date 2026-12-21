"use client";

import React, { useContext } from "react";
import NotificationBell from "./NotificationBell";
import { UserDetailContext } from "../../../context/UserDetailContext";
import { useUser } from "@clerk/nextjs";
import { Sparkles } from "lucide-react";

function WelcomeBanner() {
  const { user } = useUser();
  const { userDetail } = useContext(UserDetailContext) || {};
  const firstName = userDetail?.name?.split(" ")[0] || user?.firstName || "Learner";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-card via-card to-primary/10 p-6 sm:p-8 mb-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Welcome back, {firstName}
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="w-3 h-3" /> Ready to learn
            </span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Pick up your last lesson or explore a new course.
          </p>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center">
          <NotificationBell />
        </div>
      </div>
    </div>
  );
}

export default WelcomeBanner;
