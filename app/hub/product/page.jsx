"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
    Brain,
    Target,
    MessageCircle,
    FolderKanban,
    BarChart3,
    Sparkles,
    ArrowRight,
    CheckCircle,
    GraduationCap,
    Code,
    Users,
    Zap,
    Play,
    BookOpen,
    Trophy,
    Clock,
    Shield,
    Rocket
} from "lucide-react";
import MarketingNav from "../../_components/MarketingNav";
import MarketingFooter from "../../_components/MarketingFooter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function useOnScreen(options = { threshold: 0.15 }) {
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        }, options);
        if (ref.current) observer.observe(ref.current);
        return () => observer.disconnect();
    }, [options]);

    return [ref, isVisible];
}

const features = [
    {
        icon: Brain,
        title: "AI Course Generator",
        description: "Specify any subject or framework, and our model synthesizes a complete, chapter-by-chapter curriculum with code labs.",
        details: [
            "Natural language topic ingestion",
            "Structured chapter objectives",
            "Dynamic difficulty calibration",
            "YouTube demonstration sync"
        ]
    },
    {
        icon: Target,
        title: "Adaptive Knowledge Quizzes",
        description: "Evaluations that dynamically adjust challenge based on your response cadence and error patterns.",
        details: [
            "Dynamic complexity scaling",
            "Instant contextual explanations",
            "Spaced retention tracking",
            "Comprehension analytics"
        ]
    },
    {
        icon: FolderKanban,
        title: "Project Guidance AI",
        description: "End-to-end architectural blueprints and milestone roadmaps to turn concepts into real-world software products.",
        details: [
            "Curated tech stack selection",
            "Sprint-based milestone checkpoints",
            "Architecture best practices",
            "Exportable project roadmaps"
        ]
    },
    {
        icon: MessageCircle,
        title: "Doubt Clarification Tutor",
        description: "24/7 dedicated AI tutor that understands exactly where you are in the syllabus and provides step-by-step assistance.",
        details: [
            "Context-aware explanations",
            "Line-by-line code troubleshooting",
            "Syntax-highlighted code blocks",
            "Suggested learning accelerators"
        ]
    },
    {
        icon: BarChart3,
        title: "Skill Mastery Analytics",
        description: "Deep visibility into weak concepts, study streaks, active focus timers, and module progression.",
        details: [
            "Two-column progress hub",
            "Weak concept review triggers",
            "Pomodoro study cycle timer",
            "Verified certificate credentials"
        ]
    },
    {
        icon: Sparkles,
        title: "Unified Workspace Studio",
        description: "All your courses, quizzes, notes, doubt chats, and study accelerator tools integrated into one sleek console.",
        details: [
            "Obsidian slate dark mode parity",
            "Zero clutter executive layout",
            "Offline state tolerance",
            "Cross-device responsiveness"
        ]
    }
];

const useCases = [
    {
        icon: GraduationCap,
        title: "Computer Science Students",
        description: "Master algorithms, systems programming, and full-stack software development with guided labs.",
        stat: "2.4x",
        statLabel: "Faster comprehension"
    },
    {
        icon: Code,
        title: "Professional Developers",
        description: "Quickly ramp up on unfamiliar languages, distributed systems patterns, and cloud platforms.",
        stat: "500+",
        statLabel: "Tech domains"
    },
    {
        icon: Users,
        title: "Engineering Switchers",
        description: "Transition into tech roles with structured, milestone-oriented project blueprints.",
        stat: "92%",
        statLabel: "Mastery retention"
    }
];

function FeatureCard({ feature, index }) {
    const [ref, isVisible] = useOnScreen();
    const Icon = feature.icon;

    return (
        <div
            ref={ref}
            className={`rounded-xl border border-border/70 bg-card overflow-hidden shadow-sm hover:border-border transition-all duration-500 flex flex-col justify-between ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
            style={{ transitionDelay: `${index * 80}ms` }}
        >
            <div className="p-6">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-1.5">{feature.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
            </div>
            <div className="p-6 pt-0 border-t border-border/50 mt-4">
                <ul className="space-y-2 pt-4">
                    {feature.details.map((detail, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-xs text-foreground/90">
                            <CheckCircle className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                            <span>{detail}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

export default function ProductPage() {
    const [heroRef, heroVisible] = useOnScreen();

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <MarketingNav />

            <main className="flex-1 pt-24 pb-20">
                {/* Hero */}
                <section ref={heroRef} className="py-16 text-center px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-4">
                    <div className={`transition-all duration-700 ${heroVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
                        <Badge variant="subtle" className="text-primary font-semibold text-xs mb-3">
                            Platform Architecture
                        </Badge>
                        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
                            The Cognitive AI Engineering Academy
                        </h1>
                        <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto mt-3 leading-relaxed">
                            KnowGrow unifies syllabus synthesis, interactive video labs, adaptive assessment gating, and 24/7 doubt resolution into an integrated learning workspace.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-6">
                            <Link href="/workspace">
                                <Button className="gap-2 text-xs h-10 shadow-sm">
                                    Launch Workspace <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </Link>
                            <Link href="/hub/pricing">
                                <Button variant="outline" className="text-xs h-10">
                                    View Pricing Plans
                                </Button>
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Core Capabilities */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                            Engineered for High-Retention Learning
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                            Six synchronized modules working together to accelerate your mastery
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature, index) => (
                            <FeatureCard key={index} feature={feature} index={index} />
                        ))}
                    </div>
                </section>

                {/* Use Cases */}
                <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-bold tracking-tight text-foreground">
                            Built for Modern Developers
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                            Proven across university learners, bootcamp graduates, and seasoned architects
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {useCases.map((uc, i) => {
                            const Icon = uc.icon;
                            return (
                                <div key={i} className="rounded-xl border border-border/70 bg-card p-6 shadow-sm flex flex-col justify-between">
                                    <div>
                                        <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mb-4">
                                            <Icon className="h-4 w-4" />
                                        </div>
                                        <h3 className="text-base font-bold text-foreground mb-1">{uc.title}</h3>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{uc.description}</p>
                                    </div>
                                    <div className="pt-6 border-t border-border/50 mt-6">
                                        <span className="text-2xl font-bold text-primary block">{uc.stat}</span>
                                        <span className="text-[11px] text-muted-foreground uppercase tracking-wider">{uc.statLabel}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Bottom CTA */}
                <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-8 sm:p-12 text-center space-y-4">
                        <Badge variant="subtle" className="text-primary font-semibold text-xs">
                            Start Your Journey
                        </Badge>
                        <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                            Ready to Experience AI-Driven Learning?
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-xl mx-auto">
                            Join learners worldwide who generate personalized courses and accelerate their coding proficiency with KnowGrow.
                        </p>
                        <div className="pt-2">
                            <Link href="/workspace">
                                <Button className="gap-2 text-xs h-10 shadow-sm">
                                    Get Started Free <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <MarketingFooter />
        </div>
    );
}
