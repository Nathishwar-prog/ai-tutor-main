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
        <div className='w-full min-h-screen flex flex-col'>
          <WorkspaceNavbar />
          <AIBrainStatusBanner />
          <div className='flex-1 p-6 md:p-10'>
            {children}
          </div>
        </div>
      </DashboardProvider>
    </AIBrainStatusProvider>
  );
}

export default WorkspaceProvider;
