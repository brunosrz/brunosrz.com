import { createFileRoute } from "@tanstack/react-router";
import Article from "../../components/Article";
import { getPost } from "../../content/blog";
import { pageHead } from "../../lib/seo";

export const Route = createFileRoute("/posts/$slug")({
  loader: ({ params }) =>
    getPost({ data: { slug: params.slug, series: false } }),
  head: ({ loaderData: post }) =>
    post
      ? pageHead(
          "/posts/" + post.slug,
          post.title + " · brunosrz",
          post.description,
          "BlogPosting",
          post.language,
          post.date,
          post.banner,
        )
      : {},
  component: () => <Article article={Route.useLoaderData()} />,
});
