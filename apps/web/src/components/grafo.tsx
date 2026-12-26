import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { t } from "../data";
import { useLab, type Idioma, type VistaGrafo } from "../store";

// ---------- playground: grafo real estilo Obsidian ----------
// Porte fiel do lab/html: os dados vêm de grafo.json, gerado fora
// do site a partir dos clones reais (tools/gerar-grafo.py). Os 934
// nós vivem na mesma tela num grafo de força (física própria em
// grade espacial, sem biblioteca): hierarquia inteira montada em
// clusters por repo, nós menores nos níveis profundos e rótulos
// que aparecem conforme o zoom, como o Obsidian. Clicar num nó
// não troca de tela: a câmera anima o zoom até ele e os vizinhos.
// Seleção, foco da câmera e vista persistem no estado, como o
// resto da página. Sem grafo de reserva: enquanto o grafo.json
// não chega, estado de carregamento neutro; se ele falhar, erro
// honesto e nenhum nó inventado na tela.

interface LinguagemNo {
  nome: string;
  arquivos: number;
}

interface NoBruto {
  id: string;
  nome: string;
  tipo: string;
  pai: string | null;
  filhos: string[];
  caminho: string;
  link: string;
  arquivos: number;
  linguagens: LinguagemNo[];
  descricao?: { pt: string; en: string };
  pacote?: string;
  ausente?: boolean;
}

interface ArestaBruta {
  de: string;
  para: string;
  tipo: string;
}

interface DadosGrafo {
  geradoEm: string;
  raiz: string;
  nos: NoBruto[];
  arestas: ArestaBruta[];
}

interface NoLayout extends NoBruto {
  profundidade: number;
  repo: string;
  descendentes: number;
  grau: number;
  indice: number;
  raio: number;
  carga: number;
  raizCarga: number;
  x: number;
  y: number;
  ancoraX: number;
  ancoraY: number;
  vx: number;
  vy: number;
  fixoX: number | null;
  fixoY: number | null;
}

interface Ligacao {
  de: NoLayout;
  para: NoLayout;
  tipo: string;
  distancia: number;
  forca: number;
}

interface LayoutGrafo {
  nos: NoLayout[];
  porId: Map<string, NoLayout>;
  ligacoes: Ligacao[];
  vizinhos: Map<string, Set<string>>;
  raiz: NoLayout;
  fisica: {
    x: Float32Array;
    y: Float32Array;
    vx: Float32Array;
    vy: Float32Array;
    raio: Float32Array;
    raizCarga: Float32Array;
    ancoraX: Float32Array;
    ancoraY: Float32Array;
    ancoraForca: Float32Array;
    fixo: Uint8Array;
  };
  fisicaLigacoes: {
    de: Int32Array;
    para: Int32Array;
    distancia: Float32Array;
    forca: Float32Array;
    pesoDe: Float32Array;
    pesoPara: Float32Array;
  };
}

const CORES_REPO = [
  "#3399ff",
  "#a78bfa",
  "#fbbf24",
  "#34d399",
  "#f472b6",
  "#22d3ee",
  "#fb923c",
  "#94a3b8",
];

const IDS_ANTIGOS: Record<string, string> = {
  bot: "vectora-bot",
  make: "vectora",
  bau: "bau-de-berries",
  // brunosrz.com saiu do grafo; quem estava nele cai no ZyrisEngine.
  "brunosrz-com": "zyris",
};

// Parte pura (sem DOM), igual à do html: posição inicial em
// setores por hierarquia, passo de física e enquadramento.
function hashGrafo(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 2000) / 1000 - 1; // -1..1 determinístico
}

