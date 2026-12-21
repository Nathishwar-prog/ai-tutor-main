"use client";

import React from 'react';
import { ShieldCheck, Lock, Database, User } from 'lucide-react';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Badge } from '@/components/ui/badge';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="text-center mb-12 space-y-2">
          <Badge variant="subtle" className="text-primary text-xs">
            Data Governance & Trust
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">Your trust, identity, and learning telemetry are protected.</p>
          <p className="text-xs text-muted-foreground">Last Updated: August 28, 2025</p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6 sm:p-10 shadow-sm space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-primary" />
              1. Our Commitment to Your Privacy
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Welcome to KnowGrow. We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains what information we collect, how we use it to adapt curriculum, and what rights you have. We do not sell your personal telemetry to third-party data brokers.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <Database className="w-5 h-5 text-primary" />
              2. Information We Collect
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              We collect information that you provide to us when registering, such as your name, email address, and authentication tokens via Clerk. We also collect cognitive learning signals (chapter completion time, quiz attempts, confidence ratings) purely to calibrate pedagogical recommendations.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-primary" />
              3. Data Security & Storage
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              All telemetry and account records are encrypted at rest and in transit via TLS 1.3. We implement role-based access control and continuous security reviews to ensure your learning progress remains confidential.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <User className="w-5 h-5 text-primary" />
              4. Your Data Rights
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              You maintain the right to inspect, export, or permanently delete your account history and generated courses at any time via your workspace profile settings or by reaching out to support.
            </p>
          </section>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
