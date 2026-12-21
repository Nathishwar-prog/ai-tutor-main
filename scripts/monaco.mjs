import { build } from "esbuild";

const base = "monaco-editor/esm/vs";
const common = {
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  outdir: "public/monaco/studio",
};
// Bundle the language service inside the worker. No nested AMD module fetches.
await build({
  ...common,
  entryPoints: {
    "html.worker": base + "/language/html/html.worker.js",
    "editor.worker": base + "/editor/editor.worker.js",
  },
});
await build({
  ...common,
  globalName: "StudioMonaco",
  loader: { ".ttf": "file" },
  entryNames: "editor",
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import "${base}/basic-languages/html/html.contribution.js";
    import "${base}/language/html/monaco.contribution.js";
    export * from "${base}/editor/edcore.main.js";
  `,
  },
});
