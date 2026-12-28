import { parseMarkdown, renderMarkdown } from "../lib/markdown";

export interface SeriesChapter {
  slug: string;
  chapter: number;
  title: string;
  description: string;
  date: string;
  html: string;
}

export interface SeriesIndex {
  title: string;
  description: string;
  html: string;
  chapters: SeriesChapter[];
}

const files = import.meta.glob("../../content/naruto-what-if/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function loadNarutoWhatIf(): SeriesIndex {
  let index: SeriesIndex = {
    title: "Naruto — What If",
    description: "",
    html: "",
    chapters: [],
  };
  const chapters: SeriesChapter[] = [];
  for (const source of Object.values(files)) {
    const { frontmatter, body } = parseMarkdown(source);
    if (frontmatter.draft === true) continue;
    if (frontmatter.slug === "index") {
      index = {
        ...index,
        title: text(frontmatter.title) || index.title,
        description: text(frontmatter.description),
        html: renderMarkdown(body),
      };
      continue;
    }
    chapters.push({
      slug: text(frontmatter.slug),
      chapter: Number(frontmatter.chapter ?? 0),
      title: text(frontmatter.title),
      description: text(frontmatter.description),
      date: text(frontmatter.date),
      html: renderMarkdown(body),
    });
  }
  chapters.sort((a, b) => a.chapter - b.chapter);
  return { ...index, chapters };
}
