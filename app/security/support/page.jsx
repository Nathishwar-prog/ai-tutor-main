"use client";

import React from 'react';
import { Search, MessageSquare, BookOpen, Users, LifeBuoy, ChevronRight, Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function CommunitySupport() {
  const faqItems = [
    { q: "How do I reset my password?", a: "You can reset your account credentials through Clerk authentication by clicking 'Forgot Password' on the sign-in modal." },
    { q: "Can I access my generated courses offline?", a: "An active internet connection is currently required to fetch dynamic content, stream videos, and synchronize chapter progress." },
    { q: "How does the AI personalization model work?", a: "Our recommendation gate and cognitive confidence algorithms observe completion speed, confidence feedback, and quiz results to reinforce weak concepts." },
    { q: "How do I upgrade to KnowGrow Pro?", a: "Visit the Membership Pricing page or the Upgrade Accelerator in your workspace settings to activate unlimited course generation." },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="text-center mb-12 space-y-2">
          <Badge variant="subtle" className="text-primary text-xs">
            Help Desk
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Platform Help & Knowledge Base
          </h1>
          <p className="text-sm text-muted-foreground">Find quick solutions to common questions or reach our support desk.</p>
        </div>

        {/* Quick FAQ Grid */}
        <div className="rounded-xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-foreground">Frequently Asked Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqItems.map((item, idx) => (
              <div key={idx} className="p-4 rounded-lg border border-border/60 bg-muted/20 space-y-1.5">
                <h3 className="text-xs font-semibold text-foreground">{item.q}</h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Direct Channel Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          <div className="p-6 rounded-xl border border-border/70 bg-card shadow-sm space-y-3">
            <Mail className="h-6 w-6 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Email Support</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Direct line to our technical engineering team</p>
            </div>
            <a 
              href="mailto:admin@knowgrow.com"
              className="text-xs text-primary font-medium hover:underline inline-block pt-1"
            >
              admin@knowgrow.com
            </a>
          </div>

          <div className="p-6 rounded-xl border border-border/70 bg-card shadow-sm space-y-3">
            <Users className="h-6 w-6 text-primary" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Community Chat</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Engage with thousands of active learners</p>
            </div>
            <Link 
              href="/hub/contact"
              className="text-xs text-primary font-medium hover:underline inline-block pt-1"
            >
              View Community Groups →
            </Link>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
