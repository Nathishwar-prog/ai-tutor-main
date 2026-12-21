"use client";

import React, { useState, useEffect } from "react";
import { Search, Code, Palette, Zap, BookOpen } from "lucide-react";
import { Input } from "../../../@/components/ui/input";
import { Badge } from "../../../@/components/ui/badge";
import CheatsheetCard from "../_components/CheetSheetCard"; 

const mockCheatsheets = [
    {
        id: 1,
        name: "HTML5 Architecture",
        description: "Semantic elements, accessibility attributes, form validation, and SEO best practices.",
        icon: <Code className="h-4 w-4" />,
        linkPath: "/workspace/cheatsheet-folder/cheatsheets/html",
        benefits: ["Semantic markup structure", "WCAG accessibility", "Modern HTML5 input types"],
        advice: "Prefer semantic landmarks over generic div containers.",
    },
    {
        id: 2,
        name: "Modern CSS & Tailwind",
        description: "Flexbox, CSS Grid, container queries, :has() selectors, and design token integration.",
        icon: <Palette className="h-4 w-4" />,
        linkPath: "/workspace/cheatsheet-folder/cheatsheets/css",
        benefits: ["Responsive layout patterns", "Fluid typography systems", "Container query architectures"],
        advice: "Leverage OKLCH semantic tokens for seamless dark/light mode parity.",
    },
    {
        id: 3,
        name: "JavaScript ESNext",
        description: "Async/await patterns, Closures, Prototypes, Event Loop microtasks, and Web APIs.",
        icon: <Zap className="h-4 w-4" />,
        linkPath: "/workspace/cheatsheet-folder/cheatsheets/javascript",
        benefits: ["Memory leak avoidance", "Clean promise compositions", "Modular ES imports"],
        advice: "Avoid blocking the main thread during heavy operations using Web Workers.",
    },
    {
        id: 4,
        name: "Python 3.12+ Reference",
        description: "Type hints, generators, context managers, async IO, and data structures.",
        icon: <Code className="h-4 w-4" />,
        linkPath: "/workspace/cheatsheet-folder/cheatsheets/python",
        benefits: ["Type safety with mypy", "Memory-efficient generators", "Asynchronous concurrency"],
        advice: "Use structural pattern matching and dataclasses for robust schemas.",
    }
];

function CheatsheetMain() {
    const [cheatsheetList] = useState(mockCheatsheets);
    const [filteredCheatsheets, setFilteredCheatsheets] = useState(mockCheatsheets);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchQuery.trim() === "") {
                setFilteredCheatsheets(cheatsheetList);
            } else {
                const searchLower = searchQuery.toLowerCase();
                const filtered = cheatsheetList.filter((sheet) => 
                    sheet.name.toLowerCase().includes(searchLower) ||
                    sheet.description.toLowerCase().includes(searchLower)
                );
                setFilteredCheatsheets(filtered);
            }
        }, 200);

        return () => clearTimeout(timeoutId);
    }, [searchQuery, cheatsheetList]);

    return (
        <div className="space-y-6 pb-12">
            <div className="space-y-0.5 border-b border-border/70 pb-4">
                <div className="flex items-center gap-2">
                    <h1 className="font-bold text-2xl tracking-tight text-foreground">
                        Developer Cheatsheets
                    </h1>
                    <Badge variant="subtle" className="text-primary text-[10px]">Syntax Vault</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                    High-density language references, best practices, and code snippets
                </p>
            </div>

            {/* Search Input */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Search syntax guides by language or keyword..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs sm:text-sm"
                />
            </div>

            {filteredCheatsheets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/70 p-12 text-center bg-card/40 space-y-2">
                    <BookOpen className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                    <h4 className="text-sm font-semibold text-foreground">No cheatsheets match your query</h4>
                    <p className="text-xs text-muted-foreground">Try searching for HTML, CSS, JavaScript, or Python.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {filteredCheatsheets.map((sheet) => (
                        <CheatsheetCard key={sheet.id} cheatsheet={sheet} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default CheatsheetMain;
