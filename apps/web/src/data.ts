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
    href: "https://github.com/vectora-workspace-ai/vectora",
    stack: "TanStack + Rust",
  },
  {
    nome: "briefingjs",
    img: "/imagens/briefingjs.svg",
    alt: "Logo do briefingjs",
    badges: ["figma"],
    texto:
      "Código ⇄ Figma sem redesenhar: plugin, builder que builda o app inteiro, extensão de navegador e de VS Code.",
    href: "https://github.com/brunosrz/briefingjs",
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
      "Projeto de 2022 para o Casa Grande Hotel: design no Figma, primeira versão em WordPress e agora refeito em HTML/CSS responsivo, com SEO completo.",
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
    href: "https://github.com/vectora-workspace-ai/vectora-bot",
    stack: "TypeScript + Bun",
  },
];

// Escala das barras: 0% = 2020, 100% = dez/2026 (hoje). Os valores de
// `inicio` são proporcionais à data de início de cada frente nessa escala.
export const frentes = [
  {
    id: "fundamentos",
    startYear: 2020,
    marco: "2020–2022 · fundação",
    marcoEn: "2020–2022 · foundation",
    titulo: "Java, GameMaker, WordPress e Godot",
    tituloEn: "Java, GameMaker, WordPress and Godot",
    inicio: 0,
    texto:
      "A jornada começou em 2020 com Java. Em 2021 saiu o primeiro jogo publicado, um topdown shooter feito no GameMaker, e 2021–2022 foram de foco em WordPress: projetos, estudo e trabalho. É de 2022 o projeto do hotel: design no Figma, passado para WordPress e enviado ao hotel numa tentativa de fechar o cliente, que não chegou a ver — o mesmo projeto refeito em HTML anos depois. Em 2022 também comecei na Godot Engine, aprendendo com cursos — a base do foco atual na interseção entre engenharia de engines e agentes de IA.",
    textoEn:
      "The journey started in 2020 with Java. In 2021 came the first published game, a topdown shooter made in GameMaker, and 2021–2022 were focused on WordPress: projects, study and work. The hotel project dates from 2022: designed in Figma, built in WordPress and sent to the hotel in an attempt to land the client, who never saw it — the same project rebuilt in HTML years later. In 2022 I also started with the Godot Engine, learning through courses — the foundation of the current focus on the intersection of engine engineering and AI agents.",
    badges: ["java", "gamemaker", "wordpress", "godot"],
    href: "https://cafe-gd.itch.io/topdown-shooter",
  },
  {
    id: "lowcode-ao-codigo",
    startYear: 2022,
    marco: "2022–2024 · transição",
    marcoEn: "2022–2024 · transition",
    titulo: "Do low-code ao código: FlutterFlow, WeWeb, Figma, Next.js e Hono",
    tituloEn:
      "From low-code to code: FlutterFlow, WeWeb, Figma, Next.js and Hono",
    inicio: 29,
    texto:
      "Em 2022 passei para o FlutterFlow e em 2023 para WeWeb e Figma, construindo produtos com ferramentas low-code e design. Em 2024 dei o passo seguinte: comecei a fazer sites programando mesmo, com Next.js, Hono e o ecossistema TypeScript — a ponte entre prototipar rápido e construir software de verdade. É do fim de 2024 o design do Restaurante/Delivery no Figma, com app do usuário e app do restaurante: projeto desenhado que até hoje está só no Figma, aguardando implementação para virar realidade.",
    textoEn:
      "In 2022 I moved to FlutterFlow and in 2023 to WeWeb and Figma, building products with low-code and design tools. In 2024 I took the next step: building websites by actually coding, with Next.js, Hono and the TypeScript ecosystem — the bridge between prototyping fast and building real software. The Restaurante/Delivery design in Figma, with a user app and a restaurant app, dates from late 2024: a designed project that is still only in Figma today, waiting to be implemented to become real.",
    badges: ["flutterflow", "weweb", "figma", "nextjs", "hono"],
    href: "https://github.com/brunosrz",
  },
  {
    id: "sistemas",
    startYear: 2025,
    marco: "desde 2025 · ativa",
    marcoEn: "since 2025 · active",
    titulo: "Sistemas offline-first",
    tituloEn: "Offline-first systems",
    inicio: 72,
    texto:
      "O ERP/ponto de venda offline-first e o delivery desenhado no Figma no fim de 2024, ainda aguardando implementação: sistemas pensados para continuar úteis quando a rede cai e a energia oscila. A regra que nasceu aqui — útil, observável e sob controle humano — hoje vale pra todas as outras frentes.",
    textoEn:
      "The offline-first ERP/point of sale and the delivery designed in Figma in late 2024, still waiting to be implemented: systems designed to stay useful when the network drops and the power flickers. The rule born here — useful, observable and under human control — now applies to every other front.",
    badges: ["offline-first", "local-first"],
    href: "https://github.com/brunosrz/pdv-erp",
  },
  {
    id: "jogos",
    startYear: 2025,
    marco: "desde 2025 · ativa",
    marcoEn: "since 2025 · active",
    titulo: "Jogos e motor no Godot",
    tituloEn: "Games and engine in Godot",
    inicio: 72,
    texto:
      "Jogos no Godot e o motor por baixo deles. O AbilitySystem nasceu como módulo da Zyris Engine — fork opinado da Godot, frente ativa com a atualização pausada no momento — e segue como framework em C++ e GDExtension com tags hierárquicas, fases de habilidade e predição multiplayer. O bau-de-berries, rede social do grupo de jogos, nasceu dessa mesma frente.",
    textoEn:
      "Godot games and the engine under them. AbilitySystem started as a module of Zyris Engine — an opinionated Godot fork, an active front whose update is currently paused — and continues as a C++ and GDExtension framework with hierarchical tags, ability phases and multiplayer prediction. bau-de-berries, the game group's social network, came from this same front.",
    badges: ["game-development", "multiplayer"],
    href: "https://github.com/brunosrz/AbilitySystem",
  },
  {
    id: "vectora",
    startYear: 2026,
    marco: "desde mai/2026 · ativa",
    marcoEn: "since May 2026 · active",
    titulo: "Vectora — produto principal",
    tituloEn: "Vectora — main product",
    inicio: 91,
    texto:
      "O Vectora é o produto principal: runtime de agentes e workbench de desenvolvimento em que cada passo vira evento observável e escrita só roda com aprovação humana. Começou no vectora-old (mai/2026) e hoje é uma org com app desktop, engine compartilhada em Rust e o Vectora Bot self-hosted — em desenvolvimento ativo.",
    textoEn:
      "Vectora is the main product: an agent runtime and development workbench where every step becomes an observable event and writes only run with human approval. It started as vectora-old (May 2026) and is now an org with a desktop app, a shared Rust engine and the self-hosted Vectora Bot — in active development.",
    badges: ["ai-assistant", "developer-tools"],
    href: "https://github.com/vectora-workspace-ai/vectora",
  },
  {
    id: "web",
    startYear: 2026,
    marco: "desde out/2026 · ativa",
    marcoEn: "since Oct 2026 · active",
    titulo: "Web e produtos públicos",
    tituloEn: "Web and public products",
    inicio: 97,
    texto:
      "O brunosrz.com e o bau-de-berries, produtos web públicos com SEO completo e responsividade por proporção — e o hotel refeito em HTML, que não é projeto novo: é o mesmo projeto de 2022, nascido no Figma e no WordPress, retomado agora. É a frente que mostra o trabalho — inclusive esta página, que é o laboratório dela.",
    textoEn:
      "brunosrz.com and bau-de-berries, public web products with complete SEO and proportion-based responsiveness — and the hotel rebuilt in HTML, which is not a new project: it is the same 2022 project, born in Figma and WordPress, picked back up now. This is the front that shows the work — including this page, which is its lab.",
    badges: ["social-network", "landing-page"],
    href: "https://github.com/brunosrz/bau-de-berries",
  },
  {
    id: "briefingjs",
    startYear: 2026,
    marco: "desde dez/2026 · ativa",
    marcoEn: "since Dec 2026 · active",
    titulo: "briefingjs",
    tituloEn: "briefingjs",
    inicio: 99,
    texto:
      "A frente mais nova: código ⇄ Figma sem redesenhar — builder que builda o app inteiro, plugin, extensões de navegador e VS Code, com prova em texto antes de abrir o arquivo.",
    textoEn:
      "The newest front: code ⇄ Figma without redesigning — a builder that builds the whole app, a plugin, browser and VS Code extensions, with a text proof before opening the file.",
    badges: ["figma"],
    href: "https://github.com/brunosrz/briefingjs",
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

export const markdownPadrao = `# briefingjs

**Código ⇄ Figma**, sem redesenhar.

- Plugin pro Figma
- Builder que builda o app inteiro
- Extensão de navegador
- Extensão de VS Code

> Promessa não é entrega: a gente mede.`;

export type TrajectoryFront = (typeof frentes)[number];

export function groupFrontsByYear(
  fronts: readonly TrajectoryFront[],
): { year: number; fronts: TrajectoryFront[] }[] {
  const groups = new Map<number, TrajectoryFront[]>();
  for (const front of fronts) {
    const group = groups.get(front.startYear) ?? [];
    group.push(front);
    groups.set(front.startYear, group);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, grouped]) => ({ year, fronts: grouped }));
}
