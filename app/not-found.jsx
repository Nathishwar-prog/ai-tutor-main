import React from "react";
import Link from "next/link";
import { ArrowLeft, Home, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center mx-auto mb-2">
          <Sparkles className="h-7 w-7" />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-primary">
          404 · Page Not Found
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Lost in Knowledge Space?
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          The curriculum, module, or page you are looking for has been moved or does not exist.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link href="/">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Home className="h-3.5 w-3.5" /> Return Home
            </Button>
          </Link>
          <Link href="/workspace">
            <Button size="sm" className="gap-1.5 text-xs shadow-sm">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
