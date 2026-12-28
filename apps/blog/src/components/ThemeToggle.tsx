import { useHydrated } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import * as m from "../paraglide/messages.js";

export default function ThemeToggle() {
  const hydrated = useHydrated();
  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* Browsing with storage disabled. */
    }
  }
  return (
    <button
      className="icon theme"
      disabled={!hydrated}
      type="button"
      aria-label={m.theme()}
      title={m.theme()}
      onClick={toggle}
    >
      <Sun size={19} />
      <Moon size={19} />
    </button>
  );
}
