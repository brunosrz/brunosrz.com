import { describe, expect, it } from "vitest";
import { loadNarutoWhatIf } from "../src/content/naruto-what-if";
import { parseMarkdown, renderMarkdown } from "../src/lib/markdown";

describe("Naruto What If series", () => {
  it("publishes chapters 01-09 in order, none as draft", () => {
    const series = loadNarutoWhatIf();
    expect(series.chapters.map((chapter) => chapter.chapter)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    for (const chapter of series.chapters) {
      expect(chapter.slug).toMatch(/^chapter-0\d-/);
      expect(chapter.title).toContain("Naruto What If");
      expect(chapter.html).toContain("Masashi Kishimoto");
      expect(chapter.html.length).toBeGreaterThan(1000);
    }
  });

  it("credits the original author on the series index", () => {
    const series = loadNarutoWhatIf();
    expect(series.html).toContain("sem fins lucrativos");
    expect(series.html).toContain("Masashi Kishimoto");
  });
});

describe("markdown renderer", () => {
  it("reads frontmatter with Windows line endings", () => {
    const doc = parseMarkdown(
      "---\r\nslug: chapter-03\r\nchapter: 3\r\ndraft: false\r\n---\r\nTexto",
    );
    expect(doc.frontmatter).toEqual({
      slug: "chapter-03",
      chapter: 3,
      draft: false,
    });
    expect(doc.body).toBe("Texto");
  });

  it("parses frontmatter and escapes raw HTML", () => {
    const doc = parseMarkdown(
      '---\ntitle: "Teste"\nchapter: 3\ndraft: false\n---\n\n# Oi\n\n<script>alert(1)</script> e **negrito**.',
    );
    expect(doc.frontmatter).toMatchObject({
      title: "Teste",
      chapter: 3,
      draft: false,
    });
    const html = renderMarkdown(doc.body);
    expect(html).toContain("<h1>Oi</h1>");
    expect(html).not.toContain("<script>");
    expect(html).toContain("<strong>negrito</strong>");
  });
});
