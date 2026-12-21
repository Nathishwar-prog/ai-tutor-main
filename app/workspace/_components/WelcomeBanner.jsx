"use client";

import React, { useContext } from "react";

import { UserDetailContext } from "../../../context/UserDetailContext";
import { useIdentity } from "@/components/account";
import { Sparkles } from "lucide-react";

function WelcomeBanner() {
  const { user } = useIdentity();
  const { userDetail } = useContext(UserDetailContext) || {};
  const firstName =
    userDetail?.name?.split(" ")[0] || user?.firstName || "Learner";

  return (
    <div className="mb-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Welcome back, {firstName}
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="w-3 h-3" /> Ready to learn
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WelcomeBanner;