function criarLayoutGrafo(dados: DadosGrafo): LayoutGrafo {
  const porId = new Map<string, NoLayout>();
  const nos = dados.nos.map((bruto, indice): NoLayout => {
    const no: NoLayout = {
      ...bruto,
      profundidade: 0,
      repo: bruto.id,
      descendentes: 1,
      grau: 0,
      indice,
      raio: 6,
      carga: -60,
      raizCarga: 0,
      x: 450,
      y: 280,
      ancoraX: 450,
      ancoraY: 280,
      vx: 0,
      vy: 0,
      fixoX: null,
      fixoY: null,
    };
    porId.set(no.id, no);
    return no;
  });
  for (const no of nos) {
    const pai = no.pai ? porId.get(no.pai) : undefined;
    no.profundidade = pai ? pai.profundidade + 1 : 0;
    no.repo = no.profundidade === 1 ? no.id : pai ? pai.repo : no.id;
    const base = [26, 17, 11, 8.5, 7, 5.5][Math.min(no.profundidade, 5)] ?? 5.5;
    no.raio = base + Math.min(4, Math.log10(no.arquivos + 1) * 1.3);
    no.carga = -(3 + no.raio * no.raio * 0.032);
    no.raizCarga = Math.sqrt(Math.abs(no.carga));
  }
  const contarDescendentes = (no: NoLayout): number => {
    no.descendentes =
      1 +
      no.filhos.reduce((soma, id) => {
        const filho = porId.get(id);
        return soma + (filho ? contarDescendentes(filho) : 0);
      }, 0);
    return no.descendentes;
  };
  const raiz = porId.get(dados.raiz) ?? nos[0];
  if (!raiz) throw new Error("grafo vazio");
  contarDescendentes(raiz);

  // Posição inicial: cada repo ganha um setor proporcional ao
  // tamanho dele (o sistema solar), e os descendentes nascem
  // no setor do pai, pra fora. A física só afrouxa e arruma —
  // ninguém nasce sorteado por cima do outro.
  const distanciaBase = [305, 108, 70, 52, 40, 34];
  const posicionar = (
    no: NoLayout,
    x: number,
    y: number,
    angulo: number,
    setor: number,
  ): void => {
    no.x = x;
    no.y = y;
    no.ancoraX = x;
    no.ancoraY = y;
    const filhos = no.filhos
      .map((id) => porId.get(id))
      .filter((f): f is NoLayout => Boolean(f));
    if (!filhos.length) return;
    const pesos = filhos.map((filho) => Math.sqrt(filho.descendentes));
    const total = pesos.reduce((soma, peso) => soma + peso, 0) || 1;
    const distancia =
      (distanciaBase[Math.min(no.profundidade, 5)] ?? 34) *
      Math.min(1.65, Math.max(1, Math.sqrt(filhos.length / 7)));
    let inicio = angulo - setor / 2;
    filhos.forEach((filho, i) => {
      const fatia = (setor * (pesos[i] ?? 0)) / total;
      const direcao =
        inicio + fatia / 2 + hashGrafo(filho.id) * Math.min(0.09, fatia * 0.2);
      const rx = distancia * (no.profundidade === 0 ? 1.22 : 1);
      const ry = distancia * (no.profundidade === 0 ? 0.84 : 1);
      posicionar(
        filho,
        x + Math.cos(direcao) * rx,
        y + Math.sin(direcao) * ry,
        direcao,
        Math.max(fatia, no.profundidade === 0 ? fatia : 0.42),
      );
      inicio += fatia;
    });
  };
  posicionar(raiz, 450, 280, -Math.PI / 2, Math.PI * 2);
  raiz.fixoX = 450;
  raiz.fixoY = 280;

  const ligacoes: Ligacao[] = [];
  const vizinhos = new Map<string, Set<string>>(
    nos.map((no) => [no.id, new Set<string>()]),
  );
  const ligar = (
    de: NoLayout | undefined,
    para: NoLayout | undefined,
    tipo: string,
    distancia: number,
    forca: number,
  ): void => {
    if (!de || !para || de === para) return;
    ligacoes.push({ de, para, tipo, distancia, forca });
    de.grau++;
    para.grau++;
    vizinhos.get(de.id)?.add(para.id);
    vizinhos.get(para.id)?.add(de.id);
  };
  for (const no of nos) {
    if (!no.pai) continue;
    const pai = porId.get(no.pai);
    const irmaos = pai?.filhos.length ?? 1;
    const distancia =
      (distanciaBase[Math.min(pai?.profundidade ?? 0, 5)] ?? 34) *
      Math.min(1.65, Math.max(1, Math.sqrt(irmaos / 7)));
    const forca =
      pai?.profundidade === 0 ? 0.06 : pai?.profundidade === 1 ? 0.16 : 0.22;
    ligar(pai, no, "hierarquia", distancia, forca);
  }
  for (const aresta of dados.arestas ?? []) {
    ligar(
      porId.get(aresta.de),
      porId.get(aresta.para),
      aresta.tipo,
      215,
      0.018,
    );
  }
  // Estado da física em arrays tipados: objeto por nó no loop
  // de pares custava ~9ms/passo; tipado cai pra ~1ms.
  const fisica: LayoutGrafo["fisica"] = {
    x: Float32Array.from(nos, (no) => no.x),
    y: Float32Array.from(nos, (no) => no.y),
    vx: new Float32Array(nos.length),
    vy: new Float32Array(nos.length),
    raio: Float32Array.from(nos, (no) => no.raio),
    raizCarga: Float32Array.from(nos, (no) => no.raizCarga),
    ancoraX: Float32Array.from(nos, (no) => no.ancoraX),
    ancoraY: Float32Array.from(nos, (no) => no.ancoraY),
    ancoraForca: Float32Array.from(nos, (no) =>
      no.profundidade === 1 ? 0.03 : no.profundidade === 2 ? 0.01 : 0.004,
    ),
    fixo: new Uint8Array(nos.length),
  };
  const fisicaLigacoes: LayoutGrafo["fisicaLigacoes"] = {
    de: Int32Array.from(ligacoes, (l) => l.de.indice),
    para: Int32Array.from(ligacoes, (l) => l.para.indice),
    distancia: Float32Array.from(ligacoes, (l) => l.distancia),
    forca: Float32Array.from(ligacoes, (l) => l.forca),
    pesoDe: Float32Array.from(
      ligacoes,
      (l) => l.para.grau / (l.de.grau + l.para.grau || 1),
    ),
    pesoPara: Float32Array.from(
      ligacoes,
      (l) => l.de.grau / (l.de.grau + l.para.grau || 1),
    ),
  };
  return { nos, porId, ligacoes, vizinhos, raiz, fisica, fisicaLigacoes };
}

