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
      { name: "theme-color", content: "#111113" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        href: "/favicon-32x32.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        href: "/favicon-16x16.png",
      },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/apple-touch-icon.png",
      },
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
