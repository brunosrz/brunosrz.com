import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

export type Idioma = "pt" | "en";
export type Aba = "editor" | "terminal" | "grafo" | "markdown" | "pdf" | "jogo";

export interface Celula {
  x: number;
  y: number;
}

// Partida da Cobrinha salva, como o save_player.cfg do original e
// igual ao lab/html: recarregar volta pra partida pausada.
export interface PartidaSalva {
  cobra: Celula[];
  dir: Celula;
  comidas: Celula[];
  obstaculos: Celula[];
  tempo: number;
}

export interface EstadoJogo {
  recorde: number;
  melhorTempo: number;
  musica: number;
  mudo: boolean;
  volume: number;
  comidas: number;
  obstaculos: number;
  partida: PartidaSalva | null;
}

// PDF: página + câmera (zoom dentro do viewport fixo e pan);
// x/y null = página centrada/no topo, como ao abrir. Igual ao
// estado.pdf do lab/html.
export interface EstadoPdf {
  pagina: number;
  escala: number;
  x: number | null;
  y: number | null;
}

// Grafo Obsidian: nó selecionado, foco da câmera e vista
// (zoom/pan), igual ao estado.grafo* do lab/html.
export interface VistaGrafo {
  k: number;
  x: number;
  y: number;
}

// Editor/terminal iguais ao lab/html: código editado por arquivo
// e por idioma, saída da última execução e terminal inteiro
// (histórico, transcrição, rascunho, programa, input pendente)
// sobrevivem ao reload.
export type CodigosSalvos = Record<string, Partial<Record<Idioma, string>>>;

export interface EstadoSaida {
  texto: string;
  erro: boolean;
}

export interface EntradaTranscricao {
  t: "cmd" | "out";
  v: string;
}

export interface EstadoTerminal {
  historico: string[];
  transcricao: EntradaTranscricao[] | null;
  rascunho: string;
  programa: {
    variaveis: Record<string, unknown>;
    constantes: string[];
    funcoes: Record<string, string>;
  };
  aguardandoInput: { pergunta: string; resto: string } | null;
}

export interface EstadoLab {
  idioma: Idioma;
  tema: "claro" | "escuro";
  aba: Aba;
  arquivo: string;
  codigos: CodigosSalvos;
  saida: EstadoSaida | null;
  terminal: EstadoTerminal;
  markdown: string;
  trajetoria: string;
  formulario: {
    nome: string;
    email: string;
    whatsapp: string;
    mensagem: string;
  };
  ordenacao: "nome" | "stack" | "tipo";
  grafoNo: string | null;
  grafoFoco: string | null;
  grafoVista: VistaGrafo;
  grafoCameraVersao: number;
  pdf: EstadoPdf;
  jogo: EstadoJogo;
  set: (patch: Partial<EstadoLab>) => void;
}

const jogoPadrao = (): EstadoJogo => ({
  recorde: 3,
  melhorTempo: 0,
  musica: 0,
  mudo: false,
  volume: 0.5,
  comidas: 2,
  obstaculos: 2,
  partida: null,
});

