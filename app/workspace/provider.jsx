"use client";

import React from "react";
import WorkspaceNavbar from "./_components/WorkspaceNavbar";
import { DashboardProvider } from "../../context/DashboardContext";
import { AIBrainStatusProvider } from "@/context/AIBrainStatusContext";
import { AIBrainStatusBanner } from "@/components/AIBrainStatusBanner";

function WorkspaceProvider({ children }) {
  return (
    <AIBrainStatusProvider>
      <DashboardProvider>
        <div className="w-full min-h-screen flex flex-col bg-background text-foreground transition-colors">
          <WorkspaceNavbar />
          <AIBrainStatusBanner />
          <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {children}
          </main>
        </div>
      </DashboardProvider>
    </AIBrainStatusProvider>
  );
}

export default WorkspaceProvider;
