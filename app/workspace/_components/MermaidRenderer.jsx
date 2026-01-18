"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";

const RENDER_TIMEOUT_MS = 10000;
const MAX_RENDER_ATTEMPTS = 3;

function stripMarkdownFences(input) {
  if (!input || typeof input !== "string") return "";
  let result = input.trim();
  result = result.replace(/^```mermaid\s*/i, "");
  result = result.replace(/^```\s*/i, "");
  result = result.replace(/\s*```$/i, "");
  return result.trim();
}

function sanitizeMermaidChart(chart) {
  if (!chart || typeof chart !== "string") return "";

  let processed = stripMarkdownFences(chart);

  processed = processed.replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "");
  processed = processed.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  processed = processed.replace(/\n{3,}/g, "\n\n");

  const lines = processed.split("\n");
  const sanitizedLines = lines.map((line) => {
    let sanitizedLine = line;

    sanitizedLine = sanitizedLine.replace(
      /(\w+)\s*\[([^\]]+)\]/g,
      (match, nodeId, label) => {
        if (label.startsWith('"') && label.endsWith('"')) {
          const innerContent = label.slice(1, -1).replace(/"/g, "'");
          return `${nodeId}["${innerContent}"]`;
        }

        const hasSpecialChars = /[:"'→←↔<>=,;(){}|&!@#$%^*+~`\[\]]/.test(label);

        if (hasSpecialChars) {
          const safeLabel = label
            .replace(/"/g, "'")
            .replace(/\[/g, "&#91;")
            .replace(/\]/g, "&#93;");
          return `${nodeId}["${safeLabel}"]`;
        }

        return match;
      }
    );

    sanitizedLine = sanitizedLine.replace(
      /(\w+)\s*\(\(([^)]+)\)\)/g,
      (match, nodeId, label) => {
        if (label.startsWith('"') && label.endsWith('"')) return match;
        const hasSpecialChars = /[:"'→←↔<>=,;{}|&!@#$%^*+~`]/.test(label);
        if (hasSpecialChars) {
          const safeLabel = label.replace(/"/g, "'");
          return `${nodeId}(("${safeLabel}"))`;
        }
        return match;
      }
    );

    sanitizedLine = sanitizedLine.replace(
      /(\w+)\s*\{([^}]+)\}/g,
      (match, nodeId, label) => {
        if (label.startsWith('"') && label.endsWith('"')) return match;
        const hasSpecialChars = /[:"'→←↔<>=,;()[\]|&!@#$%^*+~`]/.test(label);
        if (hasSpecialChars) {
          const safeLabel = label.replace(/"/g, "'");
          return `${nodeId}{"${safeLabel}"}`;
        }
        return match;
      }
    );

    sanitizedLine = sanitizedLine.replace(
      /(\w+)\s*\(\[([^\]]+)\]\)/g,
      (match, nodeId, label) => {
        if (label.startsWith('"') && label.endsWith('"')) return match;
        const hasSpecialChars = /[:"'→←↔<>=,;{}|&!@#$%^*+~`]/.test(label);
        if (hasSpecialChars) {
          const safeLabel = label.replace(/"/g, "'");
          return `${nodeId}(["${safeLabel}"])`;
        }
        return match;
      }
    );

    sanitizedLine = sanitizedLine.replace(
      /-->\s*\|([^|]+)\|/g,
      (match, label) => {
        if (label.startsWith('"') && label.endsWith('"')) return match;
        const safeLabel = label.replace(/"/g, "'");
        return `--> |"${safeLabel}"|`;
      }
    );

    sanitizedLine = sanitizedLine.replace(/-{3,}>/g, "-->");
    sanitizedLine = sanitizedLine.replace(/>{2,}/g, ">");

    return sanitizedLine;
  });

  return sanitizedLines.join("\n");
}

function validateMermaidSyntax(chart) {
  if (!chart || typeof chart !== "string") {
    return { valid: false, error: "Empty or invalid diagram input" };
  }

  const trimmed = chart.trim();

  if (trimmed.length < 5) {
    return { valid: false, error: "Diagram content too short" };
  }

  const validStarts = [
    "graph",
    "flowchart",
    "sequencediagram",
    "classdiagram",
    "statediagram",
    "erdiagram",
    "journey",
    "gantt",
    "pie",
    "mindmap",
    "timeline",
    "gitgraph",
    "quadrantchart",
    "xychart",
    "block",
    "c4context",
    "c4container",
    "c4component",
    "c4dynamic",
    "c4deployment",
    "sankey",
    "requirement",
    "zenuml",
  ];
  const firstWord = trimmed.split(/[\s\n]/)[0].toLowerCase();

  if (!validStarts.some((start) => firstWord.startsWith(start))) {
    return { valid: false, error: `Unknown diagram type: "${firstWord}"` };
  }

  return { valid: true };
}

function createFallbackChart(originalChart, attempt) {
  let fallback = stripMarkdownFences(originalChart);

  if (attempt === 1) {
    fallback = fallback.replace(
      /(\w+)\s*\[([^\]]+)\]/g,
      (match, nodeId, label) => {
        const safeLabel = label
          .replace(/"/g, "'")
          .replace(/\(/g, "&#40;")
          .replace(/\)/g, "&#41;")
          .replace(/\[/g, "&#91;")
          .replace(/\]/g, "&#93;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/:/g, "&#58;")
          .replace(/,/g, "&#44;");
        return `${nodeId}["${safeLabel}"]`;
      }
    );
  } else if (attempt === 2) {
    fallback = fallback.replace(
      /(\w+)\s*\[([^\]]+)\]/g,
      (match, nodeId, label) => {
        const safeLabel = label
          .replace(/[^a-zA-Z0-9\s\-_]/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        return `${nodeId}["${safeLabel}"]`;
      }
    );
  } else if (attempt === 3) {
    const lines = fallback.split("\n");
    const firstLine = lines[0];
    fallback = `${firstLine}\n  A["Diagram simplified due to syntax issues"]`;
  }

  return fallback;
}

function extractUserFriendlyError(err) {
  if (!err) return "Unable to process this diagram";

  const errStr = err.toString();

  if (errStr.includes("Parse error")) {
    return "The diagram has formatting issues that prevented rendering";
  }

  if (errStr.includes("Expecting")) {
    return "The diagram structure contains unexpected elements";
  }

  if (errStr.includes("Syntax error")) {
    return "The diagram syntax is not recognized";
  }

  return "This diagram could not be displayed";
}

function generateDiagramId(chart) {
  let hash = 0;
  for (let i = 0; i < Math.min(chart.length, 100); i++) {
    const char = chart.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `diagram-${Math.abs(hash).toString(16)}`;
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Render timeout exceeded")), ms)
    ),
  ]);
}

