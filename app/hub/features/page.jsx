"use client";

import React, { useState, useEffect, useRef } from 'react';
import { BrainCircuit, BookOpen, Users, BarChart3, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const useOnScreen = (options = { threshold: 0.2 }) => {
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.unobserve(entry.target);
            }
        }, options);

        if (ref.current) observer.observe(ref.current);
        return () => observer.disconnect();
    }, [options]);

    return [ref, isVisible];
};

const FeatureSection = ({ feature, index }) => {
    const [ref, isVisible] = useOnScreen({ threshold: 0.25 });
    const isOdd = index % 2 !== 0;

    return (
        <div ref={ref} className="grid md:grid-cols-2 gap-10 items-center">
            <div className={`transition-all duration-700 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'} ${isOdd ? 'md:order-2' : ''}`}>
                <div className="p-8 rounded-xl bg-card border border-border/70 shadow-sm flex items-center justify-center min-h-[240px]">
                    <div className="h-20 w-20 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                        {feature.icon}
                    </div>
                </div>
            </div>
            <div className={`transition-all duration-700 ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-6'} ${isOdd ? 'md:order-1' : ''}`}>
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mb-3">
                    {feature.icon}
                </div>
                <h2 className="text-2xl font-bold text-foreground mb-2">{feature.title}</h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4">{feature.description}</p>
                <ul className="space-y-2">
                    {feature.points.map((point, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-xs text-foreground/90">
                            <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                            <span>{point}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default function FeaturesPage() {
    const featuresData = [
        {
            icon: <BrainCircuit className="h-8 w-8 text-primary" />,
            title: "Adaptive Cognitive Progression",
            description: "No two developers learn at identical speeds. Our pedagogy engine dynamically structures topics based on your verified retention and hands-on exercises.",
            points: [
                "Curriculum automatically recalibrates upon every chapter completion.",
                "Reinforce weak conceptual areas before advancing to complex architecture.",
                "Accelerate through foundations you have already mastered."
            ]
        },
        {
            icon: <BookOpen className="h-8 w-8 text-primary" />,
            title: "Hands-on Code Checkpoints",
            description: "Passive consumption leads to rapid forgetting. KnowGrow pairs every theoretical concept with concrete code challenges, syntax highlighters, and test benchmarks.",
            points: [
                "Syntax-highlighted code blocks with one-click copy and execution notes.",
                "Formative challenges that validate understanding immediately.",
                "Direct alignment between lecture theory and architectural implementations."
            ]
        },
        {
            icon: <Users className="h-8 w-8 text-primary" />,
            title: "24/7 Context-Aware Tutor",
            description: "Never stay blocked on a compiler error or architectural dilemma. Our tutor retains full awareness of your current module and code context.",
            points: [
                "Zero hallucinated abstractions; grounded in the course curriculum.",
                "Provides line-by-line debugging analysis and recommended best practices.",
                "Suggested learning accelerators to unblock your workflow quickly."
            ]
        },
        {
            icon: <BarChart3 className="h-8 w-8 text-primary" />,
            title: "Executive Progress Analytics",
            description: "Inspect your learning trajectory through a 2-column analytics studio. Track daily streaks, study session counts, and concept mastery scores.",
            points: [
                "Visual retention dials and streak tracking to build learning consistency.",
                "Identifies weak concepts and automatically generates revision tasks.",
                "Benchmark completion milestones against production software requirements."
            ]
        },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <MarketingNav />

            <main className="flex-1 pt-24 pb-20">
                {/* Hero */}
                <section className="py-16 text-center px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-3">
                    <Badge variant="subtle" className="text-primary font-semibold text-xs">
                        Feature Suite
                    </Badge>
                    <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
                        Built for Deep Technical Comprehension
                    </h1>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                        Discover the intelligent features that make KnowGrow the premier learning studio for modern software engineers.
                    </p>
                </section>

                {/* Features Grid */}
                <section className="py-8">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
                        {featuresData.map((feature, index) => (
                            <FeatureSection 
                                key={index} 
                                feature={feature}
                                index={index} 
                            />
                        ))}
                    </div>
                </section>
                
                {/* CTA Banner */}
                <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
                    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-8 sm:p-12 text-center space-y-4">
                        <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                            Ready to Master Complex Engineering?
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                            Generate your first personalized curriculum in seconds and experience the KnowGrow difference.
                        </p>
                        <div className="pt-2">
                            <Link href="/workspace">
                                <Button className="gap-2 text-xs h-10 shadow-sm">
                                    Start Learning Free <ArrowRight className="h-3.5 w-3.5" />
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
