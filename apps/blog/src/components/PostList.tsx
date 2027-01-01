import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3 } from "lucide-react";
import type { Post } from "../content/blog";
import { getLocale } from "../paraglide/runtime.js";
import * as m from "../paraglide/messages.js";

export function PostLink({
  post,
  children,
  onClick,
}: {
  post: Post;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      to={post.chapter ? "/naruto-what-if/$slug" : "/posts/$slug"}
      params={{ slug: post.slug }}
      onClick={onClick}
    >
      {children}
    </Link>
  );
}

export function PostDate({ date }: { date: string }) {
  return (
    <time dateTime={date}>
      {new Intl.DateTimeFormat(getLocale(), {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(date))}
    </time>
  );
}

export function ReadingTime({ post }: { post: Post }) {
  return (
    <span className="duration">
      <Clock3 size={14} />
      {post.minutes} {m.minutes()}
    </span>
  );
}

export function PostList({ posts }: { posts: Post[] }) {
  return (
    <ol className="posts">
      {posts.map((post) => (
        <li key={`${post.chapter}:${post.slug}`}>
          <PostLink post={post}>
            {post.cover && (
              <img
                className="post-cover"
                src={post.cover}
                alt=""
                loading="lazy"
              />
            )}
            <div className="excerpt" lang={post.language}>
              <h3>{post.heading}</h3>
              <p>{post.description}</p>
              <div className="meta">
                <PostDate date={post.date} />
                <ReadingTime post={post} />
              </div>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
          </PostLink>
        </li>
      ))}
    </ol>
  );
}
