import { useHydrated } from "@tanstack/react-router";
import { Search as Magnifier, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Post } from "../content/blog";
import * as m from "../paraglide/messages.js";
import { PostLink } from "./PostList";

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export default function Search({ posts }: { posts: Post[] }) {
  const hydrated = useHydrated();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  function show() {
    setQuery("");
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const terms = normalize(query.trim()).split(/\s+/);
  const results = posts.filter((post) => {
    const text = normalize(post.title + " " + post.description);
    return terms.every((term) => text.includes(term));
  });
  return (
    <>
      <button
        type="button"
        className="search"
        disabled={!hydrated}
        onClick={show}
        aria-label={m.search_label()}
      >
        <Magnifier size={17} />
        <span>{m.search()}</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label={m.search_label()}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="search-input">
          <Magnifier size={20} />
          <input
            aria-label={m.search_label()}
            placeholder={m.search_label()}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="button"
            aria-label={m.close()}
            onClick={() => dialog.current?.close()}
            className="icon"
          >
            <X size={18} />
          </button>
        </div>
        <div className="results">
          {results.map((post) => (
            <PostLink
              key={`${post.chapter}:${post.slug}`}
              post={post}
              onClick={() => dialog.current?.close()}
            >
              {post.title}
            </PostLink>
          ))}
          {!results.length && <p role="status">{m.none()}</p>}
        </div>
      </dialog>
    </>
  );
}
