import { Link, createFileRoute } from "@tanstack/react-router";
import { loadNarutoWhatIf } from "../../content/naruto-what-if";

export const Route = createFileRoute("/naruto-what-if/")({
  head: () => {
    const series = loadNarutoWhatIf();
    return {
      meta: [
        { title: `${series.title} — brunosrz` },
        { name: "description", content: series.description },
      ],
    };
  },
  component: SeriesPage,
});

function SeriesPage() {
  const series = loadNarutoWhatIf();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14 sm:px-8">
      <article
        className="prose prose-invert max-w-none"
        dangerouslySetInnerHTML={{ __html: series.html }}
      />
      <h2 className="mt-12 text-2xl font-bold">Capítulos</h2>
      <ol className="mt-6 space-y-4">
        {series.chapters.map((chapter) => (
          <li key={chapter.slug}>
            <Link
              to="/naruto-what-if/$slug"
              params={{ slug: chapter.slug }}
              className="block rounded-lg border border-white/10 p-4 transition hover:border-white/30"
            >
              <span className="font-semibold">{chapter.title}</span>
              <span className="mt-1 block text-sm text-white/70">
                {chapter.description}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
