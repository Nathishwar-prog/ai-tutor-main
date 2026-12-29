"use client";

import React, { useState, useEffect, useRef } from "react";
import NotificationBell from "./NotificationBell";
import { AccountMenu } from "@/components/account";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { 
  LayoutDashboard, 
  Book, 
  Compass, 
  FileQuestion, 
  PencilRulerIcon, 
  BrainCircuit, 
  Lightbulb, 
  HelpCircle, 
  ChevronDown,
  Sparkles,
  FileText,
  Library,
  Menu,
  X,
  Plus
} from "lucide-react";
import { Button } from "../../../@/components/ui/button";
import AddNewCourseDialog from "./AddNewCourseDialog";
import GlobalThemeToggle from "../../_components/GlobalThemeToggle";

// --- Sub-component: NavLink ---
const NavLink = ({ title, icon: Icon, path, isActive, onboardingId }) => {
  return (
    <Link
      href={path} aria-current={isActive ? "page" : undefined}
      data-onboarding={onboardingId}
      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
        isActive 
          ? "bg-primary/10 text-primary font-semibold" 
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      }`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      <span>{title}</span>
    </Link>
  );
};

// --- Sub-component: NavDropdown ---
const NavDropdown = ({ label, items, pathname, icon: GroupIcon }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasActiveItem = items.some(item => 
    pathname === item.path || (item.path !== '/workspace' && pathname.startsWith(item.path))
  );

  return (
    <div className="relative" ref={dropdownRef} onKeyDown={e=>{ if(e.key==="Escape"){setIsOpen(false); dropdownRef.current.querySelector("button").focus();} }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) setIsOpen(false);}}>
      <button
        aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
          hasActiveItem 
            ? "bg-primary/10 text-primary font-semibold" 
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        }`}
      >
        {GroupIcon && <GroupIcon className="h-4 w-4" />}
        <span>{label}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-56 rounded-xl border border-border/80 bg-popover/95 backdrop-blur-md p-1.5 shadow-md z-[100] animate-in fade-in-50 zoom-in-95">
          <div className="flex flex-col gap-0.5">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path || (item.path !== '/workspace' && pathname.startsWith(item.path));
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  data-onboarding={item.onboardingId}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive 
                      ? "bg-primary/10 text-primary font-semibold" 
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="flex-1">{item.title}</span>
                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Sub-component: CreateCourseButton ---
const CreateCourseButton = () => {
  return (
    <AddNewCourseDialog>
      <Button 
        data-onboarding="create-course"
        size="sm"
        className="gap-1.5 font-semibold shadow-xs"
      >
        <Plus className="h-4 w-4" />
        <span className="inline">Create Course</span>
      </Button>
    </AddNewCourseDialog>
  );
};

// --- Main Component: WorkspaceNavbar ---
export default function WorkspaceNavbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu upon navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const coreNavItems = [
    { title: 'Dashboard', icon: LayoutDashboard, path: '/workspace' },
    { title: 'My Learning', icon: Book, path: '/workspace/my-learning' },
    { title: 'Explore', icon: Compass, path: '/workspace/explore' },
    { title: 'Quizzes', icon: FileQuestion, path: '/workspace/quizzes' },
  ];

  const aiToolItems = [
    { title: 'AI Quiz Generator', icon: BrainCircuit, path: '/workspace/ai-quiz', onboardingId: 'quiz-ai' },
    { title: 'AI Tutor', icon: HelpCircle, path: '/workspace/doubt-clarification', onboardingId: 'doubt-ai' },
    { title: 'Project Guidance', icon: Lightbulb, path: '/workspace/project-guidance' },
    { title: 'All AI Tools', icon: PencilRulerIcon, path: '/workspace/ai-tools' },
  ];

  const resourceItems = [
    {title:'Knowledge Garden',icon:Library,path:'/workspace/garden'},
    { title: 'Documentation', icon: FileText, path: '/workspace/resources/docs' },
    { title: 'References', icon: Library, path: '/workspace/resources/references' },
    { title: 'Cheatsheets', icon: Library, path: '/workspace/cheatsheet-folder' },
  ];

  return (
    <header onKeyDown={e=>{if(e.key==="Escape" && mobileMenuOpen){setMobileMenuOpen(false); document.getElementById("workspace-toggle")?.focus();}}} className="shrink-0 sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md transition-colors">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3">Skip to content</a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        
        {/* LEFT: Brand + Desktop Links */}
        <div className="flex items-center gap-6">
          <Link href="/workspace" className="flex items-center gap-2.5 group">
            <img src="/knowgrow.svg" alt="" width="40" height="40" className="size-10 shrink-0 rounded-lg ring-1 ring-black/5 transition-transform group-hover:scale-105" />
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-foreground">
                KnowGrow
              </span>
              <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20">
                AI
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden xl:flex items-center gap-1">
            {coreNavItems.map(item => (
              <NavLink 
                key={item.path} 
                {...item} 
                isActive={pathname === item.path} 
              />
            ))}
            
            <div className="h-4 w-px bg-border/60 mx-1.5" />
            
            <NavDropdown 
              label="AI Tools" 
              items={aiToolItems} 
              pathname={pathname}
              icon={BrainCircuit}
            />

            <NavDropdown 
              label="Resources" 
              items={resourceItems} 
              pathname={pathname}
              icon={Library}
            />
          </nav>
        </div>

        {/* RIGHT: Actions & User Button */}
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden sm:flex items-center gap-2">
            <CreateCourseButton />
            <div className="h-4 w-px bg-border/60 mx-1" />
            <GlobalThemeToggle />
          </div>

          <NotificationBell />
          <div className="flex items-center">
            <AccountMenu />
          </div>

          {/* Mobile Menu Trigger */}
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden h-9 w-9 text-muted-foreground"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            id="workspace-toggle" aria-expanded={mobileMenuOpen} aria-controls={mobileMenuOpen ? "workspace-menu" : undefined} aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div id="workspace-menu" onClick={e=>{if(e.target.closest("a"))setMobileMenuOpen(false);}} className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain xl:hidden border-b border-border/80 bg-background/95 backdrop-blur-xl px-4 py-5 animate-in slide-in-from-top-2 duration-200">
          <div className="flex flex-col gap-4">
            <CreateCourseButton />

            <div className="space-y-4 pt-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-2">Main</p>
                <div className="grid grid-cols-1 gap-1">
                  {coreNavItems.map(item => (
                    <NavLink 
                      key={item.path} 
                      {...item} 
                      isActive={pathname === item.path} 
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-2">AI Tools</p>
                <div className="grid grid-cols-1 gap-1">
                  {aiToolItems.map(item => (
                    <NavLink 
                      key={item.path} 
                      {...item} 
                      isActive={pathname === item.path} 
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-2 mb-2">Resources</p>
                <div className="grid grid-cols-1 gap-1">
                  {resourceItems.map(item => (
                    <NavLink 
                      key={item.path} 
                      {...item} 
                      isActive={pathname === item.path} 
                    />
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-border/60 flex items-center justify-between px-2">
                <span className="text-xs font-medium text-muted-foreground">Theme</span>
                <GlobalThemeToggle />
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
