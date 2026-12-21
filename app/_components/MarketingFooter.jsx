"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Github, Twitter, Linkedin } from "lucide-react";

export default function MarketingFooter() {
  return (
    <footer className="border-t border-border/70 bg-card/60 backdrop-blur-sm text-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10">
          
          {/* Brand & Mission */}
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight text-foreground leading-none">
                  KnowGrow
                </span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-0.5">
                  AI Academy
                </span>
              </div>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
              Adaptive engineering education powered by cognitive progression algorithms. Master software architecture, algorithms, and full-stack development with personalized pacing.
            </p>
            <div className="flex items-center gap-3 pt-1 text-muted-foreground">
              <span className="text-[11px] font-medium">Enterprise-ready learning intelligence</span>
            </div>
          </div>

          {/* Product Navigation */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Product
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/hub/product" className="hover:text-primary transition-colors">Platform Overview</Link>
              </li>
              <li>
                <Link href="/hub/features" className="hover:text-primary transition-colors">Core Features</Link>
              </li>
              <li>
                <Link href="/hub/pricing" className="hover:text-primary transition-colors">Membership Pricing</Link>
              </li>
              <li>
                <Link href="/workspace" className="hover:text-primary transition-colors">Learner Workspace</Link>
              </li>
            </ul>
          </div>

          {/* Resources & Studio */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              AI Tools
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/workspace/ai-quiz" className="hover:text-primary transition-colors">Assessment Generator</Link>
              </li>
              <li>
                <Link href="/workspace/doubt-clarification" className="hover:text-primary transition-colors">Doubt Clarification</Link>
              </li>
              <li>
                <Link href="/workspace/project-guidance" className="hover:text-primary transition-colors">Project Mentorship</Link>
              </li>
              <li>
                <Link href="/workspace/revision" className="hover:text-primary transition-colors">Spaced Revision Engine</Link>
              </li>
            </ul>
          </div>

          {/* Legal & Trust */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Trust & Legal
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/security/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/security/terms-conditions" className="hover:text-primary transition-colors">Terms of Service</Link>
              </li>
              <li>
                <Link href="/security/support" className="hover:text-primary transition-colors">Help & Community</Link>
              </li>
              <li>
                <Link href="/hub/contact" className="hover:text-primary transition-colors">Contact Support</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/60 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} KnowGrow AI Academy. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary inline-block" />
              All Systems Operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