// Um passo de física: repulsão local por grade espacial (só
// vizinho perto empurra; longe quem manda é mola + âncora do
// cluster), molas das ligações e âncora fraca na posição
// inicial pra repo não fugir do setor dele. Tudo em arrays
// tipados — é a física leve que segura 934 nós sem biblioteca.
function passoFisicaGrafo(layout: LayoutGrafo, alfa: number): void {
  const f = layout.fisica;
  const total = layout.nos.length;
  for (let i = 0; i < total; i++) {
    const no = layout.nos[i];
    if (!no) continue;
    f.fixo[i] = no.fixoX !== null ? 1 : 0;
    if (f.fixo[i]) {
      f.x[i] = no.fixoX ?? f.x[i] ?? 0;
      f.y[i] = no.fixoY ?? f.y[i] ?? 0;
      f.vx[i] = 0;
      f.vy[i] = 0;
    }
  }

  const celulaGrade = 64;
  const grade = new Map<number, number[]>();
  for (let i = 0; i < total; i++) {
    const chave =
      (Math.floor((f.x[i] ?? 0) / celulaGrade) + 512) * 4096 +
      (Math.floor((f.y[i] ?? 0) / celulaGrade) + 512);
    let lista = grade.get(chave);
    if (!lista) {
      lista = [];
      grade.set(chave, lista);
    }
    lista.push(i);
  }
  for (let i = 0; i < total; i++) {
    const gx = Math.floor((f.x[i] ?? 0) / celulaGrade);
    const gy = Math.floor((f.y[i] ?? 0) / celulaGrade);
    for (let ix = gx - 1; ix <= gx + 1; ix++) {
      for (let iy = gy - 1; iy <= gy + 1; iy++) {
        const lista = grade.get((ix + 512) * 4096 + (iy + 512));
        if (!lista) continue;
        for (let t = 0; t < lista.length; t++) {
          const j = lista[t];
          if (j === undefined || j <= i) continue;
          const dx = (f.x[j] ?? 0) - (f.x[i] ?? 0);
          const dy = (f.y[j] ?? 0) - (f.y[i] ?? 0);
          const dist2 = dx * dx + dy * dy;
          if (dist2 > 100 * 100) continue;
          const forca =
            ((f.raizCarga[i] ?? 0) * (f.raizCarga[j] ?? 0) * alfa) /
            Math.max(dist2, 90);
          f.vx[i] = (f.vx[i] ?? 0) - dx * forca;
          f.vy[i] = (f.vy[i] ?? 0) - dy * forca;
          f.vx[j] = (f.vx[j] ?? 0) + dx * forca;
          f.vy[j] = (f.vy[j] ?? 0) + dy * forca;
          // Colisão no mesmo par: bolha não fica por cima da outra.
          const minimo = (f.raio[i] ?? 0) + (f.raio[j] ?? 0) + 5;
          if (dist2 < minimo * minimo) {
            const dist = Math.sqrt(dist2);
            if (dist < 0.01) {
              const angulo = hashGrafo(`${i}:${j}`) * Math.PI;
              const ux = Math.cos(angulo) * minimo * 0.5;
              const uy = Math.sin(angulo) * minimo * 0.5;
              if (!f.fixo[i]) {
                f.x[i] = (f.x[i] ?? 0) - ux;
                f.y[i] = (f.y[i] ?? 0) - uy;
              }
              if (!f.fixo[j]) {
                f.x[j] = (f.x[j] ?? 0) + ux;
                f.y[j] = (f.y[j] ?? 0) + uy;
              }
            } else {
              const empurrao = ((minimo - dist) / dist) * 0.5;
              if (!f.fixo[i]) {
                f.x[i] = (f.x[i] ?? 0) - dx * empurrao;
                f.y[i] = (f.y[i] ?? 0) - dy * empurrao;
              }
              if (!f.fixo[j]) {
                f.x[j] = (f.x[j] ?? 0) + dx * empurrao;
                f.y[j] = (f.y[j] ?? 0) + dy * empurrao;
              }
            }
          }
        }
      }
    }
  }

  const lig = layout.fisicaLigacoes;
  for (let l = 0; l < lig.de.length; l++) {
    const de = lig.de[l];
    const para = lig.para[l];
    if (de === undefined || para === undefined) continue;
    const dx = (f.x[para] ?? 0) - (f.x[de] ?? 0);
    const dy = (f.y[para] ?? 0) - (f.y[de] ?? 0);
    const dist = Math.max(1, Math.hypot(dx, dy));
    const diferenca =
      ((dist - (lig.distancia[l] ?? 0)) / dist) * (lig.forca[l] ?? 0) * alfa;
    f.vx[de] = (f.vx[de] ?? 0) + dx * diferenca * (lig.pesoDe[l] ?? 0);
    f.vy[de] = (f.vy[de] ?? 0) + dy * diferenca * (lig.pesoDe[l] ?? 0);
    f.vx[para] = (f.vx[para] ?? 0) - dx * diferenca * (lig.pesoPara[l] ?? 0);
    f.vy[para] = (f.vy[para] ?? 0) - dy * diferenca * (lig.pesoPara[l] ?? 0);
  }

  for (let i = 0; i < total; i++) {
    if (f.fixo[i]) continue;
    f.vx[i] =
      ((f.vx[i] ?? 0) +
        ((f.ancoraX[i] ?? 0) - (f.x[i] ?? 0)) *
          (f.ancoraForca[i] ?? 0) *
          alfa) *
      0.62;
    f.vy[i] =
      ((f.vy[i] ?? 0) +
        ((f.ancoraY[i] ?? 0) - (f.y[i] ?? 0)) *
          (f.ancoraForca[i] ?? 0) *
          alfa) *
      0.62;
    const velocidade = Math.hypot(f.vx[i] ?? 0, f.vy[i] ?? 0);
    if (velocidade > 22) {
      f.vx[i] = ((f.vx[i] ?? 0) / velocidade) * 22;
      f.vy[i] = ((f.vy[i] ?? 0) / velocidade) * 22;
    }
    f.x[i] = (f.x[i] ?? 0) + (f.vx[i] ?? 0);
    f.y[i] = (f.y[i] ?? 0) + (f.vy[i] ?? 0);
  }

  for (let i = 0; i < total; i++) {
    const no = layout.nos[i];
    if (!no) continue;
    no.x = f.x[i] ?? no.x;
    no.y = f.y[i] ?? no.y;
    no.vx = f.vx[i] ?? 0;
    no.vy = f.vy[i] ?? 0;
  }
}

function enquadrarNosGrafo(
  nos: NoLayout[],
  margem = 76,
  kMaximo = 5.5,
): VistaGrafo {
  if (!nos.length) return { k: 1, x: 0, y: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const no of nos) {
    minX = Math.min(minX, no.x - no.raio);
    minY = Math.min(minY, no.y - no.raio);
    maxX = Math.max(maxX, no.x + no.raio);
    maxY = Math.max(maxY, no.y + no.raio);
  }
  const largura = Math.max(60, maxX - minX);
  const altura = Math.max(60, maxY - minY);
  const k = Math.min(
    kMaximo,
    Math.max(
      0.16,
      Math.min(900 / (largura + margem * 2), 560 / (altura + margem * 2)),
    ),
  );
  return {
    k,
    x: 450 - k * ((minX + maxX) / 2),
    y: 280 - k * ((minY + maxY) / 2),
  };
}

function rotuloTipoGrafo(tipo: string, idioma: Idioma): string {
  const rotulos: Record<string, [string, string]> = {
    hub: ["ecossistema", "ecosystem"],
    repo: ["repositório", "repository"],
    area: ["área", "area"],
    app: ["app", "app"],
    pacote: ["pacote", "package"],
    crate: ["crate", "crate"],
    lab: ["lab", "lab"],
    binding: ["binding", "binding"],
    modulo: ["módulo", "module"],
    pagina: ["página", "page"],
  };
  const par = rotulos[tipo] ?? [tipo, tipo];
  return idioma === "en" ? par[1] : par[0];
}

function descricaoNoGrafo(no: NoLayout, idioma: Idioma): string {
  if (no.descricao) return idioma === "en" ? no.descricao.en : no.descricao.pt;
  const linguagens = no.linguagens.map((l) => l.nome).join(", ");
  if (idioma === "en") {
    return `${rotuloTipoGrafo(no.tipo, idioma)} at ${no.caminho || no.nome}, with ${no.arquivos} code files${linguagens ? ` (${linguagens})` : ""}${no.filhos.length ? ` and ${no.filhos.length} items inside` : ""}.`;
  }
  return `${rotuloTipoGrafo(no.tipo, idioma)} em ${no.caminho || no.nome}, com ${no.arquivos} arquivos de código${linguagens ? ` (${linguagens})` : ""}${no.filhos.length ? ` e ${no.filhos.length} itens dentro` : ""}.`;
}

