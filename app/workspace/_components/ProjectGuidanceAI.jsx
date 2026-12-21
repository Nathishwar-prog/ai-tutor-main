"use client";

import React, { useState, useEffect } from "react";
import { Button } from "../../../@/components/ui/button";
import { Input } from "../../../@/components/ui/input";
import { Badge } from "../../../@/components/ui/badge";
import { ScrollArea } from "../../../@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../@/components/ui/card";
import { Loader2, Target, BookOpen, ArrowLeft, Sparkles, RefreshCw, Copy, Check, X, Layers } from "lucide-react";
import ProjectGuidanceRenderer from "./ProjectGuidanceRenderer";

const ProjectGuidanceAI = ({ isOpen: propIsOpen, onClose }) => {
  const [isOpen, setIsOpen] = useState(propIsOpen);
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

  useEffect(() => {
    setIsOpen(propIsOpen);
  }, [propIsOpen]);

  const handleClose = () => {
    setIsOpen(false);
    handleReset();
    if (onClose) onClose();
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(text, null, 2));
      setCopiedMessageId("guidance");
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const submitProjectForm = async () => {
    if (!projectForm.description.trim() || isLoading) return;
    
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-card rounded-xl shadow-2xl w-full max-w-4xl h-[92vh] max-h-[850px] flex flex-col overflow-hidden border border-border/80">
        <div className="px-5 py-3.5 border-b border-border/70 flex justify-between items-center bg-card flex-shrink-0">
          <div className="flex items-center gap-3">
            {!showForm && projectGuidance && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleReset}
                className="h-8 w-8 p-0 mr-1"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">Project Mentor AI</h2>
                <Badge variant="subtle" className="text-[10px] text-primary">Architecture Studio</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Tailored architectural milestones, tech stacks, and step-by-step guidance</p>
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
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleClose}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 bg-background">
          <div className="p-4 sm:p-6 max-w-3xl mx-auto">
            {showForm ? (
              <div className="space-y-6">
                <div className="text-center space-y-1.5">
                  <h3 className="text-xl font-bold tracking-tight text-foreground">Describe Your Project Concept</h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    Provide requirements or goals. Our AI mentor will synthesize a production architecture and step-by-step implementation roadmap.
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                    {error}
                  </div>
                )}

                <div className="rounded-xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Project Description & Scope *</label>
                    <textarea
                      value={projectForm.description}
                      onChange={(e) => setProjectForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="e.g. Build a collaborative markdown editor with real-time sync using WebSockets and conflict-free replicated data types..."
                      className="w-full min-h-[120px] p-3 border border-border/70 rounded-lg resize-none bg-background text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Skill Level</label>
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
                      placeholder="e.g. Next.js, FastAPI, PostgreSQL, Redis"
                      className="h-9 text-xs"
                    />
                    <p className="text-[11px] text-muted-foreground">Separate technologies with commas</p>
                  </div>

                  <div className="pt-2">
                    <Button
                      onClick={submitProjectForm}
                      disabled={!projectForm.description.trim() || isLoading}
                      className="w-full gap-2 shadow-sm"
                    >
                      <Sparkles className="h-4 w-4" />
                      Generate Architecture Plan
                    </Button>
                  </div>
                </div>
              </div>
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-4 text-center">
                <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-foreground">Synthesizing Project Blueprint</h4>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Designing system architecture, recommended tech stacks, and step-by-step milestones...
                  </p>
                </div>
              </div>
            ) : projectGuidance ? (
              <ProjectGuidanceRenderer guidance={projectGuidance} />
            ) : null}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default ProjectGuidanceAI;
