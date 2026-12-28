import { getLocale } from "../paraglide/runtime.js";

export const site = "https://blog.brunosrz.com";
export function pageHead(
  path: string,
  title: string,
  description: string,
  type: "Blog" | "CollectionPage" | "BlogPosting",
  language?: string,
  date?: string,
) {
  const locale = language ?? getLocale();
  const url = site + "/" + locale + path;
  const image = site + "/village.jpg";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      {
        property: "og:type",
        content: type === "BlogPosting" ? "article" : "website",
      },
      { property: "og:site_name", content: "brunosrz Blog" },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: image },
      { property: "og:locale", content: locale === "en" ? "en_US" : "pt_BR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: image },
    ],
    links: [
      { rel: "canonical", href: url },
      ...(!language
        ? ["en", "pt-BR", "x-default"].map((hrefLang) => ({
            rel: "alternate",
            hrefLang,
            href: site + "/" + (hrefLang === "en" ? "en" : "pt-BR") + path,
          }))
        : []),
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": type,
          name: title,
          headline: title,
          description,
          inLanguage: locale,
          url,
          image,
          datePublished: date,
          author: {
            "@type": "Person",
            name: "Bruno Soares",
            url: "https://www.brunosrz.com/",
          },
        }).replaceAll("<", "\\u003c"),
      },
    ],
  };
}