// Mesma sanitização do estado do lab/html: valor salvo fora da
// faixa ou partida quebrada não entra; cada visita avança pra
// próxima música, como no jogo.gd dele.
function sanitizarJogo(bruto: unknown): EstadoJogo {
  const jogo = jogoPadrao();
  if (!bruto || typeof bruto !== "object") return jogo;
  const salvo = bruto as Partial<Record<keyof EstadoJogo, unknown>>;
  const recorde = Math.trunc(Number(salvo.recorde));
  // Recorde antigo era em pontos (10 por mordida); o da Cobrinha
  // é o tamanho dela. Valor grande demais cai pra conversão.
  if (Number.isFinite(recorde) && recorde > 0) {
    jogo.recorde = Math.min(
      recorde > 324 ? Math.floor(recorde / 10) + 3 : recorde,
      324,
    );
  }
  const melhorTempo = Number(salvo.melhorTempo);
  if (Number.isFinite(melhorTempo) && melhorTempo > 0) {
    jogo.melhorTempo = Math.min(melhorTempo, 86400);
  }
  const musica = Math.trunc(Number(salvo.musica));
  jogo.musica = Number.isFinite(musica) ? (Math.abs(musica) + 1) % 3 : 0;
  jogo.mudo = salvo.mudo === true;
  const volume = Number(salvo.volume);
  if (Number.isFinite(volume)) {
    jogo.volume = Math.min(1, Math.max(0, volume));
  }
  const quantidade = (
    valor: unknown,
    min: number,
    max: number,
    padrao: number,
  ) => {
    const numero = Math.trunc(Number(valor));
    return Number.isFinite(numero)
      ? Math.min(max, Math.max(min, numero))
      : padrao;
  };
  jogo.comidas = quantidade(salvo.comidas, 1, 8, 2);
  jogo.obstaculos = quantidade(salvo.obstaculos, 0, 12, 2);
  const partida = salvo.partida as Partial<PartidaSalva> | null | undefined;
  const celulasValidas = (
    lista: unknown,
    min: number,
    max: number,
  ): lista is Celula[] =>
    Array.isArray(lista) &&
    lista.length >= min &&
    lista.length <= max &&
    lista.every(
      (c: Celula) =>
        c &&
        Number.isInteger(c.x) &&
        Number.isInteger(c.y) &&
        c.x >= 0 &&
        c.x < 18 &&
        c.y >= 0 &&
        c.y < 18,
    );
  if (
    partida &&
    typeof partida === "object" &&
    celulasValidas(partida.cobra, 3, 324) &&
    celulasValidas(partida.comidas, 1, 8) &&
    celulasValidas(partida.obstaculos, 0, 12) &&
    partida.dir &&
    [partida.dir.x, partida.dir.y].every((v) => [-1, 0, 1].includes(v)) &&
    Math.abs(partida.dir.x) + Math.abs(partida.dir.y) === 1
  ) {
    const tempo = Number(partida.tempo);
    jogo.partida = {
      cobra: partida.cobra.map((p) => ({ ...p })),
      dir: { ...partida.dir },
      comidas: partida.comidas.map((p) => ({ ...p })),
      obstaculos: partida.obstaculos.map((p) => ({ ...p })),
      tempo: Number.isFinite(tempo) ? Math.min(Math.max(tempo, 0), 86400) : 0,
    };
  }
  return jogo;
}

// Mesma sanitização do estado.pdf do lab/html, migrando o
// formato antigo deste lab (pdfPagina/pdfEscala soltos).
function sanitizarPdf(
  bruto: unknown,
  legado: { pdfPagina?: unknown; pdfEscala?: unknown },
): EstadoPdf {
  const pdf: EstadoPdf = { pagina: 1, escala: 1, x: null, y: null };
  const salvo =
    bruto && typeof bruto === "object"
      ? (bruto as Partial<Record<keyof EstadoPdf, unknown>>)
      : { pagina: legado.pdfPagina, escala: legado.pdfEscala };
  const pagina = Math.trunc(Number(salvo.pagina));
  if (Number.isFinite(pagina) && pagina >= 1) {
    pdf.pagina = Math.min(pagina, 999);
  }
  const escala = Number(salvo.escala);
  if (Number.isFinite(escala)) {
    pdf.escala = Math.min(4, Math.max(0.6, escala));
  }
  for (const eixo of ["x", "y"] as const) {
    const valor = salvo[eixo];
    if (typeof valor === "number" && Number.isFinite(valor)) {
      pdf[eixo] = Math.min(6000, Math.max(-6000, valor));
    }
  }
  return pdf;
}

function sanitizarVistaGrafo(salvo: Partial<EstadoLab>): VistaGrafo {
  const vista: VistaGrafo = { k: 1, x: 0, y: 0 };
  if (salvo.grafoCameraVersao !== 2) return vista;
  const bruto = salvo.grafoVista as Partial<VistaGrafo> | undefined;
  if (!bruto || typeof bruto !== "object") return vista;
  const k = Number(bruto.k);
  const x = Number(bruto.x);
  const y = Number(bruto.y);
  if (Number.isFinite(k) && k > 0) vista.k = Math.min(8, Math.max(0.16, k));
  if (Number.isFinite(x)) vista.x = Math.min(6000, Math.max(-6000, x));
  if (Number.isFinite(y)) vista.y = Math.min(6000, Math.max(-6000, y));
  return vista;
}

