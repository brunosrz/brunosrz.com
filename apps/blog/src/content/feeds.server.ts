import { summaries } from "./catalog.server";
import { site } from "../lib/seo";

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
const pages = [
  "/pt-BR/",
  "/en/",
  "/pt-BR/archive",
  "/en/archive",
  "/pt-BR/naruto-what-if",
].map((path) => site + path);
export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, ...entries.map((post) => post.url)].map((url) => `<url><loc>${xml(url)}</loc></url>`).join("\n")}
</urlset>`;

export const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>brunosrz Blog</title><link>${site}/</link><description>Blog de Bruno Soares</description>
${entries.map((post) => `<item><title>${xml(post.title)}</title><link>${post.url}</link><guid>${post.url}</guid><pubDate>${new Date(post.date).toUTCString()}</pubDate><description>${xml(post.description)}</description></item>`).join("\n")}
</channel></rss>`;
