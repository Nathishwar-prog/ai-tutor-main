"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "../../../@/components/ui/button";
import { Badge } from "../../../@/components/ui/badge";
import { ScrollArea } from "../../../@/components/ui/scroll-area";
import { 
  Send, Bot, User, Sparkles, 
  X, Eraser, Terminal, Lightbulb, Zap, ArrowRight,
  Maximize2, Minimize2, BookOpen, ChevronDown, CheckCircle2,
  Copy, Check
} from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";

// Typewriter Effect Component
const TypewriterText = ({ content, onComplete, speed = 8, isLatest = false }) => {
  const [displayedContent, setDisplayedContent] = useState(isLatest ? "" : content);
  const [currentIndex, setCurrentIndex] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!isLatest) {
      setDisplayedContent(content);
      return;
    }

    if (currentIndex < content.length) {
      const char = content[currentIndex];
      const isTechnical = ['`', '{', '}', '[', ']', '(', ')', ';', '#', '|'].includes(char);
      const delay = isTechnical ? speed / 2 : (char === ' ' ? speed : Math.random() * (speed * 1.5));
      
      timerRef.current = setTimeout(() => {
        setDisplayedContent((prev) => prev + content[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, delay);
    } else if (onComplete) {
      onComplete();
    }

    return () => clearTimeout(timerRef.current);
  }, [currentIndex, content, isLatest, speed, onComplete]);

  return <MarkdownRenderer content={displayedContent} />;
};

