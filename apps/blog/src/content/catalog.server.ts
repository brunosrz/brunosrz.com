import { parseMarkdown, renderMarkdown } from "../lib/markdown";
import type { Locale } from "../paraglide/runtime.js";

const files = import.meta.glob<string>(
  "../../content/{naruto-what-if,posts}/*.md",
  {
    eager: true,
    query: "?raw",
    import: "default",
  },
);

export function readPost(source: string, series: boolean) {
  const { frontmatter: fields, body } = parseMarkdown(source);
  if (fields.draft !== false) return null;
  const { title, slug, date, description, chapter, language, cover, banner } =
    fields;
  if (
    typeof title !== "string" ||
    !title ||
    typeof description !== "string" ||
    typeof slug !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2}))?$/.test(
      date,
    ) ||
    !Number.isFinite(Date.parse(date)) ||
    (cover !== undefined &&
      (typeof cover !== "string" ||
        !/^\/covers\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/.test(
          cover,
        ))) ||
    (series &&
      slug !== "index" &&
      (typeof chapter !== "number" ||
        !Number.isInteger(chapter) ||
        chapter < 1))
  ) {
    throw new Error("Invalid post metadata: " + String(title ?? slug));
  }
  const locale: Locale = language === "en" ? "en" : "pt-BR";
  const heading = body.trimStart().match(/^# (.+)\n/);
  const content = heading ? body.trimStart().slice(heading[0].length) : body;
  return {
    slug,
    title,
    description,
    date,
    language: locale,
    chapter: series && typeof chapter === "number" ? chapter : null,
    cover: typeof cover === "string" ? cover : null,
    category: series ? "historias" : "postagens",
    banner: typeof banner === "string" && banner ? banner : null,
    heading: heading?.[1] ?? title,
    minutes: Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 220)),
    html: renderMarkdown(content),
  };
}

function catalog() {
  const posts = [];
  const seriesByLocale = new Map();
  for (const [file, source] of Object.entries(files)) {
    const inSeries = file.includes("/naruto-what-if/");
    const post = readPost(source, inSeries);
    if (!post) continue;
    if (inSeries && post.slug === "index") {
      seriesByLocale.set(post.language, post);
    } else {
      posts.push(post);
    }
  }
  const series = seriesByLocale.get("pt-BR");
  if (!series) throw new Error("Missing Naruto What If index");
  posts.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.chapter ?? 0) - (a.chapter ?? 0) ||
      a.slug.localeCompare(b.slug),
  );
  return { series, seriesByLocale, posts };
}

export const { series, seriesByLocale, posts } = catalog();
export const summaries = posts.map(({ html: _html, ...summary }) => summary);
export type Post = (typeof summaries)[number];
