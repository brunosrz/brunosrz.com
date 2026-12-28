import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { loadNarutoWhatIf } from "../../content/naruto-what-if";

export const Route = createFileRoute("/naruto-what-if/$slug")({
  loader: ({ params }) => {
    const series = loadNarutoWhatIf();
    const position = series.chapters.findIndex(
      (chapter) => chapter.slug === params.slug,
    );
    if (position < 0) throw notFound();
    return {
      chapter: series.chapters[position],
      previous: series.chapters[position - 1] ?? null,
      next: series.chapters[position + 1] ?? null,
    };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.chapter.title} — brunosrz` },
          { name: "description", content: loaderData.chapter.description },
        ]
      : [],
  }),
  component: ChapterPage,
});

function ChapterPage() {
  const { chapter, previous, next } = Route.useLoaderData();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8">
      <p className="mb-8 text-sm">
        <Link to="/naruto-what-if" className="underline underline-offset-4">
          Naruto — What If: índice da série
        </Link>
      </p>
      <article
        className="prose prose-invert max-w-none"
        dangerouslySetInnerHTML={{ __html: chapter.html }}
      />
      <nav
        aria-label="Capítulos anterior e próximo"
        className="mt-14 flex flex-wrap justify-between gap-4 border-t border-white/10 pt-6 text-sm"
      >
        {previous ? (
          <Link
            to="/naruto-what-if/$slug"
            params={{ slug: previous.slug }}
            className="underline underline-offset-4"
          >
            ← Capítulo {String(previous.chapter).padStart(2, "0")}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to="/naruto-what-if/$slug"
            params={{ slug: next.slug }}
            className="underline underline-offset-4"
          >
            Capítulo {String(next.chapter).padStart(2, "0")} →
          </Link>
        ) : null}
      </nav>
    </main>
  );
}
