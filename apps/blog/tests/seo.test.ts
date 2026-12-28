import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

import { rss, sitemap } from "../src/content/feeds.server";
import { summaries } from "../src/content/catalog.server";

const faviconSvg = await readFile("public/favicon.svg", "utf8");
const robots = await readFile("public/robots.txt", "utf8");
const manifests = (await Promise.all(
  ["en", "pt-BR"].map(async (locale) =>
    JSON.parse(await readFile(`public/site-${locale}.webmanifest`, "utf8")),
  ),
)) as Array<{
  lang: string;
  start_url: string;
  icons: Array<{ sizes: string; src: string }>;
}>;

function readPngDimensions(png: Buffer): { width: number; height: number } {
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
  };
}

describe("blog SEO assets", () => {
  it("uses the blog domain in robots, sitemap and the feed", () => {
    const origin = "https://blog.brunosrz.com";
    expect(robots).toContain("Sitemap: " + origin + "/sitemap.xml");
    const parse = (text: string) =>
      new DOMParser().parseFromString(text, "application/xml");
    const map = parse(sitemap);
    const feed = parse(rss);
    expect(map.querySelector("parsererror")).toBeNull();
    expect(feed.querySelector("parsererror")).toBeNull();
    const urls = Array.from(
      map.querySelectorAll("loc"),
      (item) => item.textContent,
    );
    expect(urls).toContain(origin + "/pt-BR/");
    expect(urls).toContain(origin + "/en/");
    expect(urls.every((url) => url.startsWith(origin + "/"))).toBe(true);
    const links = Array.from(
      feed.querySelectorAll("item link"),
      (link) => link.textContent,
    );
    expect(links).toHaveLength(summaries.length);
    expect(new Set(links).size).toBe(links.length);
    for (const link of links) expect(urls).toContain(link);
  });
  it("ships square favicon variants and blog manifests", async () => {
    expect(faviconSvg).toContain('viewBox="0 0 64 64"');
    for (const [file, size] of [
      ["public/favicon-16x16.png", 16],
      ["public/favicon-32x32.png", 32],
      ["public/favicon-48x48.png", 48],
      ["public/apple-touch-icon.png", 180],
      ["public/android-chrome-192x192.png", 192],
      ["public/android-chrome-512x512.png", 512],
    ] as const) {
      const dimensions = readPngDimensions(await readFile(file));
      expect(dimensions).toEqual({ width: size, height: size });
    }

    expect(manifests.map(({ lang, start_url }) => [lang, start_url])).toEqual([
      ["en", "/en/"],
      ["pt-BR", "/pt-BR/"],
    ]);
    for (const manifest of manifests) {
      expect(manifest.icons.map((icon) => icon.sizes)).toEqual([
        "192x192",
        "512x512",
      ]);
    }
    expect((await readFile("public/favicon.ico")).subarray(0, 4)).toEqual(
      Buffer.from([0, 0, 1, 0]),
    );
  });
});
