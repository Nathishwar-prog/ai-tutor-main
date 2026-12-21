"use client";

import React, { useState, useRef } from "react";
import axios from "axios";
import { Button } from "../../../@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../@/components/ui/dialog";
import { Input } from "../../../@/components/ui/input";
import { Textarea } from "../../../@/components/ui/textarea";
import { Switch } from "../../../@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../@/components/ui/select";
import { Sparkles, AlertCircle, Loader2, BookOpen, Layers, Video } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

function AddNewCourseDialog({ children }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    noOfChapters: 3,
    includeVideo: false,
    level: "",
    category: "",
  });
  const router = useRouter();
  const requestLockRef = useRef(false);
  const lastRequestTimeRef = useRef(0);

  const onHandleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const [open, setOpen] = useState(false);

  const onGenerate = async () => {
    if (requestLockRef.current || loading) {
      return;
    }

    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTimeRef.current;
    if (timeSinceLastRequest < 5000) {
      toast.error("Please wait a few seconds before trying again.");
      return;
    }

    if (!formData.name?.trim()) {
      toast.error("Please enter a course title.");
      return;
    }

    if (!formData.level) {
      toast.error("Please select a target proficiency level.");
      return;
    }

    requestLockRef.current = true;
    lastRequestTimeRef.current = now;
    setLoading(true);
    setError(null);

    const courseId = uuidv4();

    try {
      const result = await axios.post("/api/generate-course-layout", {
        ...formData,
        courseId,
      }, {
        timeout: 120000,
      });

      if (!result?.data?.success && result?.data?.error) {
        throw new Error(result.data.error);
      }

      if (!result?.data?.courseId) {
        throw new Error("No course ID returned from server.");
      }

      const newId = result.data.courseId;
      toast.success("Course curriculum generated successfully!");
      setOpen(false);
      router.push("/workspace/edit-course/" + newId);
    } catch (err) {
      console.error("Course generation error:", err);
      
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.error || err?.response?.data?.message;
      
      let userMessage = "Failed to generate course. Please try again.";
      
      if (status === 429) {
        userMessage = serverMessage || "Too many requests. Please wait 30 seconds before trying again.";
        setError(userMessage);
      } else if (status === 401) {
        userMessage = "Please sign in to generate courses.";
      } else if (status === 403) {
        userMessage = serverMessage || "You don't have permission to generate courses.";
      } else if (serverMessage) {
        userMessage = serverMessage;
      } else if (err.code === "ECONNABORTED") {
        userMessage = "Request timed out. The AI model is busy, please try again.";
      }
      
      toast.error(userMessage);
      setError(userMessage);
    } finally {
      setLoading(false);
      setTimeout(() => {
        requestLockRef.current = false;
      }, 2000);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!loading) {
        setOpen(val);
        if (!val) setError(null);
      }
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[540px] max-h-[90dvh] overflow-y-auto border-border/80">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-bold text-foreground">
              Create AI Course Syllabus
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground">
            Configure learning objectives to dynamically generate curriculum chapters, topics, and code exercises.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2.5 p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label htmlFor="course-name" className="text-sm font-semibold text-foreground">
              Course Title <span className="text-primary">*</span>
            </label>
            <Input id="course-name"
              placeholder="e.g. Modern Full-Stack Next.js 15 & PostgreSQL Architecture"
              disabled={loading}
              value={formData.name}
              onChange={(event) =>
                onHandleInputChange("name", event?.target.value)
              }
              className="h-9 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-description" className="text-sm font-semibold text-foreground">
              Description & Objectives (Optional)
            </label>
            <Textarea id="course-description"
              placeholder="Describe target goals or specific topics to prioritize..."
              disabled={loading}
              value={formData.description}
              rows={3}
              onChange={(event) =>
                onHandleInputChange("description", event?.target.value)
              }
              className="text-sm resize-none"
            />
          </div>

          <div className="grid min-[440px]:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="course-level" className="text-sm font-semibold text-foreground">
                Target Proficiency <span className="text-primary">*</span>
              </label>
              <Select
                disabled={loading}
                value={formData.level}
                onValueChange={(value) => onHandleInputChange("level", value)}
              >
                <SelectTrigger id="course-level" className="h-9 text-sm w-full">
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="moderate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="course-count" className="text-sm font-semibold text-foreground">
                Module Count
              </label>
              <Input id="course-count"
                type="number"
                min={1}
                max={15}
                disabled={loading}
                value={formData.noOfChapters}
                onChange={(event) =>
                  onHandleInputChange(
                    "noOfChapters",
                    parseInt(event?.target.value) || 1
                  )
                }
                className="h-9 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="course-category" className="text-sm font-semibold text-foreground">
              Category / Tags
            </label>
            <Input id="course-category"
              placeholder="e.g. Web Development, Frontend, React"
              disabled={loading}
              value={formData.category}
              onChange={(event) =>
                onHandleInputChange("category", event?.target.value)
              }
              className="h-9 text-sm"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-border/70 bg-muted/20">
            <div className="space-y-0.5">
              <span className="text-sm font-semibold text-foreground block">Curate YouTube Video References</span>
              <span className="text-[11px] text-muted-foreground block">Embed relevant educational videos inside chapters</span>
            </div>
            <Switch aria-label="Curate YouTube Video References"
              disabled={loading}
              checked={formData.includeVideo}
              onCheckedChange={(checked) =>
                onHandleInputChange("includeVideo", checked)
              }
            />
          </div>

          <div className="pt-2">
            <Button
              className="w-full gap-2 shadow-sm"
              onClick={onGenerate}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Syllabus...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-emerald-100" />
                  Generate Course
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default AddNewCourseDialog;
