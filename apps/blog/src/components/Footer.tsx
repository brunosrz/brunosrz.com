import { ArrowUp, Rss } from "lucide-react";
import * as m from "../paraglide/messages.js";
export default function Footer() {
  return (
    <footer>
      <div className="bar">
        <span>© {new Date().getFullYear()} Bruno Soares</span>
        <a href="/rss.xml">
          <Rss size={15} /> RSS
        </a>
        <a href="#content">
          {m.top()}
          <ArrowUp size={15} />
        </a>
      </div>
    </footer>
  );
}
