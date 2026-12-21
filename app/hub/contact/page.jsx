"use client";

import React, { useRef } from 'react';
import { Linkedin, Github, MessageSquare, Instagram, Send, Users, ShieldCheck, Mail, Phone, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import MarketingNav from '../../_components/MarketingNav';
import MarketingFooter from '../../_components/MarketingFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function ContactPage() {
    const communityRef = useRef(null);
    const adminRef = useRef(null);

    const scrollTo = (ref) => {
        ref.current?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            <MarketingNav />

            <main className="flex-1 pt-24 pb-20">
                {/* Hero */}
                <section className="py-16 text-center px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-3">
                    <Badge variant="subtle" className="text-primary font-semibold text-xs">
                        Support & Community
                    </Badge>
                    <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
                        Connect with the KnowGrow Team
                    </h1>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                        Whether you need assistance with enterprise seats, student verification, or technical doubt resolution, our support team and developer community are ready to assist.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => scrollTo(communityRef)}
                            className="gap-2 text-xs h-9"
                        >
                            <Users className="h-4 w-4 text-primary" /> Community Channels
                        </Button>
                        <Button 
                            size="sm" 
                            onClick={() => scrollTo(adminRef)}
                            className="gap-2 text-xs h-9 shadow-sm"
                        >
                            <ShieldCheck className="h-4 w-4" /> Direct Support
                        </Button>
                    </div>
                </section>

                {/* Community Channels */}
                <section ref={communityRef} className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <h2 className="text-2xl font-bold text-foreground">Active Community Channels</h2>
                    <p className="text-xs text-muted-foreground mt-1 mb-8 max-w-lg mx-auto">
                        Ask questions, share code solutions, and engage with fellow engineers worldwide.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                        <a 
                            href="https://chat.whatsapp.com/BoTkCUH5DCDBk22ApdYl1D" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 group"
                        >
                            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                <MessageSquare className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-foreground">WhatsApp</span>
                        </a>

                        <a 
                            href="https://t.me/skilldevelopersteam" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 group"
                        >
                            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                <Send className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-foreground">Telegram</span>
                        </a>

                        <a 
                            href="https://www.instagram.com/knowgrow.ai/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 group"
                        >
                            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                <Instagram className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-foreground">Instagram</span>
                        </a>

                        <a 
                            href="https://www.linkedin.com/company/knowgrow/" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 group"
                        >
                            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                <Linkedin className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-foreground">LinkedIn</span>
                        </a>

                        <a 
                            href="https://github.com/Nathishwar-prog" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="p-5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 group"
                        >
                            <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                                <Github className="h-5 w-5" />
                            </div>
                            <span className="text-xs font-semibold text-foreground">GitHub</span>
                        </a>
                    </div>
                </section>

                {/* Direct Support */}
                <section ref={adminRef} className="py-12 max-w-xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="rounded-xl border border-border/70 bg-card p-6 sm:p-8 shadow-sm space-y-4">
                        <div className="text-center space-y-1">
                            <h2 className="text-xl font-bold text-foreground">Direct Support Desk</h2>
                            <p className="text-xs text-muted-foreground">
                                For billing, subscriptions, or student verification inquiries.
                            </p>
                        </div>

                        <div className="space-y-3 pt-2">
                            <a 
                                href="mailto:nathishwarc@gmail.com" 
                                className="flex items-center gap-3.5 p-3.5 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40 transition-colors"
                            >
                                <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                                    <Mail className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-semibold text-foreground block">Email Support</span>
                                    <span className="text-[11px] text-muted-foreground">admin@knowgrow.com</span>
                                </div>
                            </a>

                            <a 
                                href="https://chat.whatsapp.com/BoTkCUH5DCDBk22ApdYl1D" 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-3.5 p-3.5 rounded-lg border border-border/60 bg-muted/20 hover:bg-muted/40 transition-colors"
                            >
                                <div className="h-9 w-9 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                                    <Phone className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <span className="text-xs font-semibold text-foreground block">WhatsApp Direct Chat</span>
                                    <span className="text-[11px] text-muted-foreground">Instant messaging support</span>
                                </div>
                            </a>
                        </div>
                    </div>
                </section>
            </main>

            <MarketingFooter />
        </div>
    );
}
