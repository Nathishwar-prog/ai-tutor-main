"use client";

import React, { useState } from "react";
import { Button } from "../../../@/components/ui/button";
import { Input } from "../../../@/components/ui/input";
import { Badge } from "../../../@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../@/components/ui/card";
import { Loader2, Target, BookOpen, ArrowLeft, Sparkles, RefreshCw, Copy, Check } from "lucide-react";
import ProjectGuidanceRenderer from "../_components/ProjectGuidanceRenderer";
import { useRouter } from "next/navigation";
import { useRecommendationGate, RecommendationGateDialog } from "../../../@/components/RecommendationGate";

export default function ProjectGuidancePage() {
  const router = useRouter();
  const [projectGuidance, setProjectGuidance] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState(null);
  const [projectForm, setProjectForm] = useState({
    description: "",
    skillLevel: "intermediate",
    technologies: [],
    timeline: "flexible"
  });
  const [showForm, setShowForm] = useState(true);
  const [error, setError] = useState(null);

  const {
    isChecking: isCheckingGate,
    gateResult,
    showGateDialog,
    checkGate,
    handleProceedAnyway,
    handleRevise,
    handleSimplify,
    closeGate,
  } = useRecommendationGate();

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(text, null, 2));
      setCopiedMessageId("guidance");
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const generateGuidance = async () => {
    setIsLoading(true);
    setError(null);
    setShowForm(false);

    try {
      const response = await fetch('/api/project-guidance-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectDescription: projectForm.description,
          skillLevel: projectForm.skillLevel,
          technologies: projectForm.technologies,
          timeline: projectForm.timeline,
          conversationHistory: []
        }),
      });

      const data = await response.json();

      if (data.success && data.response) {
        setProjectGuidance(data.response);
      } else {
        throw new Error(data.error || 'Failed to get response');
      }
    } catch (error) {
      console.error('Error:', error);
      setError("Failed to generate project guidance. Please try again.");
      setShowForm(true);
    } finally {
      setIsLoading(false);
    }
  };

  const submitProjectForm = async () => {
    if (!projectForm.description.trim() || isLoading || isCheckingGate) return;
    
    const projectId = `project-${Date.now()}`;
    
    checkGate({
      context: 'PROJECT_GUIDANCE',
      currentContentId: projectId,
      targetContentId: projectId,
      onAllow: generateGuidance,
      onRevise: (topics) => {
        router.push(`/workspace/resources?revision=true&topics=${encodeURIComponent(JSON.stringify(topics))}`);
      },
      onSimplify: () => {
        setProjectForm(prev => ({ ...prev, skillLevel: 'beginner' }));
        generateGuidance();
      },
    });
  };

  const handleReset = () => {
    setProjectGuidance(null);
    setShowForm(true);
    setError(null);
    setProjectForm({
      description: "",
      skillLevel: "intermediate",
      technologies: [],
      timeline: "flexible"
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div className="flex items-center gap-3">
          {!showForm && projectGuidance && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleReset}
              className="h-8 w-8 p-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">Project Guidance AI</h1>
              <Badge variant="subtle" className="text-[10px] text-primary">Architecture Studio</Badge>
            </div>
            <p className="text-xs text-muted-foreground">Architectural milestones, tech stack recommendations, and step-by-step guides</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {projectGuidance && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(projectGuidance)}
                className="h-8 text-xs gap-1.5"
              >
                {copiedMessageId === "guidance" ? (
                  <><Check className="h-3.5 w-3.5 text-primary" /> Copied</>
                ) : (
                  <><Copy className="h-3.5 w-3.5" /> Export</>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="h-8 text-xs gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                New Project
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="w-full">
        {showForm ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Describe Your Project Concept
              </h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Share your project idea, target goals, or requirements. The AI mentor will construct an architectural blueprint and milestone roadmap.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                {error}
              </div>
            )}

            <div className="rounded-xl border border-border/70 bg-card p-6 shadow-sm space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Project Description *</label>
                <textarea
                  value={projectForm.description}
                  onChange={(e) => setProjectForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="e.g. Build an automated code review platform using GitHub webhooks, AST analysis, and LLM reasoning..."
                  className="w-full min-h-[130px] p-3.5 border border-border/70 rounded-lg resize-none bg-background text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Your Skill Level</label>
                  <Select
                    value={projectForm.skillLevel}
                    onValueChange={(value) => setProjectForm(prev => ({ ...prev, skillLevel: value }))}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Timeline</label>
                  <Select
                    value={projectForm.timeline}
                    onValueChange={(value) => setProjectForm(prev => ({ ...prev, timeline: value }))}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1-week">1 Week Sprint</SelectItem>
                      <SelectItem value="1-month">1 Month Standard</SelectItem>
                      <SelectItem value="3-months">3 Months In-Depth</SelectItem>
                      <SelectItem value="flexible">Flexible Pacing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Preferred Technologies (Optional)</label>
                <Input
                  value={projectForm.technologies.join(", ")}
                  onChange={(e) => setProjectForm(prev => ({ 
                    ...prev, 
                    technologies: e.target.value.split(",").map(t => t.trim()).filter(t => t)
                  }))}
                  placeholder="e.g. Next.js, Node.js, Python, PostgreSQL"
                  className="h-9 text-xs"
                />
                <p className="text-[11px] text-muted-foreground">Separate technologies with commas</p>
              </div>

              <div className="pt-2">
                <Button
                  onClick={submitProjectForm}
                  disabled={!projectForm.description.trim() || isLoading || isCheckingGate}
                  className="w-full gap-2 shadow-sm"
                >
                  {(isLoading || isCheckingGate) ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isCheckingGate ? 'Validating Gating...' : 'Generating Blueprint...'}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate Project Guidance
                    </>
                  )}
                </Button>
              </div>
            </div>

            <RecommendationGateDialog
              open={showGateDialog}
              onOpenChange={closeGate}
              gateResult={gateResult}
              onProceedAnyway={handleProceedAnyway}
              onRevise={handleRevise}
              onSimplify={handleSimplify}
            />
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
            <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">Synthesizing Project Blueprint</h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Analyzing requirements, designing component architecture, and creating structured milestones...
              </p>
            </div>
          </div>
        ) : projectGuidance ? (
          <div className="w-full">
            <ProjectGuidanceRenderer guidance={projectGuidance} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
