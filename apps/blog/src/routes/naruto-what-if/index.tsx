import { Link, createFileRoute, useLoaderData } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PostList } from "../../components/PostList";
import { chaptersInOrder } from "../../content/blog";
import { pageHead } from "../../lib/seo";
import * as m from "../../paraglide/messages.js";

export const Route = createFileRoute("/naruto-what-if/")({
  loader: async ({ parentMatchPromise }) => {
    const parent = await parentMatchPromise;
    return parent.loaderData?.series;
  },
  head: ({ loaderData: series }) =>
    series
      ? pageHead(
          "/naruto-what-if",
          series.title + " · brunosrz",
          series.description,
          "CollectionPage",
          series.language,
          undefined,
          series.cover,
        )
      : {},
  component: Series,
});
function Series() {
  const { series, posts } = useLoaderData({ from: "__root__" });
  const chapters = chaptersInOrder(posts);
  return (
    <main className="wrap narrow">
      <Link className="back" to="/">
        <ArrowLeft size={16} /> Blog
      </Link>
      <article className="article" lang={series.language}>
        <h1>{series.title}</h1>
        {series.cover && <img className="cover" src={series.cover} alt="" />}
        <div dangerouslySetInnerHTML={{ __html: series.html }} />
      </article>
      {chapters[0] && (
        <Link
          className="cta"
          to="/naruto-what-if/$slug"
          params={{ slug: chapters[0].slug }}
        >
          {m.start()}
          <ArrowRight size={16} />
        </Link>
      )}
      <div className="section-title">
        <h2>{m.toc()}</h2>
      </div>
      <PostList posts={chapters} />
    </main>
  );
}
