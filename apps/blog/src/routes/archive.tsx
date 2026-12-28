import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { PostDate, PostLink } from "../components/PostList";
import { pageHead } from "../lib/seo";
import * as m from "../paraglide/messages.js";

export const Route = createFileRoute("/archive")({
  head: () =>
    pageHead(
      "/archive",
      m.archive() + " · brunosrz",
      m.archive_description(),
      "CollectionPage",
    ),
  component: Archive,
});
function Archive() {
  const { posts } = useLoaderData({ from: "__root__" });
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))];
  return (
    <main className="wrap narrow">
      <h1>{m.archive()}</h1>
      {years.map((year) => (
        <section key={year} className="archive">
          <h2>{year}</h2>
          {posts
            .filter((post) => post.date.startsWith(year))
            .map((post) => (
              <PostLink post={post} key={`${post.chapter}:${post.slug}`}>
                <PostDate date={post.date} />
                <span lang={post.language}>{post.title}</span>
              </PostLink>
            ))}
        </section>
      ))}
    </main>
  );
}
