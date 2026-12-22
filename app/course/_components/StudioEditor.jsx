"use client";
import { useEffect, useRef, useState } from "react";
import Editor, { loader } from "@monaco-editor/react";
import { maxLength } from "../../../lib/html/check.mjs";

let loadingEditor;
function loadEditor() {
  if (loadingEditor) return loadingEditor;
  const base = new URL("/monaco/studio/", window.location.origin);
  window.MonacoEnvironment = {
    getWorker(_, label) {
      const file = label === "html" ? "html.worker.js" : "editor.worker.js";
      return new Worker(new URL(file, base), { name: label });
    },
  };
  const css = document.createElement("link");
  css.rel = "stylesheet";
  css.href = new URL("editor.css", base).href;
  const script = document.createElement("script");
  script.src = new URL("editor.js", base).href;
  loadingEditor = Promise.all(
    [css, script].map(
      (el) =>
        new Promise((resolve, reject) => {
          el.onload = resolve;
          el.onerror = reject;
          document.head.appendChild(el);
        }),
    ),
  ).then(() => {
    loader.config({ monaco: window.StudioMonaco });
    return loader.init();
  });
  return loadingEditor;
}

const options = {
  ariaLabel: "HTML practice editor",
  automaticLayout: true,
  minimap: { enabled: false },
  fontSize: 14,
  lineHeight: 23,
  padding: { top: 16 },
  wordWrap: "on",
  tabSize: 2,
  scrollBeyondLastLine: false,
  lineNumbersMinChars: 3,
  folding: false,
  glyphMargin: false,
  links: false,
  quickSuggestions: true,
  suggestOnTriggerCharacters: true,
  wordBasedSuggestions: "off",
  stickyScroll: { enabled: false },
  scrollbar: { alwaysConsumeMouseWheel: false },
};
function registerTheme(monaco) {
  monaco.editor.defineTheme("monokai", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "tag", foreground: "F92672" },
      { token: "delimiter.html", foreground: "F8F8F2" },
      { token: "attribute.name", foreground: "A6E22E" },
      { token: "attribute.value", foreground: "E6DB74" },
      { token: "comment", foreground: "A8A99A", fontStyle: "italic" },
    ],
    colors: {
      "editor.background": "#272822",
      "editor.foreground": "#F8F8F2",
      "editor.lineHighlightBackground": "#383930",
      "editorCursor.foreground": "#F8F8F0",
      "editor.selectionBackground": "#49483E",
    },
  });
}
export default function StudioEditor({ initial, onEdit, language="html", initialTheme="monokai" }) {
  const [state, setState] = useState("loading");
  const [theme, setTheme] = useState(initialTheme);
  const instance = useRef(null);
  useEffect(() => {
    const pending = loadEditor();
    let live = true;
    pending
      .then(() => {
        if (live) setState("ready");
      })
      .catch(() => {
        if (live) setState("fallback");
      });
    return () => {
      live = false;
    };
  }, []);
  const loading = <p className="h-80 p-4 text-sm">Loading Monaco…</p>;
  if (state === "loading") return loading;
  if (state === "fallback")
    return (
      <textarea
        className="h-80 w-full bg-[#1e1e1e] p-4 font-mono text-white"
        aria-label={"Plain "+language+" editor"}
        maxLength={maxLength}
        defaultValue={initial}
        onChange={(e) => onEdit(e.target.value)}
      />
    );
  return (
    <div className="min-w-0 bg-[#1e1e1e] text-white">
      <Editor
        height="320px"
        language={language}
        theme={theme}
        defaultValue={initial}
        options={{...options,ariaLabel:language+" practice editor"}}
        beforeMount={registerTheme}
        loading={loading}
        onMount={(editor) => {
          instance.current = editor;
        }}
        onChange={(value) => {
          if (value?.length > maxLength) {
            instance.current?.getModel()?.undo();
            setState("limit");
            return;
          }
          setState("ready");
          onEdit(value ?? "");
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
        <label>
          Theme{" "}
          <select
            className="rounded border border-white/30 bg-zinc-800 p-1"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
          >
            <option value="monokai">Monokai</option>
            <option value="vs-dark">Dark</option>
            <option value="vs">Light</option>
            <option value="hc-black">High contrast</option>
          </select>
        </label>
        <span>Ctrl + Space for suggestions</span>
      </div>
      {state === "limit" && (
        <p role="alert" className="p-2">
          Keep your file under 12,000 characters.
        </p>
      )}
    </div>
  );
}