const DoubtClearAI = ({ isOpen: propIsOpen, onClose }) => {
  const [isOpen, setIsOpen] = useState(propIsOpen);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showJumpButton, setShowJumpButton] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  
  useEffect(() => {
    setIsOpen(propIsOpen);
  }, [propIsOpen]);

  const handleClose = () => {
    setIsOpen(false);
    clearChat();
    setInputMessage("");
    if (onClose) onClose();
  };

  const scrollAreaRef = useRef(null);
  const messagesEndRef = useRef(null);

  const isAtBottom = useCallback(() => {
    const scrollContainer = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (!scrollContainer) return true;
    const threshold = 100;
    return scrollContainer.scrollHeight - scrollContainer.scrollTop - scrollContainer.clientHeight <= threshold;
  }, []);

  const scrollToBottom = useCallback((force = false) => {
    if (force || isAtBottom()) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isAtBottom]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom(true);
    }
  }, [messages, isOpen, isTyping, scrollToBottom]);

  const handleScroll = (e) => {
    const scrollContainer = e.currentTarget;
    const isBottom = scrollContainer.scrollHeight - scrollContainer.scrollTop - scrollContainer.clientHeight <= 100;
    setShowJumpButton(!isBottom);
  };

  const handleSendMessage = async (customMessage) => {
    const messageToSend = customMessage || inputMessage;
    if (!messageToSend.trim() || isLoading || isTyping) return;

    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageToSend,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await fetch('/api/doubt-clear-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageToSend,
          conversationHistory: messages.slice(-10)
        }),
      });

      const data = await response.json();

      if (data.success) {
        setIsTyping(true);
        const aiMessage = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.response,
          timestamp: data.timestamp || new Date().toISOString()
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error(data.error || 'Failed to get response');
      }
    } catch (error) {
      const errorMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: "I'm sorry, I encountered an error connecting to the AI tutor. Please try again.",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setIsTyping(false);
  };

  const copyMessage = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (err) {}
  };

  const suggestedPrompts = [
    { text: "Explain this concept in simple terms", icon: <Lightbulb className="h-4 w-4 text-amber-500" /> },
    { text: "Provide a real-world code implementation", icon: <Terminal className="h-4 w-4 text-emerald-500" /> },
    { text: "What are common pitfalls or anti-patterns?", icon: <Zap className="h-4 w-4 text-primary" /> },
    { text: "Summarize key architectural takeaways", icon: <BookOpen className="h-4 w-4 text-indigo-500" /> }
  ];

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-2 sm:p-4 transition-all duration-200 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <div className={`bg-card border border-border/80 shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${isFullScreen ? 'w-full h-full rounded-none' : 'w-full max-w-4xl h-[92vh] max-h-[850px] rounded-xl'}`}>
        
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-border/70 flex justify-between items-center bg-card flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">Interactive AI Tutor</h2>
                <Badge variant="subtle" className="text-[10px] text-primary">Contextual Assistant</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Clarify doubts, inspect errors, and explore code solutions</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              title={isFullScreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>

            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearChat}
                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                title="Clear Conversation"
              >
                <Eraser className="h-4 w-4" />
              </Button>
            )}
            
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleClose} 
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground ml-1"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Chat Stream Area */}
        <ScrollArea 
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="flex-1 bg-background relative"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 min-h-full">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-6">
                <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Sparkles className="h-6 w-6" />
                </div>
                
                <div className="space-y-1.5 max-w-md">
                  <h3 className="text-lg font-bold text-foreground">
                    How can I assist your learning today?
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Ask any question regarding programming, system design, logic flows, or theory.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl text-left">
                  {suggestedPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(prompt.text)}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border/70 bg-card hover:bg-muted/40 hover:border-primary/40 transition-all text-left text-xs font-medium text-foreground group"
                    >
                      <div className="p-1.5 rounded-md bg-muted/60 flex-shrink-0">
                        {prompt.icon}
                      </div>
                      <span className="flex-1 line-clamp-1">{prompt.text}</span>
                      <ArrowRight className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {messages.map((message, index) => {
                  const isAssistant = message.role === 'assistant';
                  const isLatest = index === messages.length - 1;

                  return (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {isAssistant && (
                        <div className="h-7 w-7 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Bot className="h-4 w-4" />
                        </div>
                      )}
                      
                      <div className={`flex flex-col gap-1 max-w-[85%] ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                            message.role === 'user'
                              ? 'bg-primary text-primary-foreground rounded-tr-xs font-medium shadow-sm'
                              : 'bg-card border border-border/70 text-foreground rounded-tl-xs shadow-sm'
                          }`}
                        >
                          {message.role === 'user' ? (
                            <p className="whitespace-pre-wrap">{message.content}</p>
                          ) : (
                            <div className="relative">
                              <TypewriterText 
                                content={message.content} 
                                isLatest={isLatest && isTyping} 
                                onComplete={() => setIsTyping(false)}
                              />
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 px-1 text-[10px] text-muted-foreground">
                          <span>{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isAssistant && !isTyping && (
                            <button
                              onClick={() => copyMessage(message.id, message.content)}
                              className="hover:text-foreground transition-colors ml-1"
                              title="Copy response"
                            >
                              {copiedId === message.id ? (
                                <Check className="h-3 w-3 text-primary inline" />
                              ) : (
                                <Copy className="h-3 w-3 inline" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {message.role === 'user' && (
                        <div className="h-7 w-7 rounded-md bg-muted text-muted-foreground border border-border/70 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <div className="h-7 w-7 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-card border border-border/70 rounded-xl rounded-tl-xs px-4 py-3 shadow-sm flex items-center gap-2">
                      <div className="flex gap-1.5">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
                      </div>
                      <span className="text-xs text-muted-foreground ml-1">Analyzing context...</span>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <div ref={messagesEndRef} className="h-4" />
          </div>

          {/* Jump To Bottom Button */}
          {showJumpButton && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30">
              <Button
                size="sm"
                variant="outline"
                onClick={() => scrollToBottom(true)}
                className="rounded-full shadow-md text-xs gap-1.5 bg-card"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                Latest Message
              </Button>
            </div>
          )}
        </ScrollArea>

        {/* Prompt Input System */}
        <div className="p-3 sm:p-4 bg-card border-t border-border/70 flex-shrink-0">
          <div className="max-w-3xl mx-auto flex items-end gap-2">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={isLoading ? "Generating response..." : "Ask a question or paste code snippet... (Enter to send, Shift+Enter for newline)"}
              disabled={isLoading || isTyping}
              rows={1}
              className="flex-1 min-h-[42px] max-h-[140px] py-2.5 px-3.5 rounded-lg border border-border/70 bg-background text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/60 resize-none focus:outline-none focus:ring-1 focus:ring-primary"
              style={{ height: 'auto' }}
              onInput={(e) => {
                e.target.style.height = 'auto';
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
            />
            
            <Button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || isLoading || isTyping}
              size="sm"
              className="h-[42px] px-3.5 rounded-lg gap-1.5 flex-shrink-0 shadow-sm"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoubtClearAI;
