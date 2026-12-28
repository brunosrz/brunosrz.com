import { paraglideMiddleware } from "./paraglide/server.js";
import { rss, sitemap } from "./content/feeds.server";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

export default createServerEntry({
  fetch(request, options) {
    const path = new URL(request.url).pathname;
    if (path === "/sitemap.xml" || path === "/rss.xml") {
      const feed = path === "/rss.xml";
      return new Response(feed ? rss : sitemap, {
        headers: {
          "Content-Type":
            (feed ? "application/rss+xml" : "application/xml") +
            "; charset=utf-8",
        },
      });
    }
    return paraglideMiddleware(request, () => handler.fetch(request, options));
  },
});