const terminalPadrao = (): EstadoTerminal => ({
  historico: [],
  transcricao: null,
  rascunho: "",
  programa: { variaveis: {}, constantes: [], funcoes: {} },
  aguardandoInput: null,
});

const ARQUIVOS = ["briefingjs", "vectora", "imagens", "healthcheck", "ability"];
// Nome antigo do produto (makefig), só pra migrar estado salvo
// anterior à renomeação pra briefingjs sem perder código/arquivo.
const NOME_ANTIGO = "makefig";
const migrarNome = (v: unknown): unknown =>
  typeof v === "string" &&
  (v === NOME_ANTIGO || v.startsWith(`${NOME_ANTIGO}/`))
    ? `briefingjs${v.slice(NOME_ANTIGO.length)}`
    : v;
const textoSalvo = (v: unknown, max: number): string | null =>
  typeof v === "string" ? v.slice(0, max) : null;

// Mesma sanitização do lab/html, migrando o formato antigo deste
// lab (codigos como string solta e saida como string).
function sanitizarCodigos(bruto: unknown): CodigosSalvos {
  const codigos: CodigosSalvos = {};
  if (!bruto || typeof bruto !== "object") return codigos;
  const salvo = bruto as Record<string, unknown>;
  for (const arquivo of ARQUIVOS) {
    const porIdioma =
      salvo[arquivo] ??
      (arquivo === "briefingjs" ? salvo[NOME_ANTIGO] : undefined);
    if (typeof porIdioma === "string") {
      const codigo = textoSalvo(porIdioma, 60000);
      if (codigo !== null) codigos[arquivo] = { pt: codigo };
      continue;
    }
    if (!porIdioma || typeof porIdioma !== "object") continue;
    const limpo: Partial<Record<Idioma, string>> = {};
    for (const lang of ["pt", "en"] as const) {
      const codigo = textoSalvo(
        (porIdioma as Record<string, unknown>)[lang],
        60000,
      );
      if (codigo !== null) limpo[lang] = codigo;
    }
    if (Object.keys(limpo).length) codigos[arquivo] = limpo;
  }
  return codigos;
}

function sanitizarSaida(bruto: unknown): EstadoSaida | null {
  if (typeof bruto === "string" && bruto) {
    return { texto: bruto.slice(0, 20000), erro: false };
  }
  if (!bruto || typeof bruto !== "object") return null;
  const texto = textoSalvo((bruto as Record<string, unknown>).texto, 20000);
  if (texto === null) return null;
  return { texto, erro: (bruto as Record<string, unknown>).erro === true };
}

