import {
  HeadContent,
  Scripts,
  createRootRoute,
  Link,
} from "@tanstack/react-router";
import { getLocale } from "../paraglide/runtime.js";
import * as m from "../paraglide/messages.js";
import { getCatalog } from "../content/blog";
import Header from "../components/Header";
import Footer from "../components/Footer";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  loader: () => getCatalog(),
  staleTime: Infinity,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "Bruno Soares" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: `/site-${getLocale()}.webmanifest` },
      {
        rel: "alternate",
        type: "application/rss+xml",
        title: "brunosrz Blog",
        href: "/rss.xml",
      },
    ],
  }),
  notFoundComponent: () => (
    <main className="wrap">
      <h1>{m.not_found()}</h1>
      <Link to="/">{m.back()}</Link>
    </main>
  ),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const { posts } = Route.useLoaderData();
  return (
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch{}',
          }}
        />
      </head>
      <body>
        <a href="#content" className="skip">
          {m.skip()}
        </a>
        <Header posts={posts} />
        <div id="content" tabIndex={-1}>
          {children}
        </div>
        <Footer />
        <Scripts />
      </body>
    </html>
  );
}
