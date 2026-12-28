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
    expect(html).toContain(`lang="${locale}"`);
    expect(html).toContain("Capítulo 09");
    expect(html).toContain(`rel="canonical" href="${origin}${path}"`);
    expect(html).not.toContain("ProfilePage");
    await page.goto(path);
    await expect(page).toHaveTitle(/blog/i);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      origin + path,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      origin + "/village.jpg",
    );
    const schema = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(schema ?? "{}")).toMatchObject({
      "@type": "Blog",
      url: origin + path,
      inLanguage: locale,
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
      title.includes("Almoços em Família"),
    );
    const ninth = titles.findIndex((title) =>
      title.includes("Primeiras Palavras"),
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
