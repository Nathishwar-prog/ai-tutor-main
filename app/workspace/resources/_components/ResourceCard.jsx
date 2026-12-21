"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";

export default function ResourceCard({ title, description, icon: Icon, href }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group rounded-xl border border-border/70 bg-card p-5 shadow-sm hover:border-border hover:shadow-md transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center transition-transform group-hover:scale-105">
            <Icon className="h-4 w-4" />
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-60 group-hover:text-primary group-hover:opacity-100 transition-all" />
        </div>
        
        <h3 className="text-sm font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
          {title}
        </h3>
        
        <p className="text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
      </div>

      <div className="pt-4 mt-2 flex items-center text-[11px] font-medium text-primary">
        <span>View Resource</span>
        <ArrowUpRight className="h-3 w-3 ml-1" />
      </div>
    </a>
  );
}
