import { seriesByLocale, summaries } from "./catalog.server";
import { alternates, site } from "../lib/seo";

function xml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const entries = summaries.map((post) => ({
  ...post,
  url:
    site +
    "/" +
    post.language +
    (post.chapter ? "/naruto-what-if/" : "/posts/") +
    post.slug,
}));
const localizedPages = ["/", "/archive"].flatMap((path) => {
  const variants = alternates(path);
  const links = variants
    .map(
      ({ hrefLang, href }) =>
        `<xhtml:link rel="alternate" hreflang="${hrefLang}" href="${xml(href)}" />`,
    )
    .join("\n");
  return variants
    .filter(({ hrefLang }) => hrefLang !== "x-default")
    .map(({ href }) => `<url><loc>${xml(href)}</loc>\n${links}</url>`);
});
const publications = [
  ...[...seriesByLocale.values()].map(
    (series) => site + "/" + series.language + "/naruto-what-if",
  ),
  ...entries.map((post) => post.url),
].map((url) => `<url><loc>${xml(url)}</loc></url>`);
export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...localizedPages, ...publications].join("\n")}
</urlset>`;

export const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>brunosrz Blog</title><link>${site}/</link><description>Blog de Bruno Soares</description>
${entries.map((post) => `<item><title>${xml(post.title)}</title><link>${post.url}</link><guid>${post.url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${xml(post.description)}</description></item>`).join("\n")}
</channel></rss>`;
