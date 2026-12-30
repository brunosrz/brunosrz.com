import { Link, useLoaderData } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { chaptersInOrder, type Post } from "../content/blog";
import { PostDate, ReadingTime, PostLink } from "./PostList";
import * as m from "../paraglide/messages.js";

export default function Article({
  article,
}: {
  article: Post & { html: string };
}) {
  const { series, posts } = useLoaderData({ from: "__root__" });
  const chapters = chaptersInOrder(posts);
  const index = chapters.findIndex((p) => p.slug === article.slug);
  const previous = chapters[index - 1],
    next = chapters[index + 1];
  return (
    <main className={article.chapter ? "wrap reader" : "wrap narrow"}>
      <div>
        <Link className="back" to={article.chapter ? "/naruto-what-if" : "/"}>
          <ArrowLeft size={16} />
          {article.chapter ? series.title : "Blog"}
        </Link>
        <h1 lang={article.language}>{article.heading}</h1>
        <div className="byline">
          Bruno Soares <PostDate date={article.date} />
          <ReadingTime post={article} />
        </div>
        {article.cover && <img className="cover" src={article.cover} alt="" />}
        <article
          lang={article.language}
          className="article"
          dangerouslySetInnerHTML={{ __html: article.html }}
        />
        {article.chapter && (
          <nav className="pager" aria-label={m.toc()}>
            {previous && (
              <PostLink post={previous}>
                <ArrowLeft size={16} />
                {m.previous()}
              </PostLink>
            )}
            {next && (
              <PostLink post={next}>
                {m.next()}
                <ArrowRight size={16} />
              </PostLink>
            )}
          </nav>
        )}
      </div>
      {article.chapter && (
        <aside>
          <h2>{m.toc()}</h2>
          {chapters.map((post) => (
            <PostLink key={post.slug} post={post}>
              <span>{String(post.chapter).padStart(2, "0")}</span>
              {post.heading.replace(/^Capítulo \d+ — /, "")}
            </PostLink>
          ))}
        </aside>
      )}
    </main>
  );
}
