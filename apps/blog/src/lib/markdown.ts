// Minimal Markdown renderer for the blog's own content files.
// Supports the subset the published texts use: headings, paragraphs,
// emphasis, strong, inline code, links, lists, blockquotes and rules.
// Raw HTML in the source is always escaped, never passed through.

export interface Frontmatter {
  [key: string]: string | number | boolean | string[];
}

export interface MarkdownDocument {
  frontmatter: Frontmatter;
  body: string;
}

export function parseMarkdown(source: string): MarkdownDocument {
  const match = source
    .replaceAll("\r\n", "\n")
    .match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: source };
  const frontmatter: Frontmatter = {};
  for (const line of match[1].split("\n")) {
    const field = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!field) continue;
    frontmatter[field[1]] = parseValue(field[2].trim());
  }
  return { frontmatter, body: match[2] };
}

function parseValue(raw: string): string | number | boolean | string[] {
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (/^-?\d+$/.test(raw)) return Number(raw);
  if (raw.startsWith("[") && raw.endsWith("]")) {
    return raw
      .slice(1, -1)
      .split(",")
      .map((item) => unquote(item.trim()))
      .filter(Boolean);
  }
  return unquote(raw);
}

function unquote(raw: string): string {
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    try {
      return JSON.parse(raw.replace(/^'/, '"').replace(/'$/, '"')) as string;
    } catch {
      return raw.slice(1, -1);
    }
  }
  return raw;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderInline(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g,
      '<a href="$2">$1</a>',
    );
}

export function renderMarkdown(body: string): string {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const html: string[] = [];
  for (const block of blocks) {
    const text = block.trim();
    if (!text) continue;
    if (/^(-{3,}|\*{3,})$/.test(text)) {
      html.push("<hr />");
      continue;
    }
    const heading = text.match(/^(#{1,6})\s+(.+)$/s);
    if (heading && !text.includes("\n")) {
      const level = heading[1].length;
      html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
      continue;
    }
    const lines = text.split("\n");
    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      const items = lines
        .map(
          (line) => `<li>${renderInline(line.replace(/^\s*[-*]\s+/, ""))}</li>`,
        )
        .join("");
      html.push(`<ul>${items}</ul>`);
      continue;
    }
    if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
      const items = lines
        .map(
          (line) =>
            `<li>${renderInline(line.replace(/^\s*\d+\.\s+/, ""))}</li>`,
        )
        .join("");
      html.push(`<ol>${items}</ol>`);
      continue;
    }
    if (lines.every((line) => line.startsWith(">"))) {
      const quote = lines.map((line) => line.replace(/^>\s?/, "")).join(" ");
      html.push(`<blockquote><p>${renderInline(quote)}</p></blockquote>`);
      continue;
    }
    html.push(`<p>${renderInline(lines.join(" "))}</p>`);
  }
  return html.join("\n");
}
