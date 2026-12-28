import { Link, useHydrated, useLocation } from "@tanstack/react-router";
import { ArrowUpRight, Menu, X, Languages } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { getLocale, setLocale } from "../paraglide/runtime.js";
import * as m from "../paraglide/messages.js";
import type { Post } from "../content/blog";
import ThemeToggle from "./ThemeToggle";
import Search from "./Search";

export default function Header({ posts }: { posts: Post[] }) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pt = getLocale() === "pt-BR";
  const path = useLocation({ select: (location) => location.pathname });
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
  return (
    <header
      className="header"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className="bar">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span aria-hidden="true">b.</span>brunosrz
        </Link>
        <nav id="nav" className={open ? "open" : ""}>
          <Link
            to="/"
            activeOptions={{ exact: true }}
            onClick={() => setOpen(false)}
          >
            Blog
          </Link>
          <Link to="/archive" onClick={() => setOpen(false)}>
            {m.archive()}
          </Link>
          <a href="https://www.brunosrz.com/">
            {m.portfolio()} <ArrowUpRight size={14} />
          </a>
        </nav>
        <div className="tools">
          <Search posts={posts} />
          <button
            className="icon language"
            disabled={!hydrated}
            type="button"
            title={m.language()}
            aria-label={m.language()}
            onClick={() => void setLocale(pt ? "en" : "pt-BR")}
          >
            <Languages size={18} />
            {pt ? "PT" : "EN"}
          </button>
          <ThemeToggle />
          <button
            type="button"
            className="icon menu"
            disabled={!hydrated}
            ref={toggle}
            aria-controls="nav"
            aria-expanded={open}
            aria-label={open ? m.close() : "Menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
