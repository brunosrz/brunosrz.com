import { getLocale, type Locale } from "../paraglide/runtime.js";
import { cover_alt, social_alt } from "../paraglide/messages.js";

export const site = "https://blog.brunosrz.com";
const author = {
  "@type": "Person",
  "@id": "https://www.brunosrz.com/#person",
  name: "Bruno Soares",
  alternateName: "brunosrz",
  url: "https://www.brunosrz.com/",
  sameAs: ["https://github.com/brunosrz"],
};

export function alternates(path: string) {
  return ["en", "pt-BR", "x-default"].map((hrefLang) => ({
    rel: "alternate",
    hrefLang,
    href: site + "/" + (hrefLang === "pt-BR" ? "pt-BR" : "en") + path,
  }));
}

export function pageHead(
  path: string,
  title: string,
  description: string,
  type: "Blog" | "CollectionPage" | "BlogPosting",
  language?: Locale,
  date?: string,
  image?: string | null,
) {
  const locale = language ?? getLocale();
  const url = site + "/" + locale + path;
  const imageUrl = image
    ? image.startsWith("http")
      ? image
      : site + image
    : site + "/social-card-" + locale + ".jpg";
  const alt = image
    ? cover_alt({ title: title.replace(/ · brunosrz$/, "") }, { locale })
    : social_alt({}, { locale });
  const blogId = site + "/" + locale + "/#blog";
  const article = type === "BlogPosting";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      {
        property: "og:type",
        content: article ? "article" : "website",
      },
      { property: "og:site_name", content: "brunosrz Blog" },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: imageUrl },
      {
        property: "og:image:type",
        content: image?.endsWith(".webp") ? "image/webp" : "image/jpeg",
      },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: alt },
      { property: "og:locale", content: locale === "en" ? "en_US" : "pt_BR" },
      ...(!language
        ? [
            {
              property: "og:locale:alternate",
              content: locale === "en" ? "pt_BR" : "en_US",
            },
          ]
        : []),
      ...(article && date
        ? [
            { property: "article:published_time", content: date },
            { property: "article:author", content: author.url },
          ]
        : []),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
      { name: "twitter:image:alt", content: alt },
    ],
    links: [
      { rel: "canonical", href: url },
      ...(language ? [] : alternates(path)),
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": type,
          "@id":
            type === "Blog"
              ? blogId
              : url + (article ? "#post" : "#collection"),
          name: title,
          headline: title,
          description,
          inLanguage: locale,
          url,
          image: imageUrl,
          datePublished: date,
          author,
          mainEntityOfPage: article ? url : undefined,
          isPartOf:
            type === "Blog" ? undefined : { "@type": "Blog", "@id": blogId },
        }).replaceAll("<", "\\u003c"),
      },
    ],
  };
}
