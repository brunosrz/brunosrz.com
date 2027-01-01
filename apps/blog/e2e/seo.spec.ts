import { expect, test } from "@playwright/test";

const origin = "https://blog.brunosrz.com";

test("opening the domain keeps the reader on the blog", async ({
  page,
  baseURL,
}) => {
  await page.goto("/");
  expect(new URL(page.url()).origin).toBe(baseURL);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https:\/\/blog\.brunosrz\.com\/(en|pt-BR)\/$/,
  );
  await expect(page.locator("main h1")).toContainText(/blog/i);
  await expect(page.locator("main .posts a").first()).toBeVisible();
});

for (const locale of ["pt-BR", "en"]) {
  test(`renders a localized blog index in ${locale}`, async ({
    page,
    request,
  }) => {
    const path = "/" + locale + "/";
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html.match(/<html\b[^>]*>/)?.[0]).toContain(`lang="${locale}"`);
    expect(html).toContain(locale === "en" ? "Chapter 09" : "Capítulo 09");
    expect(html).toContain(`rel="canonical" href="${origin}${path}"`);
    expect(html).not.toContain("ProfilePage");
    const card = "/social-card-" + locale + ".jpg";
    const head = html.split("</head>")[0];
    expect(head).toContain(`property="og:image" content="${origin}${card}"`);
    expect(head).toContain(`name="twitter:image" content="${origin}${card}"`);
    expect(head).toContain("index, follow, max-image-preview:large");
    const image = await request.get(card, { maxRedirects: 0 });
    expect(image.status()).toBe(200);
    expect(image.headers()["content-type"]).toContain("image/jpeg");
    await page.goto(path);
    await expect(page).toHaveTitle(/blog/i);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      origin + path,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      origin + card,
    );
    const meta = async (key: string) => {
      const attr = key.startsWith("og:") ? "property" : "name";
      return page.locator(`meta[${attr}="${key}"]`).getAttribute("content");
    };
    expect(await meta("og:image:type")).toBe("image/jpeg");
    expect(await meta("og:image:width")).toBe("1200");
    expect(await meta("og:image:height")).toBe("630");
    expect(await meta("og:image:alt")).toMatch(
      locale === "en" ? /fox/i : /raposa/i,
    );
    expect(await meta("og:locale:alternate")).toBe(
      locale === "en" ? "pt_BR" : "en_US",
    );
    expect(await meta("twitter:card")).toBe("summary_large_image");
    expect(await meta("twitter:title")).toBe(await page.title());
    expect(await meta("twitter:description")).toBe(await meta("description"));
    expect(await meta("twitter:image:alt")).toBe(await meta("og:image:alt"));
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/site-" + locale + ".webmanifest",
    );
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute(
      "href",
      origin + "/en/",
    );
    const dimensions = await page.evaluate(async (src) => {
      const banner = new Image();
      banner.src = src;
      await banner.decode();
      return [banner.naturalWidth, banner.naturalHeight];
    }, card);
    expect(dimensions).toEqual([1200, 630]);
    const schema = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(schema ?? "{}")).toMatchObject({
      "@type": "Blog",
      url: origin + path,
      inLanguage: locale,
      image: origin + card,
      author: {
        "@id": "https://www.brunosrz.com/#person",
        name: "Bruno Soares",
      },
    });
    for (const lang of ["en", "pt-BR"]) {
      await expect(page.locator(`link[hreflang="${lang}"]`)).toHaveAttribute(
        "href",
        origin + "/" + lang + "/",
      );
    }
    const chapters = page.locator('.posts a[href*="/naruto-what-if/"]');
    const titles = await chapters.allTextContents();
    const first = titles.findIndex((title) =>
      title.includes(locale === "en" ? "Family Lunches" : "Almoços em Família"),
    );
    const ninth = titles.findIndex((title) =>
      title.includes(locale === "en" ? "First Words" : "Primeiras Palavras"),
    );
    expect(ninth).toBeGreaterThanOrEqual(0);
    expect(first).toBeGreaterThan(ninth);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test("serves the English chapter in social previews and search", async ({
  page,
}) => {
  const path = "/naruto-what-if/chapter-01-family-lunches";
  const canonical = origin + "/en" + path;
  const response = await page.goto("/en" + path);
  const head = (await response!.text()).split("</head>")[0];
  expect(head).toContain('property="og:type" content="article"');
  expect(head).toContain(
    'property="article:published_time" content="2026-12-19"',
  );
  expect(head).toContain('property="og:locale" content="en_US"');
  const cover =
    origin + "/covers/naruto-what-if/chapter-01-family-lunches.webp";
  expect(head).toContain(`property="og:image" content="${cover}"`);
  expect(head).toContain(`name="twitter:image" content="${cover}"`);
  expect(head).toContain('property="og:image:type" content="image/webp"');
  expect(head).toMatch(
    /property="og:image:alt" content="Cover of [^"]*Family Lunches[^"]*"/,
  );
  expect(head).not.toContain(origin + "/social-card-en.jpg");
  expect(head).not.toContain("hreflang=");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    canonical,
  );
  const json = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(JSON.parse(json ?? "{}")).toMatchObject({
    "@type": "BlogPosting",
    datePublished: "2026-12-19",
    mainEntityOfPage: canonical,
    inLanguage: "en",
    author: { "@id": "https://www.brunosrz.com/#person" },
    isPartOf: { "@id": origin + "/en/#blog" },
  });
});

test("opens the series and navigates from chapter to chapter", async ({
  page,
}) => {
  await page.goto("/pt-BR/");
  await page.getByRole("link", { name: "Ver série" }).click();
  await expect(page.locator("article")).toContainText("Masashi Kishimoto");
  await page.getByRole("link", { name: "Começar a ler" }).click();
  await expect(page.locator("h1")).toContainText("Almoços em Família");
  await page.getByRole("link", { name: "Próximo" }).click();
  await expect(page.locator("h1")).toContainText("A Noite da Raposa");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    origin + "/pt-BR/naruto-what-if/chapter-02-night-of-the-fox",
  );
  await page.getByRole("link", { name: "Anterior" }).click();
  await expect(page.locator("h1")).toContainText("Almoços em Família");
});

test("searches titles without accents, closes search and remembers the theme", async ({
  page,
}) => {
  await page.goto("/pt-BR/archive");
  await page.getByRole("button", { name: "Alternar tema" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Buscar publicações" }).click();
  const search = page.getByRole("searchbox");
  await search.fill("almoços inventados");
  await expect(page.getByRole("status")).toContainText("Nenhuma");
  await search.fill("almocos familia");
  await page.getByRole("dialog").getByRole("link").click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("h1")).toContainText("Almoços em Família");
});

test("serves feeds without locale redirects and returns 404 for absent content", async ({
  request,
}) => {
  for (const name of ["sitemap", "rss"]) {
    const result = await request.get("/" + name + ".xml", { maxRedirects: 0 });
    expect(result.status()).toBe(200);
    expect(result.headers()["content-type"]).toContain("xml");
    expect(await result.text()).toContain(
      origin + "/pt-BR/naruto-what-if/chapter-09-first-words",
    );
  }
  expect((await request.get("/pt-BR/posts/unknown")).status()).toBe(404);
});