const MermaidRenderer = ({ chart }) => {
  const [svg, setSvg] = useState("");
  const [status, setStatus] = useState("loading");
  const [userError, setUserError] = useState("");
  const [showRawCode, setShowRawCode] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const containerRef = useRef(null);
  const renderAttemptRef = useRef(0);
  const isMountedRef = useRef(true);
  const diagramIdRef = useRef("");

  const logError = useCallback((message, error, extra = {}) => {
    if (process.env.NODE_ENV === "development") {
      console.error(`[MermaidRenderer] ${message}`, {
        diagramId: diagramIdRef.current,
        error: error?.toString(),
        ...extra,
      });
    }
  }, []);

  const handleRetry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
    setStatus("loading");
    setUserError("");
    setSvg("");
    renderAttemptRef.current = 0;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    renderAttemptRef.current = 0;
    diagramIdRef.current = generateDiagramId(chart || "");

    const loadMermaid = async () => {
      if (window.mermaid) return true;

      return new Promise((resolve) => {
        const existingScript = document.querySelector(
          'script[src*="mermaid"]'
        );
        if (existingScript) {
          existingScript.addEventListener("load", () => resolve(true));
          existingScript.addEventListener("error", () => resolve(false));
          return;
        }

        const script = document.createElement("script");
        script.src =
          "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      });
    };

    const attemptRender = async (chartContent, attemptNum) => {
      if (!isMountedRef.current) return false;

      const id = `mermaid-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      try {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "loose",
          fontFamily: "inherit",
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true,
            curve: "basis",
            padding: 15,
          },
          logLevel: "fatal",
          suppressErrorRendering: true,
        });

        const { svg: renderedSvg } = await withTimeout(
          window.mermaid.render(id, chartContent),
          RENDER_TIMEOUT_MS
        );

        if (isMountedRef.current) {
          setSvg(renderedSvg);
          setStatus("success");
          setUserError("");
        }
        return true;
      } catch (err) {
        logError(`Render attempt ${attemptNum} failed`, err, {
          chartPreview: chartContent.substring(0, 100),
        });

        const errorElement = document.getElementById(id);
        if (errorElement) {
          errorElement.remove();
        }

        return false;
      }
    };

    const renderMermaid = async () => {
      if (!chart || typeof chart !== "string" || chart.trim().length === 0) {
        if (isMountedRef.current) {
          setStatus("error");
          setUserError("No diagram content provided");
        }
        return;
      }

      const validation = validateMermaidSyntax(chart);
      if (!validation.valid) {
        logError("Validation failed", null, { reason: validation.error });
        if (isMountedRef.current) {
          setStatus("error");
          setUserError(validation.error);
        }
        return;
      }

      const loaded = await loadMermaid();
      if (!loaded) {
        if (isMountedRef.current) {
          setStatus("error");
          setUserError("Could not load the diagram library");
        }
        return;
      }

      const sanitizedChart = sanitizeMermaidChart(chart);

      for (let attempt = 0; attempt <= MAX_RENDER_ATTEMPTS; attempt++) {
        if (!isMountedRef.current) return;

        renderAttemptRef.current = attempt;

        const chartToRender =
          attempt === 0 ? sanitizedChart : createFallbackChart(chart, attempt);

        const success = await attemptRender(chartToRender, attempt);
        if (success) return;
      }

      if (isMountedRef.current) {
        setStatus("error");
        setUserError("This diagram could not be rendered after multiple attempts");
      }
    };

    renderMermaid();

    return () => {
      isMountedRef.current = false;
    };
  }, [chart, retryCount, logError]);

  if (status === "loading") {
    return (
      <div className="mermaid-container flex items-center justify-center p-8 bg-background/50 backdrop-blur-sm rounded-2xl border border-primary/20 min-h-[120px]">
        <div className="flex flex-col items-center gap-3">
          <div className="flex space-x-2">
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce"></div>
          </div>
          <span className="text-sm text-muted-foreground">
            Rendering diagram...
          </span>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="mermaid-error-container p-5 bg-amber-500/5 border border-amber-500/20 rounded-2xl min-h-[120px]">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-amber-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-amber-600 dark:text-amber-400 mb-1">
              Diagram couldn't be displayed
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              {userError || "The diagram content has formatting issues"}
            </p>

            <div className="flex flex-wrap gap-2 mb-3">
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Retry
              </button>
              <button
                onClick={() => setShowRawCode(!showRawCode)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-background/80 text-muted-foreground hover:text-foreground hover:bg-background transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                  />
                </svg>
                {showRawCode ? "Hide code" : "View code"}
              </button>
            </div>

            {showRawCode && (
              <div className="mt-3 p-3 bg-background/60 rounded-xl border border-border/50 overflow-hidden">
                <pre className="text-xs font-mono text-muted-foreground whitespace-pre-wrap break-all overflow-x-auto max-h-[200px] overflow-y-auto">
                  {chart}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="mermaid-container flex justify-center overflow-x-auto p-4 bg-background/50 backdrop-blur-sm rounded-2xl border border-primary/20 shadow-inner"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

export default MermaidRenderer;
