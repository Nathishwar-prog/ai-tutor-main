"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import NotificationBell from "../workspace/_components/NotificationBell";
import { useIdentity, AccountMenu } from "@/components/account";
import { 
  Sparkles, Menu, X, ChevronDown, ArrowRight, 
  BookOpen, Layers, LayoutDashboard, LogOut
} from "lucide-react";
import GlobalThemeToggle from "./GlobalThemeToggle";
import { Button } from "@/components/ui/button";

export default function MarketingNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isLoaded } = useIdentity();


  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 15);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "Product", href: "/hub/product" },
    { label: "Features", href: "/hub/features" },
    { label: "Pricing", href: "/hub/pricing" },
    { label: "About", href: "/hub/about" },
    { label: "Contact", href: "/hub/contact" },
  ];

  return (
    <header onKeyDown={e=>{if(e.key==="Escape" && isMenuOpen){setIsMenuOpen(false);document.getElementById("home-toggle")?.focus();}}} className="fixed top-0 left-0 right-0 z-50 transition-all duration-200">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3">Skip to content</a>
      <div className={`mx-auto transition-all duration-200 ${scrolled ? "bg-card/85 backdrop-blur-md border-b border-border/70 shadow-sm py-2.5" : "bg-transparent py-4"}`}>
        <div className="max-w-7xl mx-auto px-2 min-[380px]:px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Brand Mark */}
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2.5 group">
            <img src="/knowgrow.svg" alt="" width="40" height="40" className="size-10 shrink-0 rounded-lg ring-1 ring-black/5 transition-transform group-hover:scale-105" />
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-foreground leading-none">
                KnowGrow
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mt-0.5">
                AI Academy
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-secondary/40 backdrop-blur-sm border border-border/60 rounded-full px-3 py-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Actions & Auth */}
          <div className="hidden lg:flex items-center gap-3">
            <GlobalThemeToggle />
            
            {isLoaded && user ? (
              <div className="flex items-center gap-2">
                <NotificationBell /><AccountMenu />
                <Button asChild size="sm" className="gap-1.5 text-xs h-8"><Link href="/workspace">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    Dashboard
                  </Link></Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm" className="text-xs h-8"><Link href="/sign-in">
                    Sign In
                  </Link></Button>
                <Button asChild size="sm" className="text-xs h-8 gap-1.5 shadow-sm"><Link href="/sign-up">
                    Get Started Free <ArrowRight className="h-3 w-3" />
                  </Link></Button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-0 sm:gap-1">
            {user && <><NotificationBell /><AccountMenu /></>}
            <GlobalThemeToggle />
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1.5 rounded-lg border border-border/70 text-foreground hover:bg-muted"
              id="home-toggle" aria-expanded={isMenuOpen} aria-label="Toggle navigation"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMenuOpen && (
        <div className="lg:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain bg-card backdrop-blur-xl border-b border-border/80 px-4 py-4 space-y-3 shadow-xl">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-foreground hover:bg-muted"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-border/60 flex flex-col gap-2">
            {isLoaded && user ? (
              <Link href="/workspace" onClick={() => setIsMenuOpen(false)}>
                <Button className="w-full text-xs gap-2">
                  <LayoutDashboard className="h-4 w-4" /> Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/sign-in" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="outline" className="w-full text-xs">
                    Sign In
                  </Button>
                </Link>
                <Link href="/sign-up" onClick={() => setIsMenuOpen(false)}>
                  <Button className="w-full text-xs">
                    Get Started Free
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