function sanitizarTerminal(bruto: unknown): EstadoTerminal {
  const terminal = terminalPadrao();
  if (!bruto || typeof bruto !== "object") return terminal;
  const t = bruto as Record<string, unknown>;
  if (Array.isArray(t.historico)) {
    terminal.historico = t.historico
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.slice(0, 1000))
      .slice(-100);
  }
  if (Array.isArray(t.transcricao)) {
    terminal.transcricao = t.transcricao
      .filter(
        (e): e is EntradaTranscricao =>
          !!e &&
          typeof e === "object" &&
          ((e as EntradaTranscricao).t === "cmd" ||
            (e as EntradaTranscricao).t === "out") &&
          typeof (e as EntradaTranscricao).v === "string",
      )
      .map((e) => ({ t: e.t, v: e.v.slice(0, 6000) }))
      .slice(-300);
  }
  terminal.rascunho = textoSalvo(t.rascunho, 1000) ?? "";
  if (t.programa && typeof t.programa === "object") {
    const p = t.programa as Record<string, unknown>;
    const nomeValido = (n: string) => /^[A-Za-z_$][\w$]*$/.test(n);
    if (p.variaveis && typeof p.variaveis === "object") {
      for (const [nome, valor] of Object.entries(p.variaveis).slice(0, 50)) {
        if (!nomeValido(nome)) continue;
        try {
          if (JSON.stringify(valor).length <= 4000) {
            terminal.programa.variaveis[nome] = valor;
          }
        } catch {
          /* valor não serializável: fora */
        }
      }
    }
    if (Array.isArray(p.constantes)) {
      terminal.programa.constantes = p.constantes
        .filter((n): n is string => typeof n === "string" && nomeValido(n))
        .slice(0, 50);
    }
    if (p.funcoes && typeof p.funcoes === "object") {
      for (const [nome, fonte] of Object.entries(p.funcoes).slice(0, 20)) {
        const texto = textoSalvo(fonte, 2000);
        if (nomeValido(nome) && texto !== null) {
          terminal.programa.funcoes[nome] = texto;
        }
      }
    }
  }
  if (t.aguardandoInput && typeof t.aguardandoInput === "object") {
    const brutoInput = t.aguardandoInput as Record<string, unknown>;
    const pergunta = textoSalvo(brutoInput.pergunta, 500);
    const resto = textoSalvo(brutoInput.resto, 2000);
    if (pergunta !== null && resto !== null) {
      terminal.aguardandoInput = { pergunta, resto };
    }
  }
  return terminal;
}

export const useLab = create<EstadoLab>()(
  persist(
    immer((set) => ({
      idioma: "pt",
      tema: "escuro",
      aba: "editor",
      arquivo: "briefingjs",
      codigos: {},
      saida: null,
      terminal: terminalPadrao(),
      markdown: "",
      trajetoria: "vectora",
      formulario: { nome: "", email: "", whatsapp: "", mensagem: "" },
      ordenacao: "nome",
      grafoNo: null,
      grafoFoco: null,
      grafoVista: { k: 1, x: 0, y: 0 },
      grafoCameraVersao: 0,
      pdf: { pagina: 1, escala: 1, x: null, y: null },
      jogo: jogoPadrao(),
      set: (patch) => set((s) => Object.assign(s, patch)),
    })),
    {
      name: "brunosrz-lab-tanstack-v1",
      // Estado salvo antigo (sem musica/partida) migra sem perder
      // recorde/opções; o resto mantém o merge raso de antes.
      merge: (persistido, atual) => {
        const salvo = (persistido ?? {}) as Partial<EstadoLab> & {
          pdfPagina?: unknown;
          pdfEscala?: unknown;
        };
        const formularioSalvo = (salvo.formulario ?? {}) as Partial<
          EstadoLab["formulario"]
        >;
        const { pdfPagina, pdfEscala, ...resto } = salvo;
        return {
          ...atual,
          ...resto,
          formulario: {
            nome: formularioSalvo.nome ?? "",
            email: formularioSalvo.email ?? "",
            whatsapp: formularioSalvo.whatsapp ?? "",
            mensagem: formularioSalvo.mensagem ?? "",
          },
          arquivo: (migrarNome(salvo.arquivo) ??
            atual.arquivo) as EstadoLab["arquivo"],
          trajetoria: (migrarNome(salvo.trajetoria) ??
            atual.trajetoria) as string,
          grafoNo:
            typeof salvo.grafoNo === "string"
              ? (migrarNome(salvo.grafoNo) as string).slice(0, 160)
              : null,
          grafoFoco:
            salvo.grafoCameraVersao === 2 && typeof salvo.grafoFoco === "string"
              ? (migrarNome(salvo.grafoFoco) as string).slice(0, 160)
              : null,
          grafoVista: sanitizarVistaGrafo(salvo),
          grafoCameraVersao: salvo.grafoCameraVersao === 2 ? 2 : 0,
          codigos: sanitizarCodigos(salvo.codigos),
          saida: sanitizarSaida(salvo.saida),
          terminal: sanitizarTerminal(salvo.terminal),
          pdf: sanitizarPdf(salvo.pdf, { pdfPagina, pdfEscala }),
          jogo: sanitizarJogo(salvo.jogo),
          set: atual.set,
        };
      },
    },
  ),
);
