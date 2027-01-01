import { createFileRoute } from "@tanstack/react-router";
import Article from "../../components/Article";
import { getPost } from "../../content/blog";
import { pageHead } from "../../lib/seo";

export const Route = createFileRoute("/naruto-what-if/$slug")({
  loader: ({ params }) =>
    getPost({ data: { slug: params.slug, series: true } }),
  head: ({ loaderData: post }) =>
    post
      ? pageHead(
          "/naruto-what-if/" + post.slug,
          post.title + " · brunosrz",
          post.description,
          "BlogPosting",
          post.language,
          post.date,
          post.cover,
        )
      : {},
  component: () => <Article article={Route.useLoaderData()} />,
});
