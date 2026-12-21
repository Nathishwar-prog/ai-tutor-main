"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "../../../@/components/ui/button";
import { Input } from "../../../@/components/ui/input";
import { Badge } from "../../../@/components/ui/badge";
import { ScrollArea } from "../../../@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../../../@/components/ui/card";
import { QuizRenderer } from "../../../@/components/quiz/QuizRenderer";
import { 
  Bot, Clock, Target, Loader2, Copy, Check, 
  Sparkles, TrendingUp, BookOpen, CheckCircle2, 
  X, BrainCircuit, Rocket, Activity, ChevronRight, 
  Layers, RotateCcw, Zap
} from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";

// Typewriter Wrapper for Quiz Headers
const TypewriterHeader = ({ content, onComplete, speed = 15 }) => {
  const [displayed, setDisplayed] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (index < content.length) {
      const timer = setTimeout(() => {
        setDisplayed(prev => prev + content[index]);
        setIndex(prev => prev + 1);
      }, speed);
      return () => clearTimeout(timer);
    } else if (onComplete) {
      onComplete();
    }
  }, [index, content, speed, onComplete]);

  return <>{displayed}</>;
};

const QuizGenerateAI = ({ isOpen: propIsOpen, onClose }) => {
  const [isOpen, setIsOpen] = useState(propIsOpen);
  const [quizData, setQuizData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [copiedQuizId, setCopiedQuizId] = useState(null);
  
  const [formData, setFormData] = useState({
    topic: "",
    difficulty: "medium",
    questionCount: 5,
    questionTypes: ["multiple_choice", "short_answer"]
  });

  useEffect(() => {
    setIsOpen(propIsOpen);
  }, [propIsOpen]);

  const handleClose = () => {
    setIsOpen(false);
    resetQuiz();
    setFormData({
      topic: "",
      difficulty: "medium",
      questionCount: 5,
      questionTypes: ["multiple_choice", "short_answer"]
    });
    if (onClose) onClose();
  };

  const generateQuiz = async () => {
    if (!formData.topic.trim()) return;

    setIsLoading(true);
    setQuizData(null);

    try {
      const response = await fetch('/api/quiz-generate-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        const quizId = await saveQuizToDatabase(data.quiz);
        setQuizData({...data.quiz,quizId});
        setIsTyping(true);
      } else {
        throw new Error(data.error || 'Failed to generate quiz');
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      alert('Failed to generate quiz. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveQuizToDatabase = async (quiz) => {
    try {
      const quizId = `quiz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const saved = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quizId,
          title: quiz.title || formData.topic,
          description: quiz.description || "",
          topic: formData.topic,
          difficulty: formData.difficulty,
          questionCount: quiz.totalQuestions || quiz.questions.length,
          quizData: quiz
        }),
      });
      if (!saved.ok) throw new Error('Quiz not saved');
      window.dispatchEvent(new Event('learning-update'));
      return quizId;
    } catch (error) {
      console.error('Error saving quiz:', error);
      throw error;
    }
  };

  const resetQuiz = () => {
    setQuizData(null);
    setIsTyping(false);
  };

  const copyQuizToClipboard = async () => {
    if (!quizData) return;
    const quizText = `Quiz: ${quizData.title}\n\n${quizData.description}\n\n` +
      quizData.questions.map((q, i) => 
        `${i + 1}. ${q.question}\n` +
        (q.code || q.codeExample ? `\nCode Context:\n${q.code || q.codeExample}\n` : '') +
        (q.options ? (Array.isArray(q.options) ? q.options.map((opt, j) => `   ${String.fromCharCode(65 + j)}. ${opt}`).join('\n') : Object.entries(q.options).map(([k, v]) => `   ${k}. ${v}`).join('\n')) : '') + 
        `\nCorrect Answer: ${q.correctAnswer}\nExplanation: ${q.explanation}\n`
      ).join('\n---\n\n');
  
    try {
      await navigator.clipboard.writeText(quizText);
      setCopiedQuizId(true);
      setTimeout(() => setCopiedQuizId(null), 2000);
    } catch (err) {
      console.error('Failed to copy quiz: ', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-card border border-border/80 shadow-2xl w-full max-w-4xl h-[92vh] max-h-[850px] flex flex-col overflow-hidden rounded-xl">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border/70 flex justify-between items-center bg-card flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">AI Assessment Studio</h2>
                <Badge variant="subtle" className="text-[10px] text-primary">Adaptive Engine</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Generate tailored quizzes and knowledge validations</p>
            </div>
          </div>
          
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleClose} 
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Modal Body */}
        <ScrollArea className="flex-1 bg-background">
          <div className="p-6 max-w-3xl mx-auto space-y-6">
            {!quizData && !isLoading ? (
              <div className="space-y-6 py-2">
                <div className="text-center space-y-2">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    Configure Assessment Parameters
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
                    Define the subject area and complexity level. Our AI will construct a targeted assessment to evaluate your comprehension.
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-card p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-2">
                      <Target className="h-3.5 w-3.5 text-primary" />
                      Assessment Topic or Domain
                    </label>
                    <Input
                      value={formData.topic}
                      onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                      placeholder="e.g. Asynchronous JavaScript & Event Loop, Docker Containerization..."
                      className="h-10 text-sm"
                      autoFocus
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground flex items-center gap-2">
                        <TrendingUp className="h-3.5 w-3.5 text-primary" />
                        Target Proficiency
                      </label>
                      <Select
                        value={formData.difficulty}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, difficulty: value }))}
                      >
                        <SelectTrigger className="h-10 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="easy">Beginner Fundamentals</SelectItem>
                          <SelectItem value="medium">Intermediate Professional</SelectItem>
                          <SelectItem value="hard">Advanced Specialist</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-foreground flex items-center gap-2">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        Question Count
                      </label>
                      <Select
                        value={formData.questionCount.toString()}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, questionCount: parseInt(value) }))}
                      >
                        <SelectTrigger className="h-10 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="3">3 Questions (Quick Check)</SelectItem>
                          <SelectItem value="5">5 Questions (Balanced Review)</SelectItem>
                          <SelectItem value="10">10 Questions (Comprehensive)</SelectItem>
                          <SelectItem value="15">15 Questions (Mastery Test)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    onClick={generateQuiz}
                    disabled={!formData.topic.trim() || isLoading}
                    className="w-full gap-2 shadow-sm mt-2"
                  >
                    <Rocket className="h-4 w-4" />
                    Generate Assessment
                  </Button>
                </div>
              </div>
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center min-h-[350px] text-center space-y-4">
                <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                <div className="space-y-1">
                  <h4 className="text-base font-semibold text-foreground">Synthesizing Questions...</h4>
                  <p className="text-xs text-muted-foreground">
                    Analyzing domain concepts, formatting answer choices, and preparing explanations.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Result Overview Header */}
                <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="subtle" className="text-primary text-[10px] capitalize">
                          {formData.difficulty} Level
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {quizData.totalQuestions || quizData.questions?.length} Questions
                        </Badge>
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        <TypewriterHeader content={quizData.title || formData.topic} onComplete={() => setIsTyping(false)} />
                      </h3>
                    </div>

                    {!isTyping && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={copyQuizToClipboard}
                        className="h-8 px-2.5 text-xs gap-1.5 flex-shrink-0"
                      >
                        {copiedQuizId ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-primary" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {quizData.description && (
                    <div className="text-xs text-muted-foreground border-t border-border/50 pt-3 leading-relaxed">
                      <MarkdownRenderer content={quizData.description} />
                    </div>
                  )}

                  {quizData.learningObjectives && quizData.learningObjectives.length > 0 && (
                    <div className="border-t border-border/50 pt-3">
                      <span className="text-[11px] font-semibold text-foreground block mb-2 uppercase tracking-wider">
                        Evaluated Competencies:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {quizData.learningObjectives.map((objective, index) => (
                          <div key={index} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                            <span className="truncate">{objective}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Quiz Content Preview */}
                <div className="rounded-xl border border-border/70 bg-card p-5 shadow-sm">
                  <QuizRenderer 
                    questions={quizData.questions || []}
                    mode="attempt" quizId={quizData.quizId}
                    showAnswers={false}
                    onRetake={() => {}}
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button 
                    onClick={resetQuiz} 
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Configure Another Assessment
                  </Button>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default QuizGenerateAI;
