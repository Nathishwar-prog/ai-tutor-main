"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Linkedin, Github, ArrowRight, Target, Lightbulb, Users, Sparkles } from 'lucide-react';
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

export default function AboutPage() {
    const [storyRef, isStoryVisible] = useOnScreen();
    const [founderRef, isFounderVisible] = useOnScreen();
    const [valuesRef, isValuesVisible] = useOnScreen();

    const values = [
        { icon: <Target className="h-5 w-5 text-primary" />, title: "Pedagogy-First Engineering", description: "We believe AI in education must enhance cognitive retention, not replace critical problem-solving." },
        { icon: <Lightbulb className="h-5 w-5 text-primary" />, title: "Adaptive Progression", description: "Eliminate artificial pacing barriers. Learn as rapidly as your mastery permits." },
        { icon: <Users className="h-5 w-5 text-primary" />, title: "Open Engineering Community", description: "Foster peer validation, open-source code checkpoints, and transparent knowledge sharing." },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <MarketingNav />

            <main className="flex-1 pt-24 pb-20">
                {/* Hero */}
                <section className="py-16 text-center px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-3">
                    <Badge variant="subtle" className="text-primary font-semibold text-xs">
                        Our Mission
                    </Badge>
                    <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
                        Democratizing Technical Mastery Through Cognitive AI
                    </h1>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                        KnowGrow was created to replace static, one-size-fits-all programming tutorials with an active AI mentor that calibrates to your personal learning velocity.
                    </p>
                </section>

                {/* Our Story */}
                <section ref={storyRef} className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid md:grid-cols-2 gap-10 items-center">
                        <div className={`space-y-4 transition-all duration-700 ${isStoryVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'}`}>
                            <Badge variant="outline" className="text-xs">
                                Background
                            </Badge>
                            <h2 className="text-2xl font-bold text-foreground">Why We Built KnowGrow</h2>
                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                Traditional online courses suffer from an 85% abandonment rate because students encounter blockers without personalized assistance or get bored by concepts they already know.
                            </p>
                            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                By synthesizing live curriculum with contextual AI doubt tutors, spaced repetition, and real code checkpoints, we provide an adaptive environment where students build verifiable skills.
                            </p>
                        </div>
                        <div className={`rounded-xl border border-border/70 bg-card p-8 shadow-sm text-center transition-all duration-700 ${isStoryVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
                            <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mx-auto mb-4">
                                <Sparkles className="h-8 w-8" />
                            </div>
                            <h3 className="text-lg font-bold text-foreground">Adaptive Intelligence</h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                                Every learning path is uniquely constructed using Bloom's taxonomy and real-time comprehension telemetry.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Founder Section */}
                <section ref={founderRef} className="py-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className={`rounded-xl border border-border/70 bg-card p-8 shadow-sm transition-all duration-700 ${isFounderVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
                        <div className="h-16 w-16 rounded-full bg-primary/10 text-primary font-bold text-xl flex items-center justify-center mx-auto mb-3 border border-primary/20">
                            NC
                        </div>
                        <h3 className="text-xl font-bold text-foreground">Nathishwar C</h3>
                        <p className="text-xs font-semibold text-primary">Founder & Engineering Lead</p>
                        <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto mt-3 leading-relaxed">
                            "Technology's highest calling is augmenting human intellect. With KnowGrow, we're building a platform where curious minds can master any engineering discipline with guided clarity."
                        </p>
                        <div className="flex justify-center gap-4 mt-5">
                            <a 
                                href="https://www.linkedin.com/in/nathishwar/" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                            >
                                <Linkedin className="h-4 w-4" /> LinkedIn
                            </a>
                            <a 
                                href="https://github.com/Nathishwar-prog" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1.5"
                            >
                                <Github className="h-4 w-4" /> GitHub
                            </a>
                        </div>
                    </div>
                </section>

                {/* Values */}
                <section ref={valuesRef} className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-10">
                        <h2 className="text-2xl font-bold text-foreground">Our Guiding Tenets</h2>
                        <p className="text-xs text-muted-foreground mt-1">Core principles driving product and algorithmic development</p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-6">
                        {values.map((v, i) => (
                            <div key={i} className="rounded-xl border border-border/70 bg-card p-6 shadow-sm">
                                <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mb-3">
                                    {v.icon}
                                </div>
                                <h3 className="text-base font-bold text-foreground mb-1">{v.title}</h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">{v.description}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>

            <MarketingFooter />
        </div>
    );
}
