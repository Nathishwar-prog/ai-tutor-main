"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";

export default function ResourcePageLayout({ title, description, children }) {
  return (
    <div className="space-y-6 pb-12">
      <header className="space-y-2 border-b border-border/70 pb-4">
        <Badge variant="subtle" className="text-primary text-[10px]">
          Engineering References
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
          {description}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {children}
      </div>
    </div>
  );
}
