"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { cn } from "../../@/lib/utils";

export function LampNavBar({ items, className }) {
  const [activeTab, setActiveTab] = useState(items[0]?.name || "");

  return (
    <nav
      className={cn(
        "relative z-40",
        className
      )}
    >
      <div className="flex items-center gap-1 bg-card/80 dark:bg-card/60 border border-border/80 backdrop-blur-md p-1 rounded-full shadow-xs">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.name;

          return (
            <Link
              key={item.name}
              href={item.url}
              onClick={() => setActiveTab(item.name)}
              className={cn(
                "relative cursor-pointer text-sm font-medium px-4 py-1.5 rounded-full transition-colors duration-150",
                "text-muted-foreground hover:text-foreground",
                isActive && "text-foreground font-semibold"
              )}
            >
              <div className="flex items-center gap-2">
                <span>{item.name}</span>
                {Icon && <Icon className="w-4 h-4 opacity-75" />}
              </div>

              {isActive && (
                <motion.div
                  layoutId="active-pill"
                  className="absolute inset-0 w-full bg-primary/12 dark:bg-primary/20 border border-primary/25 rounded-full -z-10"
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 30,
                  }}
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
