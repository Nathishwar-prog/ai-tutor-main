import { parse } from "parse5";

export const courseId = "html-studio";
export const maxLength = 12000;
const tags = new Set(
  "html head title meta body h1 h2 h3 h4 p em strong a ol ul li img figure figcaption header nav main section article aside footer table caption thead tbody tr th td form label input button select option textarea fieldset legend details summary time br hr span div small code pre blockquote".split(
    " ",
  ),
);
const attrs = new Set(
  "lang charset name content href src alt id for type required value scope datetime placeholder open".split(
    " ",
  ),
);

// Only these plain records cross into the preview. No source strings are mounted as HTML.
export function inspect(code, rules) {
  if (
    typeof code !== "string" ||
    !code.trim() ||
    code.length > maxLength ||
    code.includes("\0")
  )
    return { error: "Enter between 1 and 12,000 characters." };
  if (code.split("<").length > 901)
    return { error: "Reduce the number of tags before previewing." };
  const errors = [];
  const root = parse(code, {
    sourceCodeLocationInfo: true,
    onParseError: (e) => {
      if (e.code !== "missing-doctype") errors.push(e);
    },
  });
  if (errors.length)
    return {
      error:
        "Check line " +
        errors[0].startLine +
        " · " +
        errors[0].code.replaceAll("-", " "),
    };
  let size = 0;
  const ids = new Set();
  function visit(node, depth) {
    if (++size > 450 || depth > 24)
      throw Error("Simplify your markup to 450 nodes and 24 levels.");
    if (node.nodeName === "#text") return node.value;
    if (node.nodeName === "#comment") return "";
    if (node.nodeName === "#documentType")
      return { tag: "doctype", attributes: {}, children: [], written: true };
    const tag = node.tagName || "document";
    if (tag !== "document" && !tags.has(tag))
      throw Error("This lab does not support <" + tag.slice(0, 30) + ">.");
    const attributes = {};
    for (const { name, value } of node.attrs || []) {
      if (!attrs.has(name))
        throw Error(
          "Remove the unsupported attribute " + name.slice(0, 30) + ".",
        );
      if (
        (name === "href" || name === "src") &&
        !/^(https:\/\/[^\s]+|#[\w-]+|[\w./-]+)$/i.test(value)
      )
        throw Error(
          "Use HTTPS, a local file or a #fragment for links and images.",
        );
      if (name === "id") {
        if (!value || ids.has(value))
          throw Error("Each id must be unique and non-empty.");
        ids.add(value);
      }
      attributes[name] = value;
    }
    const loc = node.sourceCodeLocation;
    if (
      loc?.startTag &&
      !loc.endTag &&
      !["meta", "br", "hr", "input", "img"].includes(tag)
    )
      throw Error("Close <" + tag + "> opened on line " + loc.startLine + ".");
    return {
      tag,
      attributes,
      line: loc?.startLine,
      end: loc?.endTag?.startLine,
      written: !!loc,
      children: (node.childNodes || []).map((c) => visit(c, depth + 1)),
    };
  }
  try {
    const tree = visit(root, 0);
    function text(n) {
      return typeof n === "string" ? n : n.children.map(text).join("");
    }
    function find(n, path) {
      if (typeof n === "string") return [];
      const result = n.children.flatMap((child) => find(child, path));
      if (n.written && n.tag === path[0]) {
        if (path.length === 1) result.push(n);
        else
          result.push(
            ...n.children.flatMap((child) => find(child, path.slice(1))),
          );
      }
      return result;
    }
    const results = rules.map(({ path, attrs = {}, count = 1, content }) => {
      const matches = new Set(find(tree, path.split(" ")));
      return (
        [...matches].filter(
          (n) =>
            Object.entries(attrs).every(([k, v]) =>
              v === true
                ? Object.hasOwn(n.attributes, k)
                : v === "+"
                  ? !!n.attributes[k]?.trim()
                  : n.attributes[k] === v,
            ) &&
            (content === undefined ||
              (content === true
                ? !!text(n).trim()
                : text(n).trim() === content)),
        ).length >= count
      );
    });
    return { tree, results, passed: results.every(Boolean) };
  } catch (e) {
    return { error: e.message };
  }
}
