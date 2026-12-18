import { useEffect, useRef } from "react";
import { BLOG_PLACEHOLDER_IMAGE } from "../data/blog.js";

// Minimal safe markdown renderer (no external deps). Content is admin-authored
// but we still escape HTML first. Supports: ## H2, ### H3, - / * bullets,
// 1. numbered, **bold**, *italic*, `code`, [link](url), ![alt](url) images.

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(text) {
  let t = escapeHtml(text);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,
    (_m, alt, url) => `<img src="${url}" alt="${alt}" loading="lazy" class="blog-inline-img" />`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, label, url) => {
    const safeUrl = /^(https?:\/\/|\/|#|mailto:)/i.test(url) ? url : "#";
    const ext = /^https?:\/\//i.test(safeUrl) ? ' target="_blank" rel="noreferrer"' : "";
    return `<a href="${safeUrl}"${ext}>${label}</a>`;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  return t;
}

function parseTableRow(row) {
  let s = row.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function renderBlocks(md) {
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const h = line.match(/^(#{2,3})\s+(.*)$/);
    if (h) { const level = h[1].length; html.push(`<h${level}>${inline(h[2].trim())}</h${level}>`); i++; continue; }
    if (/^#\s+/.test(line)) { html.push(`<h2>${inline(line.replace(/^#\s+/, ""))}</h2>`); i++; continue; } // no H1 inside content

    if (/^\s*[-*_](?:\s*[-*_]){2,}\s*$/.test(line)) { html.push("<hr />"); i++; continue; }

    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      const head = headers.map((cell) => `<th>${inline(cell)}</th>`).join("");
      const body = rows.map((row) => `<tr>${headers.map((_, idx) => `<td>${inline(row[idx] || "")}</td>`).join("")}</tr>`).join("");
      html.push(`<div class="blog-table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`);
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const quotes = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        const q = lines[i].replace(/^\s*>\s?/, "").trim();
        if (q) quotes.push(`<p>${inline(q)}</p>`);
        i++;
      }
      if (quotes.length) html.push(`<blockquote>${quotes.join("")}</blockquote>`);
      continue;
    }

    if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
        const checked = m[1].toLowerCase() === "x";
        items.push(`<li><input type="checkbox" disabled${checked ? " checked" : ""} /><span>${inline(m[2])}</span></li>`);
        i++;
      }
      html.push(`<ul class="blog-checklist">${items.join("")}</ul>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      html.push(`<ul>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</ul>`); continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      html.push(`<ol>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</ol>`); continue;
    }

    const para = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,3})\s/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i])) { para.push(lines[i]); i++; }
    html.push(`<p>${inline(para.join(" "))}</p>`);
  }
  return html.join("\n");
}

export default function BlogContent({ markdown = "", className = "", fontSize = "" }) {
  const ref = useRef(null);
  const size = /^\d{2}$/.test(String(fontSize)) ? `${fontSize}px` : undefined;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const imgs = Array.from(root.querySelectorAll("img.blog-inline-img"));
    const handlers = imgs.map((img) => {
      const onErr = () => {
        if (img.src && !img.src.endsWith(BLOG_PLACEHOLDER_IMAGE)) {
          img.src = BLOG_PLACEHOLDER_IMAGE; // broken linked image → placeholder
        }
      };
      img.addEventListener("error", onErr);
      return [img, onErr];
    });
    return () => handlers.forEach(([img, onErr]) => img.removeEventListener("error", onErr));
  }, [markdown]);

  return (
    <div
      ref={ref}
      className={`blog-content ${className}`}
      style={size ? { fontSize: size } : undefined}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: renderBlocks(markdown) }}
    />
  );
}
