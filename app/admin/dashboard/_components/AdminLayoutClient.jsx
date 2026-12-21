"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileQuestion,
  LogOut,
  Menu,
  X,
  Shield,
  BarChart3,
  Sparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import GlobalThemeToggle from "../../../_components/GlobalThemeToggle";
import { toast } from "sonner";

export default function AdminLayoutClient({ children, admin }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const pathname = usePathname();
  const { signOut } = useClerk();

  const handleLogout = async () => {
    toast.success("Logged out successfully");
    await signOut({ redirectUrl: "/" });
  };

  const menuItems = [
    { title: "Dashboard", icon: LayoutDashboard, path: "/admin/dashboard" },
    { title: "Users", icon: Users, path: "/admin/dashboard/users" },
    { title: "Courses", icon: BookOpen, path: "/admin/dashboard/courses" },
    { title: "Quizzes", icon: FileQuestion, path: "/admin/dashboard/quizzes" },
    { title: "Analytics", icon: BarChart3, path: "/admin/dashboard/analytics" }
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Admin Top Header */}
      <header className="bg-card/80 backdrop-blur-md border-b border-border/70 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden h-8 w-8 p-0"
            >
              {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>

            <Link href="/admin/dashboard" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold text-foreground">Admin Console</h1>
                  <Badge variant="subtle" className="text-primary text-[10px]">Ops</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground">KnowGrow Platform Management</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <GlobalThemeToggle />

            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-foreground">{admin?.name || "Administrator"}</p>
              <p className="text-[10px] text-muted-foreground">{admin?.email}</p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="gap-1.5 text-xs h-8"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar Nav */}
        <aside
          className={`${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          } lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-40 w-56 bg-card border-r border-border/70 transition-transform duration-200 ease-in-out pt-16 lg:pt-0 flex flex-col`}
        >
          <nav className="p-3 space-y-1 mt-2 flex-1">
            {menuItems.map((item, index) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={index}
                  href={item.path}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary font-semibold border border-primary/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.title}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-border/50">
            <Link href="/workspace">
              <Button variant="ghost" size="sm" className="w-full justify-start text-xs text-muted-foreground gap-2">
                <LayoutDashboard className="h-3.5 w-3.5" />
                Return to Workspace
              </Button>
            </Link>
          </div>
        </aside>

        {/* Content View */}
        <main className="flex-1 p-6 overflow-y-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
