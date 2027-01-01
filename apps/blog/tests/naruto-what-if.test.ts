import { describe, expect, it } from "vitest";
import { posts, readPost, series } from "../src/content/catalog.server";
import { parseMarkdown, renderMarkdown } from "../src/lib/markdown";

describe("Naruto What If series", () => {
  it("publishes chapters 01-09 in order, none as draft", () => {
    const chapters = posts
      .filter(
        (post) =>
          post.chapter && post.chapter <= 9 && post.language === "pt-BR",
      )
      .reverse();
    expect(chapters.map((chapter) => chapter.chapter)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
    for (const chapter of chapters) {
      expect(chapter.slug).toMatch(/^chapter-0\d-/);
      expect(chapter.title).toContain("Naruto What If");
      expect(chapter.html).toContain("Masashi Kishimoto");
      expect(chapter.html.length).toBeGreaterThan(1000);
    }
  });

  it("has a work cover and a chapter 01 cover", () => {
    expect(series.cover).toBe("/covers/naruto-what-if/cover.webp");
    const chapter01 = posts.find(
      (post) => post.chapter === 1 && post.language === "pt-BR",
    );
    expect(chapter01?.cover).toBe(
      "/covers/naruto-what-if/chapter-01-family-lunches.webp",
    );
    for (const post of posts) {
      if (post.cover) {
        expect(post.cover).toMatch(
          /^\/covers\/naruto-what-if\/[a-z0-9-]+\.webp$/,
        );
      }
    }
  });

  it("rejects a cover outside the covers folder", () => {
    expect(() =>
      readPost(
        "---\nslug: exemplo\ndate: 2026-12-01\ndraft: false\ntitle: Exemplo\ndescription: Resumo\ncover: /etc/passwd\n---\n# Exemplo\n\nTexto",
        false,
      ),
    ).toThrow("Invalid post metadata");
  });

  it("publishes every chapter and post in English too", () => {
    const english = posts.filter((post) => post.language === "en");
    const chapters = english
      .filter((post) => post.chapter)
      .map((post) => post.chapter)
      .sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(chapters).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(english.filter((post) => !post.chapter)).toHaveLength(3);
    for (const post of english) {
      expect(post.html.length).toBeGreaterThan(200);
    }
  });

  it("credits the original author on the series index", () => {
    expect(series.html).toContain("sem fins lucrativos");
    expect(series.html).toContain("Masashi Kishimoto");
  });
});

describe("markdown renderer", () => {
  it("excludes drafts and entries without a publication decision", () => {
    expect(readPost("---\ndraft: true\n---\nPrivate", false)).toBeNull();
    expect(readPost("# Private", false)).toBeNull();
  });
  it("indexes standalone posts without a chapter or a repeated title", () => {
    const post = readPost(
      "---\nslug: exemplo\ndate: 2026-12-01\ndraft: false\ntitle: Exemplo\ndescription: Resumo\n---\n# Exemplo\n\nTexto",
      false,
    );
    expect(post).toMatchObject({
      heading: "Exemplo",
      chapter: null,
      html: "<p>Texto</p>",
      minutes: 1,
    });
  });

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
