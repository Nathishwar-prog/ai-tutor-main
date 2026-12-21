"use client";

import React from 'react';
import { Check, Star, ArrowRight, BookOpen, Award, Sparkles, Shield, Zap } from 'lucide-react';
import Link from 'next/link';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 pt-24 pb-20">
        {/* Header Hero */}
        <section className="text-center py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-3">
          <Badge variant="subtle" className="text-primary font-semibold text-xs">
            KnowGrow plans
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            Choose your learning plan
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Choose the pace that matches your learning goals. All tiers include full access to personalized curriculum generation and AI tutoring.
          </p>
        </section>

        {/* Pricing Matrix */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">

            {/* Pay Per Course */}
            <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:border-border transition-all">
              <div className="space-y-5">
                <div>
                  <h3 className="text-xl font-bold text-foreground">Single Course Track</h3>
                  <p className="text-xs text-muted-foreground mt-1">Focus on mastering one specific framework or domain.</p>
                </div>

                <div className="flex items-baseline gap-1 pt-2">
                  <span className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">$49</span>
                  <span className="text-xs text-muted-foreground">/ one-time payment</span>
                </div>

                <div className="border-t border-border/60 pt-5 space-y-3">
                  <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block">
                    What's included:
                  </span>
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Full lifetime access to 1 personalized course</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Interactive code checkpoints & solution tests</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Curated video demonstrations and readings</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Verified Certificate of Completion</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-8">
                <Link href="/workspace">
                  <Button variant="outline" className="w-full text-sm h-11">
                    Explore Single Course
                  </Button>
                </Link>
              </div>
            </div>

            {/* KnowGrow Pro - Featured */}
            <div className="rounded-2xl border-2 border-primary/60 bg-card p-6 sm:p-8 flex flex-col justify-between shadow-lg relative">
              <div className="absolute -top-3 right-6">
                <Badge className="bg-primary text-primary-foreground font-semibold text-[11px] px-3 shadow-sm">
                  Most Popular
                </Badge>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground">KnowGrow Pro</h3>
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Unlimited course generation, tutoring, and project mentorship.</p>
                </div>

                <div className="flex items-baseline gap-1 pt-2">
                  <span className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">$29</span>
                  <span className="text-xs text-muted-foreground">/ month, billed annually</span>
                </div>

                <div className="border-t border-border/60 pt-5 space-y-3">
                  <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block">
                    Everything in Single Track, plus:
                  </span>
                  <ul className="space-y-3 text-sm text-foreground/90 font-medium">
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Unlimited AI Course Generations across any topic</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>24/7 Contextual AI Doubt Clarification tutor</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Project Guidance AI Architecture blueprints</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Adaptive Spaced Repetition & Weak Concept drills</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                      <span>Priority LLM inference queue & early feature access</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="pt-8">
                <Link href="/workspace">
                  <Button className="w-full text-sm h-11 gap-1.5 shadow-sm">
                    Start 14-Day Free Trial <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
                <p className="text-[11px] text-muted-foreground text-center mt-2.5">
                  No credit card required to begin · Cancel anytime
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Guarantees */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
            <div className="space-y-1.5 p-4 rounded-lg border border-border/60 bg-muted/20">
              <Shield className="h-5 w-5 text-primary mx-auto mb-1" />
              <h4 className="text-xs font-semibold text-foreground">Verified Pedagogy</h4>
              <p className="text-[11px] text-muted-foreground">Every chapter is structured around Bloom's revised learning taxonomy.</p>
            </div>
            <div className="space-y-1.5 p-4 rounded-lg border border-border/60 bg-muted/20">
              <Zap className="h-5 w-5 text-primary mx-auto mb-1" />
              <h4 className="text-xs font-semibold text-foreground">Dynamic Calibration</h4>
              <p className="text-[11px] text-muted-foreground">Assessments calibrate difficulty according to your retention pace.</p>
            </div>
            <div className="space-y-1.5 p-4 rounded-lg border border-border/60 bg-muted/20">
              <Award className="h-5 w-5 text-primary mx-auto mb-1" />
              <h4 className="text-xs font-semibold text-foreground">Verified Proof of Work</h4>
              <p className="text-[11px] text-muted-foreground">Earn completion credentials backed by concrete code challenge benchmarks.</p>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