// Layout e histórico sobrevivem à troca de aba (o Radix desmonta
// o painel), como no html, onde o grafo nasce uma vez só.
let layoutCache: { dados: DadosGrafo; layout: LayoutGrafo } | null = null;
interface EntradaHistorico {
  no: string;
  foco: string | null;
  vista: VistaGrafo;
}
let historicoGrafo: EntradaHistorico[] = [];

export function Grafo() {
  const { idioma, grafoNo, grafoFoco, grafoVista, grafoCameraVersao, set } =
    useLab();
  const en = idioma === "en";
  const { data, isError } = useQuery({
    queryKey: ["grafo"],
    // Sem retry: se o grafo.json falhar, o erro aparece na hora,
    // igual ao fetch do html — nada de espera fingindo carregar.
    retry: false,
    queryFn: async (): Promise<DadosGrafo> => {
      const resposta = await fetch("/grafo.json");
      if (!resposta.ok) throw new Error(String(resposta.status));
      const dados = (await resposta.json()) as DadosGrafo;
      if (!dados || !Array.isArray(dados.nos) || !dados.nos.length) {
        throw new Error("grafo vazio");
      }
      return dados;
    },
  });

  const layout = useMemo<LayoutGrafo | null>(() => {
    if (!data) return null;
    if (layoutCache?.dados === data) return layoutCache.layout;
    const novo = criarLayoutGrafo(data);
    // Assenta a física antes da primeira pintura do grafo: ele já
    // nasce montadinho, e continua respirando um pouco na tela
    // até parar, como o Obsidian.
    for (let i = 0; i < 150; i++) {
      passoFisicaGrafo(novo, 0.55 * Math.pow(0.002, i / 150));
    }
    layoutCache = { dados: data, layout: novo };
    return novo;
  }, [data]);

  const inicial = grafoNo ? (IDS_ANTIGOS[grafoNo] ?? grafoNo) : null;
  const [selecionado, setSelecionado] = useState<string | null>(inicial);
  const [, setHover] = useState<string | null>(null);
  const [historicoTam, setHistoricoTam] = useState(historicoGrafo.length);
  const [busca, setBusca] = useState("");

  const svgRef = useRef<SVGSVGElement>(null);
  const mundoRef = useRef<SVGGElement>(null);
  const zoomNivelRef = useRef<HTMLSpanElement>(null);
  const elementosNo = useRef(new Map<string, SVGGElement>());
  const elementosAresta = useRef<{ ligacao: Ligacao; el: SVGLineElement }[]>(
    [],
  );
  const vistaRef = useRef<VistaGrafo>({ ...grafoVista });
  const focoRef = useRef<string | null>(grafoFoco);
  const selecionadoRef = useRef<string | null>(inicial);
  const hoverRef = useRef<string | null>(null);
  const alfaRef = useRef(0);
  const quadroFisicaRef = useRef<number | null>(null);
  const animacaoCameraRef = useRef<number | null>(null);
  const salvarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ponteirosRef = useRef(new Map<number, { x: number; y: number }>());
  const arrastoRef = useRef<{
    x: number;
    y: number;
    vista: VistaGrafo;
    moveu: boolean;
    noId: string | null;
    noX: number | null;
    noY: number | null;
  } | null>(null);
  const pinchRef = useRef<{
    distancia: number;
    vista: VistaGrafo;
    centro: { x: number; y: number };
  } | null>(null);
  const layoutRef = useRef<LayoutGrafo | null>(null);
  layoutRef.current = layout;

  const noAtual: NoLayout | null = layout
    ? (layout.porId.get(selecionado ?? "") ?? layout.raiz)
    : null;

  function salvar() {
    set({
      grafoNo: selecionadoRef.current,
      grafoFoco: focoRef.current,
      grafoVista: { ...vistaRef.current },
      grafoCameraVersao: 2,
    });
  }
  function salvarAgendado() {
    if (salvarTimerRef.current) clearTimeout(salvarTimerRef.current);
    salvarTimerRef.current = setTimeout(salvar, 250);
  }

  function aplicarVista() {
    const vista = vistaRef.current;
    mundoRef.current?.setAttribute(
      "transform",
      `translate(${vista.x} ${vista.y}) scale(${vista.k})`,
    );
    if (zoomNivelRef.current) {
      zoomNivelRef.current.textContent = `${Math.round(vista.k * 100)}%`;
    }
    const svg = svgRef.current;
    if (svg) {
      // Rótulo aparece por nível de zoom, como no Obsidian: repo
      // sempre, módulo profundo só quando a câmera chega perto.
      const nivel =
        vista.k < 0.72
          ? 1
          : vista.k < 1.25
            ? 2
            : vista.k < 2
              ? 3
              : vista.k < 3.1
                ? 4
                : 5;
      svg.dataset.rotulos = String(nivel);
      svg.style.setProperty(
        "--grafo-fonte",
        `${10.5 / Math.pow(vista.k, 0.72)}px`,
      );
      svg.style.setProperty("--grafo-linha", `${1.1 / Math.sqrt(vista.k)}px`);
    }
  }

  function posicionar() {
    const atual = layoutRef.current;
    if (!atual) return;
    for (const { ligacao, el } of elementosAresta.current) {
      el.setAttribute("x1", ligacao.de.x.toFixed(1));
      el.setAttribute("y1", ligacao.de.y.toFixed(1));
      el.setAttribute("x2", ligacao.para.x.toFixed(1));
      el.setAttribute("y2", ligacao.para.y.toFixed(1));
    }
    for (const no of atual.nos) {
      elementosNo.current
        .get(no.id)
        ?.setAttribute(
          "transform",
          `translate(${no.x.toFixed(1)} ${no.y.toFixed(1)})`,
        );
    }
  }

  // Caminho inteiro do nó até a raiz (brunosrz no centro): os nós
  // ancestrais e cada trecho pai→filho da cadeia. O destaque do
  // hover/seleção acende a linha em todo o caminho, não só no
  // primeiro trecho até o vizinho direto.
  function caminhoAteRaiz(id: string | null) {
    const nos = new Set<string>();
    const trechos = new Set<string>();
    let atual = id ? layoutRef.current?.porId.get(id) : undefined;
    while (atual) {
      nos.add(atual.id);
      if (atual.pai) trechos.add(`${atual.pai}>${atual.id}`);
      atual = atual.pai ? layoutRef.current?.porId.get(atual.pai) : undefined;
    }
    return { nos, trechos };
  }

  function atualizarDestaque() {
    const atual = layoutRef.current;
    if (!atual) return;
    const sel = selecionadoRef.current;
    const hov = hoverRef.current;
    const caminhoSelecionado = caminhoAteRaiz(sel);
    const caminhoHover = caminhoAteRaiz(hov);
    const vizinhosSelecionado = new Set([
      ...(atual.vizinhos.get(sel ?? "") ?? []),
      ...caminhoSelecionado.nos,
    ]);
    const vizinhosHover = new Set([
      ...(hov ? (atual.vizinhos.get(hov) ?? []) : []),
      ...caminhoHover.nos,
    ]);
    svgRef.current?.classList.toggle("tem-hover", Boolean(hov));
    for (const [id, el] of elementosNo.current) {
      el.classList.toggle("selecionado", id === sel);
      el.classList.toggle("vizinho", vizinhosSelecionado.has(id));
      el.classList.toggle("hover", id === hov);
      el.classList.toggle("vizinho-hover", vizinhosHover.has(id));
      el.setAttribute("tabindex", id === sel ? "0" : "-1");
    }
    for (const { ligacao, el } of elementosAresta.current) {
      const trecho = `${ligacao.de.id}>${ligacao.para.id}`;
      const trechoInvertido = `${ligacao.para.id}>${ligacao.de.id}`;
      el.classList.toggle(
        "ligada",
        ligacao.de.id === sel ||
          ligacao.para.id === sel ||
          caminhoSelecionado.trechos.has(trecho) ||
          caminhoSelecionado.trechos.has(trechoInvertido),
      );
      el.classList.toggle(
        "ligada-hover",
        Boolean(
          hov &&
          (ligacao.de.id === hov ||
            ligacao.para.id === hov ||
            caminhoHover.trechos.has(trecho) ||
            caminhoHover.trechos.has(trechoInvertido)),
        ),
      );
    }
  }

  function cancelarCamera() {
    if (animacaoCameraRef.current) {
      cancelAnimationFrame(animacaoCameraRef.current);
    }
    animacaoCameraRef.current = null;
  }

  function animarCamera(destino: VistaGrafo, duracao = 780) {
    cancelarCamera();
    const inicio = { ...vistaRef.current };
    if (
      duracao <= 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      vistaRef.current = { ...destino };
      aplicarVista();
      salvar();
      return;
    }
    const comeco = performance.now();
    const quadro = (agora: number) => {
      const t = Math.min(1, (agora - comeco) / duracao);
      const suave = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      vistaRef.current = {
        k: inicio.k + (destino.k - inicio.k) * suave,
        x: inicio.x + (destino.x - inicio.x) * suave,
        y: inicio.y + (destino.y - inicio.y) * suave,
      };
      aplicarVista();
      if (t < 1) {
        animacaoCameraRef.current = requestAnimationFrame(quadro);
      } else {
        animacaoCameraRef.current = null;
        salvar();
      }
    };
    animacaoCameraRef.current = requestAnimationFrame(quadro);
  }

  function zoom(fator: number, cx = 450, cy = 280, animar = false) {
    const vista = vistaRef.current;
    const kNovo = Math.min(8, Math.max(0.16, vista.k * fator));
    const razao = kNovo / vista.k;
    const destino = {
      k: kNovo,
      x: cx - (cx - vista.x) * razao,
      y: cy - (cy - vista.y) * razao,
    };
    if (animar) {
      animarCamera(destino, 420);
    } else {
      cancelarCamera();
      vistaRef.current = destino;
      aplicarVista();
      salvarAgendado();
    }
  }

  function enquadrarNo(id: string, animar = true) {
    const atual = layoutRef.current;
    if (!atual) return;
    const no = atual.porId.get(id);
    if (!no) return;
    focoRef.current = id;
    if (no.profundidade === 0) {
      animarCamera(enquadrarNosGrafo(atual.nos, 34, 1.1), animar ? 780 : 0);
      return;
    }
    const ids = new Set([id, ...(atual.vizinhos.get(id) ?? [])]);
    const alvos = [...ids]
      .map((alvo) => atual.porId.get(alvo))
      .filter((n): n is NoLayout => Boolean(n));
    const kMaximo =
      [1.1, 1.2, 1.9, 2.7, 3.8, 4.8][Math.min(no.profundidade, 5)] ?? 4.8;
    animarCamera(enquadrarNosGrafo(alvos, 92, kMaximo), animar ? 780 : 0);
  }

  function selecionar(
    id: string,
    opcoes: { zoom?: boolean; historico?: boolean; animar?: boolean } = {},
  ) {
    const atual = layoutRef.current;
    if (!atual?.porId.has(id)) return;
    const { zoom: comZoom = true, historico = true, animar = true } = opcoes;
    if (historico && id !== selecionadoRef.current) {
      historicoGrafo = [
        ...historicoGrafo,
        {
          no: selecionadoRef.current ?? atual.raiz.id,
          foco: focoRef.current,
          vista: { ...vistaRef.current },
        },
      ].slice(-50);
      setHistoricoTam(historicoGrafo.length);
    }
    selecionadoRef.current = id;
    focoRef.current = id;
    setSelecionado(id);
    atualizarDestaque();
    if (comZoom) enquadrarNo(id, animar);
    salvar();
  }

  function voltar() {
    const atual = layoutRef.current;
    const anterior = historicoGrafo[historicoGrafo.length - 1];
    if (anterior && atual?.porId.has(anterior.no)) {
      historicoGrafo = historicoGrafo.slice(0, -1);
      setHistoricoTam(historicoGrafo.length);
      selecionadoRef.current = anterior.no;
      focoRef.current = anterior.foco;
      setSelecionado(anterior.no);
      atualizarDestaque();
      animarCamera(anterior.vista);
      salvar();
      return;
    }
    const pai = noAtual?.pai;
    if (pai) selecionar(pai, { historico: false });
    else if (atual) enquadrarNo(atual.raiz.id);
  }

  function aquecerFisica(alfa = 0.24) {
    alfaRef.current = Math.max(alfaRef.current, alfa);
    if (quadroFisicaRef.current || !layoutRef.current) return;
    const quadro = () => {
      quadroFisicaRef.current = null;
      const atual = layoutRef.current;
      if (!atual) return;
      passoFisicaGrafo(atual, alfaRef.current);
      posicionar();
      alfaRef.current *= 0.965;
      if (alfaRef.current > 0.004) {
        quadroFisicaRef.current = requestAnimationFrame(quadro);
      } else {
        alfaRef.current = 0;
      }
    };
    quadroFisicaRef.current = requestAnimationFrame(quadro);
  }

  // Nascimento do grafo montado: posição, destaque e câmera na
  // vista salva (ou enquadrando o nó salvo), igual ao html.
  useEffect(() => {
    if (!layout) return;
    if (!layout.porId.has(selecionadoRef.current ?? "")) {
      selecionadoRef.current = layout.raiz.id;
      setSelecionado(layout.raiz.id);
    }
    if (!layout.porId.has(focoRef.current ?? "")) {
      focoRef.current = selecionadoRef.current;
    }
    posicionar();
    atualizarDestaque();
    if (
      grafoCameraVersao === 2 &&
      (grafoVista.k !== 1 || grafoVista.x !== 0 || grafoVista.y !== 0)
    ) {
      vistaRef.current = { ...grafoVista };
      aplicarVista();
      salvar();
    } else {
      enquadrarNo(selecionadoRef.current ?? layout.raiz.id, false);
      salvar();
    }
    aquecerFisica(0.16);
    return () => {
      cancelarCamera();
      if (quadroFisicaRef.current) {
        cancelAnimationFrame(quadroFisicaRef.current);
        quadroFisicaRef.current = null;
      }
      alfaRef.current = 0;
    };
    // Só no nascimento do layout; o resto é imperativo via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  // Roda do mouse dá zoom ancorado no cursor (listener não
  // passivo pra poder preventDefault, como no html).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !layout) return;
    const aoRodar = (e: WheelEvent) => {
      e.preventDefault();
      const caixa = svg.getBoundingClientRect();
      const px = ((e.clientX - caixa.left) / caixa.width) * 900;
      const py = ((e.clientY - caixa.top) / caixa.height) * 560;
      zoom(Math.exp(-e.deltaY * 0.0015), px, py);
    };
    svg.addEventListener("wheel", aoRodar, { passive: false });
    return () => svg.removeEventListener("wheel", aoRodar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  const ancestrais: NoLayout[] = [];
  if (layout && noAtual) {
    let atual: NoLayout | undefined = noAtual;
    while (atual) {
      ancestrais.unshift(atual);
      atual = atual.pai ? layout.porId.get(atual.pai) : undefined;
    }
  }

  const corDoNo = (no: NoLayout): string => {
    if (!layout || no.profundidade === 0) return "#3399ff";
    const indice = Math.max(0, layout.raiz.filhos.indexOf(no.repo));
    return CORES_REPO[indice % CORES_REPO.length] ?? "#3399ff";
  };

  const buscar = (valor: string) => {
    if (!layout) return;
    const id = valor.includes(" — ") ? (valor.split(" — ").pop() ?? "") : valor;
    const no =
      layout.porId.get(id) ??
      layout.nos.find(
        (n) => n.nome.toLowerCase() === valor.trim().toLowerCase(),
      );
    if (!no) return;
    setBusca("");
    selecionar(no.id);
  };

  const deps =
    layout && data && noAtual
      ? data.arestas
          .filter((a) => a.de === noAtual.id && layout.porId.has(a.para))
          .map((a) => layout.porId.get(a.para))
          .filter((n): n is NoLayout => Boolean(n))
      : [];
  const dependentes =
    layout && data && noAtual
      ? data.arestas
          .filter((a) => a.para === noAtual.id && layout.porId.has(a.de))
          .map((a) => layout.porId.get(a.de))
          .filter((n): n is NoLayout => Boolean(n))
      : [];
  const filhos =
    layout && noAtual
      ? noAtual.filhos
          .map((id) => layout.porId.get(id))
          .filter((n): n is NoLayout => Boolean(n))
      : [];

  const meta: [string, React.ReactNode][] = noAtual
    ? [
        ...(noAtual.caminho
          ? [
              [
                en ? "path" : "caminho",
                <code key="c">{noAtual.caminho}</code>,
              ] as [string, React.ReactNode],
            ]
          : []),
        ...(noAtual.pacote
          ? [
              [
                en ? "package" : "pacote",
                <code key="p">{noAtual.pacote}</code>,
              ] as [string, React.ReactNode],
            ]
          : []),
        [en ? "code files" : "arquivos de código", String(noAtual.arquivos)],
        ...(noAtual.linguagens.length
          ? [
              [
                en ? "languages" : "linguagens",
                noAtual.linguagens
                  .map((l) => `${l.nome} (${l.arquivos})`)
                  .join(", "),
              ] as [string, React.ReactNode],
            ]
          : []),
        ...(noAtual.filhos.length
          ? [
              [
                en ? "inside" : "dentro",
                `${noAtual.filhos.length} ${en ? "items" : "itens"}`,
              ] as [string, React.ReactNode],
            ]
          : []),
      ]
    : [];

  const chips = (lista: NoLayout[]) => (
    <div className="grafo-filhos">
      {lista.map((item) => (
        <button key={item.id} onClick={() => selecionar(item.id)}>
          {item.nome}
        </button>
      ))}
    </div>
  );

  return (
    <div className="tab-painel pg-janela" data-painel="grafo">
      <div className="pg-topo">
        <span className="pg-titulo">
          {t(idioma, "~/brunosrz/playground/grafo")}
        </span>
        <span className="pg-meta">
          {layout && data
            ? en
              ? `${data.nos.length} nodes · ${layout.ligacoes.length} links · real data`
              : `${data.nos.length} nós · ${layout.ligacoes.length} ligações · dados reais`
            : t(idioma, "dados reais dos repos")}
        </span>
      </div>
      <div className="grafo-barra">
        <button
          className="pg-acao secundaria"
          disabled={!historicoTam && !noAtual?.pai}
          onClick={voltar}
        >
          {en ? "← Back" : "← Voltar"}
        </button>
        <nav className="grafo-trilha" aria-label={en ? "Graph" : "Grafo"}>
          {layout && noAtual ? (
            ancestrais.map((no, i) => (
              <span key={no.id}>
                {i ? <span className="separador">›</span> : null}
                <button
                  className={no.id === noAtual.id ? "atual" : undefined}
                  onClick={() => selecionar(no.id)}
                >
                  {no.nome}
                </button>
              </span>
            ))
          ) : (
            <button className="atual">brunosrz</button>
          )}
        </nav>
        <span className="grafo-busca">
          <input
            list="grafo-busca-lista"
            placeholder={t(idioma, "Buscar no grafo")}
            aria-label={t(idioma, "Buscar no grafo")}
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              if (e.target.value.includes(" — ")) buscar(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") buscar(busca);
            }}
          />
          <datalist id="grafo-busca-lista">
            {(layout?.nos ?? []).map((no) => (
              <option key={no.id} value={`${no.nome} — ${no.id}`}>
                {`${no.nome} — ${no.id}`}
              </option>
            ))}
          </datalist>
        </span>
        <span className="grafo-zoom">
          <button
            aria-label={t(idioma, "Diminuir zoom do grafo")}
            onClick={() => zoom(1 / 1.3, 450, 280, true)}
          >
            −
          </button>
          <span ref={zoomNivelRef}>100%</span>
          <button
            aria-label={t(idioma, "Aumentar zoom do grafo")}
            onClick={() => zoom(1.3, 450, 280, true)}
          >
            +
          </button>
          <button
            onClick={() => {
              if (!layout) return;
              historicoGrafo = [
                ...historicoGrafo,
                {
                  no: selecionadoRef.current ?? layout.raiz.id,
                  foco: focoRef.current,
                  vista: { ...vistaRef.current },
                },
              ];
              setHistoricoTam(historicoGrafo.length);
              enquadrarNo(layout.raiz.id);
              salvar();
            }}
          >
            {en ? "Fit all" : "Ver tudo"}
          </button>
        </span>
      </div>
      <div className="grafo-grade">
        <svg
          ref={svgRef}
          id="grafo-svg"
          viewBox="0 0 900 560"
          role="img"
          aria-label={t(idioma, "Grafo do ecossistema de projetos")}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              voltar();
              return;
            }
            const el = (e.target as Element).closest?.("[data-no]");
            const id = el?.getAttribute("data-no");
            if (id && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              selecionar(id);
            }
          }}
          onPointerOver={(e) => {
            const el = (e.target as Element).closest?.("[data-no]");
            const id = el?.getAttribute("data-no") ?? null;
            if (id !== hoverRef.current) {
              hoverRef.current = id;
              setHover(id);
              atualizarDestaque();
            }
          }}
          onPointerLeave={() => {
            hoverRef.current = null;
            setHover(null);
            atualizarDestaque();
          }}
          onPointerDown={(e) => {
            svgRef.current?.setPointerCapture?.(e.pointerId);
            ponteirosRef.current.set(e.pointerId, {
              x: e.clientX,
              y: e.clientY,
            });
            if (ponteirosRef.current.size === 2) {
              const [a, b] = [...ponteirosRef.current.values()];
              if (a && b) {
                pinchRef.current = {
                  distancia: Math.hypot(a.x - b.x, a.y - b.y),
                  vista: { ...vistaRef.current },
                  centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
                };
              }
              arrastoRef.current = null;
              return;
            }
            const el = (e.target as Element).closest?.("[data-no]");
            const noId = el?.getAttribute("data-no") ?? null;
            const no = noId ? layout?.porId.get(noId) : undefined;
            arrastoRef.current = {
              x: e.clientX,
              y: e.clientY,
              vista: { ...vistaRef.current },
              moveu: false,
              noId,
              noX: no ? no.x : null,
              noY: no ? no.y : null,
            };
          }}
          onPointerMove={(e) => {
            if (!ponteirosRef.current.has(e.pointerId) || !svgRef.current) {
              return;
            }
            ponteirosRef.current.set(e.pointerId, {
              x: e.clientX,
              y: e.clientY,
            });
            const caixa = svgRef.current.getBoundingClientRect();
            if (pinchRef.current && ponteirosRef.current.size === 2) {
              const [a, b] = [...ponteirosRef.current.values()];
              if (!a || !b) return;
              const distancia = Math.hypot(a.x - b.x, a.y - b.y);
              const centro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
              const px =
                ((pinchRef.current.centro.x - caixa.left) / caixa.width) * 900;
              const py =
                ((pinchRef.current.centro.y - caixa.top) / caixa.height) * 560;
              const kNovo = Math.min(
                8,
                Math.max(
                  0.16,
                  pinchRef.current.vista.k *
                    (distancia / Math.max(1, pinchRef.current.distancia)),
                ),
              );
              const razao = kNovo / pinchRef.current.vista.k;
              cancelarCamera();
              vistaRef.current = {
                k: kNovo,
                x:
                  px -
                  (px - pinchRef.current.vista.x) * razao +
                  ((centro.x - pinchRef.current.centro.x) / caixa.width) * 900,
                y:
                  py -
                  (py - pinchRef.current.vista.y) * razao +
                  ((centro.y - pinchRef.current.centro.y) / caixa.height) * 560,
              };
              aplicarVista();
              return;
            }
            const arrasto = arrastoRef.current;
            if (!arrasto) return;
            const dx = ((e.clientX - arrasto.x) / caixa.width) * 900;
            const dy = ((e.clientY - arrasto.y) / caixa.height) * 560;
            if (Math.abs(dx) + Math.abs(dy) > 4) arrasto.moveu = true;
            if (!arrasto.moveu) return;
            cancelarCamera();
            const no = arrasto.noId
              ? layout?.porId.get(arrasto.noId)
              : undefined;
            if (
              no &&
              no.profundidade > 0 &&
              arrasto.noX !== null &&
              arrasto.noY !== null
            ) {
              no.fixoX = arrasto.noX + dx / vistaRef.current.k;
              no.fixoY = arrasto.noY + dy / vistaRef.current.k;
              posicionar();
              aquecerFisica(0.3);
            } else {
              vistaRef.current = {
                ...vistaRef.current,
                x: arrasto.vista.x + dx,
                y: arrasto.vista.y + dy,
              };
              aplicarVista();
            }
          }}
          onPointerUp={(e) => {
            const eraPinch = Boolean(pinchRef.current);
            ponteirosRef.current.delete(e.pointerId);
            if (ponteirosRef.current.size < 2) pinchRef.current = null;
            if (eraPinch) {
              salvar();
              arrastoRef.current = null;
              return;
            }
            const arrasto = arrastoRef.current;
            arrastoRef.current = null;
            if (!arrasto) return;
            if (arrasto.moveu) {
              const no = arrasto.noId
                ? layout?.porId.get(arrasto.noId)
                : undefined;
              if (no && no.profundidade > 0) {
                no.fixoX = null;
                no.fixoY = null;
                aquecerFisica(0.18);
              }
              salvar();
              return;
            }
            if (arrasto.noId && layout) selecionar(arrasto.noId);
          }}
          onPointerCancel={(e) => {
            ponteirosRef.current.delete(e.pointerId);
            if (ponteirosRef.current.size < 2) pinchRef.current = null;
            arrastoRef.current = null;
          }}
        >
          {layout ? (
            <g ref={mundoRef} id="grafo-mundo">
              <g id="grafo-arestas">
                {layout.ligacoes.map((ligacao, i) => (
                  <line
                    key={i}
                    data-aresta={i}
                    className={ligacao.tipo}
                    ref={(el) => {
                      if (el) {
                        elementosAresta.current[i] = { ligacao, el };
                      }
                    }}
                  />
                ))}
              </g>
              <g id="grafo-nos">
                {layout.nos.map((no) => (
                  <g
                    key={no.id}
                    className={`no profundidade-${Math.min(no.profundidade, 5)}${no.tipo === "repo" ? " repo" : ""}${no.profundidade === 0 ? " centro" : ""}`}
                    data-no={no.id}
                    tabIndex={-1}
                    role="button"
                    style={{ "--cor-no": corDoNo(no) } as React.CSSProperties}
                    aria-label={no.nome}
                    ref={(el) => {
                      if (el) elementosNo.current.set(no.id, el);
                      else elementosNo.current.delete(no.id);
                    }}
                  >
                    <title>
                      {no.nome}
                      {no.caminho ? ` — ${no.caminho}` : ""}
                    </title>
                    <circle r={no.raio.toFixed(1)} />
                    <text y={(no.raio + 15).toFixed(1)}>
                      {no.nome.length > 24
                        ? `${no.nome.slice(0, 23)}…`
                        : no.nome}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          ) : (
            <text className="grafo-vazio" x="450" y="280">
              {isError
                ? en
                  ? "grafo.json did not load — no graph to show."
                  : "grafo.json não carregou — sem grafo pra mostrar."
                : en
                  ? "Loading graph…"
                  : "Carregando grafo…"}
            </text>
          )}
        </svg>
        <aside id="grafo-detalhe">
          {layout && noAtual ? (
            <>
              <span className="grafo-tipo">
                {rotuloTipoGrafo(noAtual.tipo, idioma)}
              </span>
              <h3>{noAtual.nome}</h3>
              <p>{descricaoNoGrafo(noAtual, idioma)}</p>
              {noAtual.ausente ? (
                <p>
                  {en
                    ? "Clone was not on the machine when the graph was generated, so this node has no inside yet. Run tools/gerar-grafo.py with the clone present to fill it."
                    : "O clone não estava na máquina quando o grafo foi gerado, então este nó ainda não tem dentro. Rode tools/gerar-grafo.py com o clone presente pra preencher."}
                </p>
              ) : null}
              <dl className="grafo-meta">
                {meta.map(([termo, valor]) => (
                  <div key={termo}>
                    <dt>{termo}</dt>
                    <dd>{valor}</dd>
                  </div>
                ))}
              </dl>
              {filhos.length ? (
                <>
                  <p className="pg-rotulo">{en ? "Inside" : "Dentro"}</p>
                  {chips(filhos)}
                </>
              ) : null}
              {deps.length ? (
                <>
                  <p className="pg-rotulo">
                    {en ? "Depends on" : "Depende de"}
                  </p>
                  {chips(deps)}
                </>
              ) : null}
              {dependentes.length ? (
                <>
                  <p className="pg-rotulo">{en ? "Used by" : "Usado por"}</p>
                  {chips(dependentes)}
                </>
              ) : null}
              <div className="grafo-acoes">
                <button
                  className="pg-acao"
                  onClick={() => enquadrarNo(noAtual.id)}
                >
                  {en ? "Zoom here" : "Dar zoom aqui"} →
                </button>
                <a href={noAtual.link} target="_blank" rel="noreferrer">
                  {en ? "View on GitHub" : "Ver no GitHub"} →
                </a>
              </div>
            </>
          ) : isError ? (
            <>
              <h3>{en ? "Graph unavailable" : "Grafo indisponível"}</h3>
              <p>
                {en
                  ? "grafo.json did not load (serve the folder over HTTP). Without it there is no graph to show — no fallback, no invented nodes."
                  : "O grafo.json não carregou (sirva a pasta via HTTP). Sem ele não há grafo pra mostrar — sem reserva, sem nó inventado."}
              </p>
            </>
          ) : (
            <>
              <h3>{en ? "Loading graph…" : "Carregando grafo…"}</h3>
              <p>
                {en
                  ? "Fetching grafo.json with the real nodes from the local clones."
                  : "Buscando o grafo.json com os nós reais dos clones locais."}
              </p>
            </>
          )}
        </aside>
      </div>
      <p className="dica pg-status">
        {isError
          ? en
            ? "grafo.json did not load (serve the folder over HTTP); without it there is no graph to show."
            : "grafo.json não carregou (sirva a pasta via HTTP); sem ele, não há grafo pra mostrar."
          : layout && data
            ? en
              ? `Generated ${data.geradoEm} from local clones (tools/gerar-grafo.py). Every node on one screen: click and the camera zooms to it and its neighbors; drag a node or the background, wheel zooms, Esc goes back.`
              : `Gerado em ${data.geradoEm} dos clones locais (tools/gerar-grafo.py). Todos os nós na mesma tela: clique e a câmera dá zoom nele e nos vizinhos; arraste um nó ou o fundo, roda dá zoom, Esc volta.`
            : t(
                idioma,
                "Dados reais dos clones locais (tools/gerar-grafo.py). Todos os nós na mesma tela: clique e a câmera dá zoom no nó e nos vizinhos; arraste um nó ou o fundo, roda dá zoom, Esc volta.",
              )}
      </p>
    </div>
  );
}
