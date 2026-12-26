import * as Tabs from "@radix-ui/react-tabs";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { markdownPadrao, t } from "../data";
import { useLab, type Aba } from "../store";
import { Editor } from "./editor";
import { Jogo } from "./cobrinha";
import { Terminal } from "./terminal";
import { Grafo } from "./grafo";
import { Pdf } from "./pdf";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "editor", rotulo: "Editor" },
  { id: "terminal", rotulo: "Terminal" },
  { id: "grafo", rotulo: "Grafo" },
  { id: "markdown", rotulo: "Markdown" },
  { id: "pdf", rotulo: "PDF" },
  { id: "jogo", rotulo: "Jogo" },
];

function Markdown() {
  const { idioma, markdown, set } = useLab();
  const fonte = markdown || markdownPadrao;
  return (
    <div className="tab-painel pg-janela" data-painel="markdown">
      <div className="pg-topo">
        <span className="pg-titulo">~/brunosrz/playground/markdown</span>
        <span className="pg-meta">{t(idioma, "ao vivo")}</span>
        <button
          className="pg-acao secundaria"
          onClick={() => set({ markdown: "" })}
        >
          {t(idioma, "Resetar")}
        </button>
      </div>
      <div className="markdown-grade">
        <div className="pg-subpainel">
          <p className="pg-rotulo">{t(idioma, "Fonte")}</p>
          <textarea
            id="markdown-fonte"
            rows={12}
            aria-label={t(idioma, "Markdown editável")}
            value={fonte}
            onChange={(e) => set({ markdown: e.target.value })}
            style={{ width: "100%" }}
          />
        </div>
        <div className="pg-subpainel">
          <p className="pg-rotulo">{t(idioma, "Prévia")}</p>
          <div className="markdown-saida">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{fonte}</ReactMarkdown>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Playground() {
  const { idioma, aba, set } = useLab();
  return (
    <Tabs.Root value={aba} onValueChange={(v) => set({ aba: v as Aba })}>
      <Tabs.List className="tabs" aria-label="Playground">
        {ABAS.map((a) => (
          <Tabs.Trigger key={a.id} value={a.id} data-aba={a.id}>
            {t(idioma, a.rotulo)}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      <Tabs.Content value="editor">
        <Editor />
      </Tabs.Content>
      <Tabs.Content value="terminal">
        <Terminal />
      </Tabs.Content>
      <Tabs.Content value="grafo">
        <Grafo />
      </Tabs.Content>
      <Tabs.Content value="markdown">
        <Markdown />
      </Tabs.Content>
      <Tabs.Content value="pdf">
        <Pdf />
      </Tabs.Content>
      <Tabs.Content value="jogo">
        <Jogo />
      </Tabs.Content>
    </Tabs.Root>
  );
}
