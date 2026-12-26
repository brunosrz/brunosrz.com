import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { m } from "../paraglide/messages.js";
import { getLocale } from "../paraglide/runtime.js";
import { useLab } from "../store";
import "../styles.css";
import geralCss from "../geral.css?url";
import playgroundCss from "../playground.css?url";

const siteUrl = "https://www.brunosrz.com";

export const Route = createRootRoute({
  head: () => {
    const locale = getLocale();
    const canonicalPath = locale === "pt-BR" ? "/pt-BR/" : "/en/";
    const canonicalUrl = new URL(canonicalPath, siteUrl).href;
    const socialCard = `${siteUrl}/social-card-${locale}.png`;
    const socialImageAlt =
      locale === "pt-BR"
        ? "brunosrz — Bruno Soares, engenheiro de software"
        : "brunosrz — Bruno Soares, software engineer";
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: m.titulo() },
        { name: "description", content: m.descricao() },
        { name: "theme-color", content: "#111113" },
        { name: "author", content: "Bruno Soares" },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:type", content: "profile" },
        { property: "og:site_name", content: "brunosrz" },
        { property: "profile:first_name", content: "Bruno" },
        { property: "profile:last_name", content: "Soares" },
        { property: "profile:username", content: "brunosrz" },
        { property: "og:title", content: m.titulo() },
        { property: "og:description", content: m.descricao() },
        { property: "og:url", content: canonicalUrl },
        { property: "og:image", content: socialCard },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:alt", content: socialImageAlt },
        {
          property: "og:locale",
          content: locale === "pt-BR" ? "pt_BR" : "en_US",
        },
        {
          property: "og:locale:alternate",
          content: locale === "pt-BR" ? "en_US" : "pt_BR",
        },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: m.titulo() },
        { name: "twitter:description", content: m.descricao() },
        { name: "twitter:image", content: socialCard },
        { name: "twitter:image:alt", content: socialImageAlt },
      ],
      links: [
        { rel: "canonical", href: canonicalUrl },
        { rel: "alternate", hrefLang: "en", href: `${siteUrl}/en/` },
        { rel: "alternate", hrefLang: "pt-BR", href: `${siteUrl}/pt-BR/` },
        { rel: "alternate", hrefLang: "x-default", href: `${siteUrl}/en/` },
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
        { rel: "manifest", href: `/site-${locale}.webmanifest` },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap",
        },
        { rel: "stylesheet", href: geralCss },
        { rel: "stylesheet", href: playgroundCss },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            "@id": `${canonicalUrl}#profile`,
            url: canonicalUrl,
            name: m.titulo(),
            description: m.descricao(),
            inLanguage: locale,
            mainEntity: {
              "@type": "Person",
              "@id": `${siteUrl}/#person`,
              name: "Bruno Soares",
              alternateName: "brunosrz",
              url: siteUrl,
              image: socialCard,
              jobTitle:
                locale === "pt-BR"
                  ? "Engenheiro de software independente"
                  : "Independent software engineer",
              sameAs: ["https://github.com/brunosrz"],
            },
          }),
        },
      ],
    };
  },
  component: Root,
});

function Root() {
  const [queryClient] = useState(() => new QueryClient());
  const set = useLab((s) => s.set);
  useEffect(() => {
    set({ idioma: getLocale() === "en" ? "en" : "pt" });
  }, [set]);
  return (
    <html lang={getLocale()} data-tema="escuro">
      <head>
        <HeadContent />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          <Outlet />
        </QueryClientProvider>
        <Scripts />
      </body>
    </html>
  );
}
export type { ReactNode };
