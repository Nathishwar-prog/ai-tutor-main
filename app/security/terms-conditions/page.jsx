"use client";

import React from 'react';
import { FileText, UserCheck, Copyright, Ban, AlertTriangle, Gavel } from 'lucide-react';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Badge } from '@/components/ui/badge';

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <MarketingNav />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="text-center mb-12 space-y-2">
          <Badge variant="subtle" className="text-primary text-xs">
            Terms of Service
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Terms & Conditions
          </h1>
          <p className="text-sm text-muted-foreground">Please review these platform terms prior to creating courses or using AI tools.</p>
          <p className="text-xs text-muted-foreground">Last Updated: August 28, 2025</p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-6 sm:p-10 shadow-sm space-y-8">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-primary" />
              1. Acceptance of Terms
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              By accessing or using KnowGrow ("Service"), you agree to be bound by these Terms and Conditions. These apply to all visitors, learners, and enterprise users. If you disagree with any part of these terms, please discontinue use.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-primary" />
              2. User Accounts & Responsibilities
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              When creating an account, you must provide accurate, complete information. You are responsible for maintaining the confidentiality of your session tokens and password. You may not share accounts or circumvent rate limits.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <Copyright className="w-5 h-5 text-primary" />
              3. Intellectual Property
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              The platform, brand assets, proprietary cognitive gating models, and original interface components are the exclusive property of KnowGrow. Courses and code solutions generated for you belong to you for personal and professional educational use.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <Ban className="w-5 h-5 text-primary" />
              4. Prohibited Uses
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              You agree not to use the Service to generate malicious code, engage in automated denial-of-service attacks, reverse engineer AI API pipelines, or scrape platform data beyond documented interfaces.
            </p>
          </section>

          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2.5">
              <Gavel className="w-5 h-5 text-primary" />
              5. Termination & Modifications
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              We reserve the right to suspend accounts that violate these guidelines. We may update terms periodically; continued usage constitutes acceptance of modified terms.
            </p>
          </section>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
