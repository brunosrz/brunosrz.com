import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { posts, series, summaries, type Post } from "./catalog.server";
export type { Post } from "./catalog.server";

export function chaptersInOrder(entries: Post[]) {
  return entries
    .filter((post): post is Post & { chapter: number } => post.chapter !== null)
    .sort((a, b) => a.chapter - b.chapter);
}

export const getCatalog = createServerFn({ method: "GET" }).handler(() => ({
  series,
  posts: summaries,
}));

export const getPost = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string(), series: z.boolean() }))
  .handler(({ data }) => {
    const article = posts.find(
      (post) =>
        post.slug === data.slug && (post.chapter !== null) === data.series,
    );
    if (!article) throw notFound();
    return article;
  });
