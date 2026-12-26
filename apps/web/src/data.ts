import traducoes from "./traducoes.json";
import type { Idioma } from "./store";

const dict = traducoes as Record<string, string>;
export const t = (idioma: Idioma, pt: string) =>
  idioma === "en" ? (dict[pt] ?? pt) : pt;

export const projetos = [
  {
    nome: "Vectora",
    img: "/imagens/vectora.svg",
    alt: "Logo do Vectora",
    badges: ["ai-assistant", "developer-tools"],
    texto:
      "Espaço para explorar runtimes de agentes, workbenches de desenvolvimento e IA sob controle humano.",
    href: "https://github.com/vectora-company/vectora",
    stack: "TanStack + Rust",
  },
  {
    nome: "makefig",
    img: "/imagens/makefig.svg",
    alt: "Logo do makefig",
    badges: ["figma"],
    texto:
      "Código ⇄ Figma sem redesenhar: plugin, builder que builda o app inteiro, extensão de navegador e de VS Code.",
    href: "https://github.com/brunosrz/makefig",
    stack: "TypeScript",
  },
  {
    nome: "bau-de-berries",
    img: "/imagens/bau-de-berries.webp",
    alt: "Logo do bau-de-berries",
    badges: ["social-network", "game-store"],
    texto:
      "Rede social de um grupo de desenvolvimento de jogos, a caminho de virar loja de jogos e assets; monorepo com backend em Workers.",
    href: "https://github.com/brunosrz/bau-de-berries",
    stack: "TanStack + Workers",
  },
  {
    nome: "AbilitySystem",
    img: "/imagens/ability-system.svg",
    alt: "Logo do AbilitySystem",
    badges: ["game-development", "multiplayer"],
    texto:
      "Framework open source, orientado a dados, para Godot 4.x em C++ e GDExtension: hierarquia de tags, fases de habilidades e predição multiplayer.",
    href: "https://github.com/brunosrz/AbilitySystem",
    stack: "C++ + GDExtension",
  },
  {
    nome: "hotel",
    img: "/imagens/hotel.webp",
    alt: "Logo do hotel",
    badges: ["hotel", "landing-page"],
    texto:
      "Redesign do site do Casa Grande Hotel: HTML/CSS responsivo a partir do Figma, com SEO completo.",
    href: "https://github.com/brunosrz/hotel",
    stack: "HTML + CSS",
  },
  {
    nome: "Vectora Bot",
    img: "/imagens/vectora-bot.svg",
    alt: "Logo do Vectora Bot",
    badges: ["ai-agent", "self-hosted"],
    texto:
      "Agente de IA self-hosted para GitHub, WhatsApp, Slack, Discord e Telegram, rodando o próprio modelo.",
    href: "https://github.com/vectora-company/vectora-bot",
    stack: "TypeScript + Bun",
  },
];

export const frentes = [
  {
    id: "vectora",
    marco: "desde mai/2026 · ativa",
    marcoEn: "since May 2026 · active",
    titulo: "Vectora — produto principal",
    tituloEn: "Vectora — main product",
    inicio: 45,
    texto:
      "O Vectora é o produto principal: runtime de agentes e workbench de desenvolvimento em que cada passo vira evento observável e escrita só roda com aprovação humana. Começou no vectora-old (mai/2026), hoje é uma org com engine e Vectora Bot — e segue em desenvolvimento ativo.",
    textoEn:
      "Vectora is the main product: an agent runtime and development workbench where every step becomes an observable event and writes only run with human approval. It started as vectora-old (May 2026) and is now an org with an engine and Vectora Bot — still in active development.",
    badges: ["ai-assistant", "developer-tools"],
    href: "https://github.com/vectora-company/vectora",
  },
  {
    id: "sistemas",
    marco: "desde 2025 · ativa",
    marcoEn: "since 2025 · active",
    titulo: "Sistemas offline-first",
    tituloEn: "Offline-first systems",
    inicio: 0,
    texto:
      "Delivery e o ERP/ponto de venda offline-first são a frente mais antiga em código público: sistema que continua útil quando a rede cai e a energia oscila. A regra que nasceu aqui — útil, observável e sob controle humano — hoje vale pra todas as outras frentes.",
    textoEn:
      "Delivery and the offline-first ERP/point of sale are the oldest front in public code: systems that stay useful when the network drops and the power flickers. The rule born here — useful, observable and under human control — now applies to every other front.",
    badges: ["offline-first", "local-first"],
    href: "https://github.com/brunosrz/pdv-erp",
  },
  {
    id: "jogos",
    marco: "desde 2025 · ativa",
    marcoEn: "since 2025 · active",
    titulo: "Jogos e motor no Godot",
    tituloEn: "Games and engine in Godot",
    inicio: 0,
    texto:
      "Jogos no Godot desde os primeiros repos, e o motor por baixo deles: o AbilitySystem (mai/2026) é um framework em C++ e GDExtension com tags, fases de habilidade e predição multiplayer. O bau-de-berries, rede social do grupo de jogos, nasceu dessa mesma frente.",
    textoEn:
      "Godot games since the earliest repos, and the engine under them: AbilitySystem (May 2026) is a C++ and GDExtension framework with tags, ability phases and multiplayer prediction. bau-de-berries, the game group's social network, came from this same front.",
    badges: ["game-development", "multiplayer"],
    href: "https://github.com/brunosrz/AbilitySystem",
  },
  {
    id: "web",
    marco: "desde out/2026 · ativa",
    marcoEn: "since Oct 2026 · active",
    titulo: "Web e produtos públicos",
    tituloEn: "Web and public products",
    inicio: 68,
    texto:
      "O brunosrz.com, o bau-de-berries e o redesign do hotel: produtos web públicos com SEO completo, responsividade por proporção e a mesma stack TanStack do Vectora. É a frente que mostra o trabalho — inclusive esta página, que é o laboratório dela.",
    textoEn:
      "brunosrz.com, bau-de-berries and the hotel redesign: public web products with complete SEO, proportion-based responsiveness and the same TanStack stack as Vectora. This is the front that shows the work — including this page, which is its lab.",
    badges: ["social-network", "landing-page"],
    href: "https://github.com/brunosrz/bau-de-berries",
  },
  {
    id: "makefig",
    marco: "desde dez/2026 · ativa",
    marcoEn: "since Dec 2026 · active",
    titulo: "makefig — uma frente entre várias",
    tituloEn: "makefig — one front among several",
    inicio: 92,
    texto:
      "A frente mais nova: código ⇄ Figma sem redesenhar — builder que builda o app inteiro, plugin, extensões de navegador e VS Code, com prova em texto antes de abrir o arquivo. Importante, mas uma entre várias: nem de longe é o produto principal.",
    textoEn:
      "The newest front: code ⇄ Figma without redesigning — a builder that builds the whole app, a plugin, browser and VS Code extensions, with a text proof before opening the file. Important, but one among several: far from the main product.",
    badges: ["figma"],
    href: "https://github.com/brunosrz/makefig",
  },
];

export const linguagens = [
  { nome: "TypeScript", repos: 8 },
  { nome: "Python", repos: 6 },
  { nome: "HTML", repos: 3 },
  { nome: "C++", repos: 2 },
  { nome: "GDScript", repos: 2 },
  { nome: "Rust", repos: 1 },
];

export const markdownPadrao = `# makefig

**Código ⇄ Figma**, sem redesenhar.

- Plugin pro Figma
- Builder que builda o app inteiro
- Extensão de navegador
- Extensão de VS Code

> Promessa não é entrega: a gente mede.`;
