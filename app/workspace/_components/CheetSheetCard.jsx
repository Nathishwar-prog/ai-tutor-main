"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Zap, ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const CheatsheetCard = ({ cheatsheet }) => {
    return (
        <Link href={cheatsheet.linkPath} className="block group">
            <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm hover:border-border hover:shadow-md transition-all flex flex-col justify-between h-full space-y-4">
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                            {cheatsheet.name}
                        </h3>
                        <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center flex-shrink-0">
                            {cheatsheet.icon}
                        </div>
                    </div>
                    
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {cheatsheet.description}
                    </p>

                    {/* Benefits */}
                    <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-primary uppercase tracking-wider block">
                            Key Focus:
                        </span>
                        <ul className="space-y-1 text-xs text-foreground/90">
                            {cheatsheet.benefits.slice(0, 2).map((benefit, index) => (
                                <li key={index} className="flex items-center gap-2 truncate">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                                    <span className="truncate">{benefit}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className="pt-3 border-t border-border/50 flex items-center justify-between text-xs font-semibold text-primary">
                    <span>Explore Syntax Guide</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
            </div>
        </Link>
    );
};

export default CheatsheetCard;
