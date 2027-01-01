import { Link, createFileRoute, useLoaderData } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Rss } from "lucide-react";
import { PostList } from "../components/PostList";
import { pageHead } from "../lib/seo";
import * as m from "../paraglide/messages.js";

export const Route = createFileRoute("/")({
  head: () => pageHead("/", m.title(), m.description(), "Blog"),
  component: Home,
});

function Home() {
  const { posts, series } = useLoaderData({ from: "__root__" });
  const count = posts.filter((post) => post.chapter).length;
  return (
    <main className="wrap">
      <h1 className="sr-only">{m.title()}</h1>
      <section className="feature">
        <img src="/village.webp" alt="" fetchPriority="high" />
        <div>
          <div className="eyebrow">
            <BookOpen size={17} />
            {m.featured()}
          </div>
          <h2>
            <Link to="/naruto-what-if">{series.title}</Link>
          </h2>
          <p lang={series.language}>{series.description}</p>
          <div className="actions">
            <Link className="cta" to="/naruto-what-if">
              {m.view_series()}
              <ArrowRight size={17} />
            </Link>
            <span>
              {count} {m.chapters()}
            </span>
          </div>
        </div>
      </section>
      <section>
        <div className="section-title">
          <h2>{m.postagens()}</h2>
          <a href="/rss.xml" title="RSS" aria-label="RSS">
            <Rss size={18} />
          </a>
          <Link to="/archive">
            {m.show_archive()} <ArrowRight size={16} />
          </Link>
        </div>
        <PostList
          posts={posts.filter((post) => post.category === "postagens")}
        />
      </section>
      <section>
        <div className="section-title">
          <h2>{m.historias()}</h2>
        </div>
        <PostList
          posts={posts.filter((post) => post.category === "historias")}
        />
      </section>
    </main>
  );
}
