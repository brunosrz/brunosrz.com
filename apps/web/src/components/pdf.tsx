import { useEffect, useRef, useState } from "react";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";
import { t } from "../data";
import { useLab, type Idioma } from "../store";

// ---------- playground: PDF via pdfjs ----------
// Porte fiel do lab/html: mesmo relatório, mesmo gerador,
// mesma câmera (zoom dentro do viewport + pan/pinch) e mesmos
// controles flutuantes estilo player. Só a cola muda: React +
// Zustand no lugar do DOM/estado globais do html.
// Relatório técnico do briefingjs gerado na hora, em várias páginas:
// títulos, parágrafos, listas, métricas, tabelas e rodapé com
// paginação — navegação anterior/próxima e zoom fazem sentido.
// Cada página nasce da altura do conteúdo, não de folha A4 fixa.

type Bloco =
  | ["capa", string, string, string]
  | ["metricas", [string, string][]]
  | ["h2", string]
  | ["p", string]
  | ["lista", string[]]
  | ["nota", string]
  | ["tabela", string[], string[][], number[]];

interface Relatorio {
  rodape: string;
  paginas: Bloco[][];
}

const relatorioPdf: Record<Idioma, Relatorio> = {
  pt: {
    rodape: "briefingjs — relatório técnico",
    paginas: [
      [
        [
          "capa",
          "RELATÓRIO TÉCNICO",
          "briefingjs: código ⇄ Figma, sem redesenhar",
          "Um motor de conversão, quatro peças e uma regra simples: o código continua sendo a fonte da verdade; o Figma vira um espelho fiel dele.",
        ],
        [
          "metricas",
          [
            ["4", "peças, um motor"],
            ["2", "sentidos de conversão"],
            ["4", "tamanhos de tela"],
            ["1", "prova em texto"],
          ],
        ],
        ["h2", "O problema"],
        [
          "p",
          "Prototipar na mão cria uma segunda fonte da verdade que apodrece: o botão desenhado na tela não é o botão do sistema, a cor copiada não é o token e o espaçamento no olho não é o gap do código.",
        ],
        [
          "lista",
          [
            "Componente criado uma vez e reusado como instância, igual no React.",
            "Theme claro e escuro como variáveis, não como cor solta em cada tela.",
            "Layout automático a partir do flex e do grid reais do app.",
            "Telas capturadas em mobile, tablet, laptop e widescreen.",
          ],
        ],
      ],
      [
        ["h2", "Arquitetura: quatro peças, um motor"],
        [
          "p",
          "Cada peça entra por uma porta diferente, mas todas chamam o mesmo motor de conversão. O servidor só entra quando alguma peça precisar de processamento que o cliente não aguenta — por hora, o foco é o builder rodando local.",
        ],
        [
          "tabela",
          ["Peça", "Papel", "Sentido"],
          [
            [
              "Plugin Figma",
              "Exporta design pra código, importa URL e o bundle do builder",
              "os dois",
            ],
            [
              "Builder",
              "Builda o app inteiro: todos os componentes e telas do projeto",
              "código → Figma",
            ],
            [
              "Extensão de navegador",
              "Captura a página aberta, inclusive atrás de login",
              "página → Figma",
            ],
            [
              "Extensão VS Code",
              "O mesmo builder pelo editor, sem decorar comando",
              "código → Figma",
            ],
            [
              "Server (futuro)",
              "Backend único no Cloudflare, quando for necessário",
              "—",
            ],
          ],
          [118, 252, 106],
        ],
        [
          "nota",
          "O builder é onde está o trabalho de verdade — e onde ninguém está olhando: os concorrentes capturam uma tela ou convertem um frame; ninguém analisa o projeto inteiro.",
        ],
      ],
      [
        ["h2", "Como o builder trabalha"],
        [
          "lista",
          [
            "1. Detecta o projeto (Vite, Next, Astro, HTML puro) e sobe o app do jeito que ele já sobe.",
            "2. Descobre as rotas e captura cada uma nos quatro tamanhos.",
            "3. Lê o theme claro e escuro e transforma em variáveis do Figma.",
            "4. Reconhece componentes pela repetição e pela biblioteca (shadcn/ui, Radix, Lucide).",
            "5. Monta as telas com instâncias e Layout automático de flex e grid.",
          ],
        ],
        ["h2", "O que sai do build"],
        [
          "tabela",
          ["Saída", "Pra quê"],
          [
            [
              "bundle .json",
              "Theme, componentes, instâncias e telas — o plugin importa direto",
            ],
            [
              "prova .txt",
              "A árvore inteira em texto, pra conferir sem abrir o Figma",
            ],
            [
              "arquivo .fig",
              "O design gerado direto, sem plugin e sem localhost manual",
            ],
          ],
          [118, 358],
        ],
        [
          "nota",
          "A prova em texto é o critério rápido: se ela sair vazia, bugada ou com menos seções e componentes do que deveria, o erro já está provado — nem precisa abrir o .fig.",
        ],
      ],
      [
        ["h2", "Validação: promessa não é entrega"],
        [
          "p",
          "Cada entrega é medida antes de ser anunciada. O lab HTML deste site é a régua: o builder roda nele, a prova é conferida seção por seção e o .fig gerado passa por round-trip.",
        ],
        [
          "tabela",
          ["Item", "Estado"],
          [
            [
              "Builder no lab HTML",
              "prova válida: seções, componentes, theme e .fig conferidos",
            ],
            [
              "Plugin importando o bundle",
              "provado em mock; Figma real ainda não exercitado",
            ],
            [
              "Captura via navegador (CDP)",
              "implementada; ainda não exercitada com navegador real",
            ],
            [
              ".fig aberto no Figma",
              "round-trip provado; abertura no Figma ainda pendente",
            ],
            [
              "Extensões de navegador e VS Code",
              "estrutura pronta; implementação é a próxima frente",
            ],
          ],
          [190, 286],
        ],
        ["h2", "Próximos passos"],
        [
          "lista",
          [
            "Abrir o .fig gerado no Figma desktop e importar o bundle no plugin real.",
            "Exercitar a captura com navegador de verdade, Monaco e xterm incluídos.",
            "Repetir a régua nas outras stacks do lab: mesmo site, mesmo bundle esperado.",
          ],
        ],
      ],
    ],
  },
  en: {
    rodape: "briefingjs — technical report",
    paginas: [
      [
        [
          "capa",
          "TECHNICAL REPORT",
          "briefingjs: code ⇄ Figma, without redrawing",
          "One conversion engine, four pieces and a simple rule: code stays the source of truth; Figma becomes a faithful mirror of it.",
        ],
        [
          "metricas",
          [
            ["4", "pieces, one engine"],
            ["2", "conversion directions"],
            ["4", "screen sizes"],
            ["1", "text proof"],
          ],
        ],
        ["h2", "The problem"],
        [
          "p",
          "Prototyping by hand creates a second source of truth that rots: the button drawn on screen is not the system button, the copied color is not the token, and eyeballed spacing is not the code's gap.",
        ],
        [
          "lista",
          [
            "Each component created once and reused as instances, just like in React.",
            "Light and dark themes as variables, not loose colors on every screen.",
            "Auto Layout from the app's real flex and grid.",
            "Screens captured on mobile, tablet, laptop and widescreen.",
          ],
        ],
      ],
      [
        ["h2", "Architecture: four pieces, one engine"],
        [
          "p",
          "Each piece enters through a different door, but they all call the same conversion engine. The server only comes in when a piece needs processing the client cannot handle — for now, the focus is the builder running locally.",
        ],
        [
          "tabela",
          ["Piece", "Role", "Direction"],
          [
            [
              "Figma plugin",
              "Exports design to code, imports URLs and the builder bundle",
              "both",
            ],
            [
              "Builder",
              "Builds the whole app: every component and screen in the project",
              "code → Figma",
            ],
            [
              "Browser extension",
              "Captures the open page, including behind a login",
              "page → Figma",
            ],
            [
              "VS Code extension",
              "The same builder from the editor, no commands to memorize",
              "code → Figma",
            ],
            [
              "Server (future)",
              "Single Cloudflare backend, when it becomes necessary",
              "—",
            ],
          ],
          [118, 252, 106],
        ],
        [
          "nota",
          "The builder is where the real work is — and where nobody is looking: competitors capture one screen or convert one frame; nobody analyzes the whole project.",
        ],
      ],
      [
        ["h2", "How the builder works"],
        [
          "lista",
          [
            "1. Detects the project (Vite, Next, Astro, plain HTML) and starts the app the way it already starts.",
            "2. Discovers the routes and captures each one at the four sizes.",
            "3. Reads the light and dark themes and turns them into Figma variables.",
            "4. Recognizes components by repetition and by library (shadcn/ui, Radix, Lucide).",
            "5. Builds the screens with instances and Auto Layout from flex and grid.",
          ],
        ],
        ["h2", "What the build produces"],
        [
          "tabela",
          ["Output", "What for"],
          [
            [
              ".json bundle",
              "Theme, components, instances and screens — the plugin imports it directly",
            ],
            [
              ".txt proof",
              "The whole tree as text, to check without opening Figma",
            ],
            [
              ".fig file",
              "The design generated directly, no plugin and no manual localhost",
            ],
          ],
          [118, 358],
        ],
        [
          "nota",
          "The text proof is the fast criterion: if it comes out empty, buggy, or with fewer sections and components than it should, the error is already proven — no need to open the .fig.",
        ],
      ],
      [
        ["h2", "Validation: a promise is not delivery"],
        [
          "p",
          "Every delivery is measured before it is announced. This site's HTML lab is the ruler: the builder runs on it, the proof is checked section by section, and the generated .fig goes through a round-trip.",
        ],
        [
          "tabela",
          ["Item", "State"],
          [
            [
              "Builder on the HTML lab",
              "valid proof: sections, components, theme and .fig checked",
            ],
            [
              "Plugin importing the bundle",
              "proven in a mock; real Figma not exercised yet",
            ],
            [
              "Browser capture (CDP)",
              "implemented; not exercised with a real browser yet",
            ],
            [
              ".fig opened in Figma",
              "round-trip proven; opening it in Figma still pending",
            ],
            [
              "Browser and VS Code extensions",
              "structure ready; implementation is the next front",
            ],
          ],
          [190, 286],
        ],
        ["h2", "Next steps"],
        [
          "lista",
          [
            "Open the generated .fig in Figma desktop and import the bundle in the real plugin.",
            "Exercise capture with a real browser, Monaco and xterm included.",
            "Repeat the ruler on the other lab stacks: same site, same expected bundle.",
          ],
        ],
      ],
    ],
  },
};

function escaparTextoPdf(texto: string): string {
  const trocas: Record<string, string> = {
    "—": "\\227",
    "–": "\\226",
    "⇄": "<->",
    "→": "->",
    "•": "\\225",
    "“": "\\223",
    "”": "\\224",
    "‘": "\\221",
    "’": "\\222",
  };
  return [...texto]
    .map((caractere) => {
      if (trocas[caractere]) return trocas[caractere];
      if ("()\\".includes(caractere)) return `\\${caractere}`;
      const codigo = caractere.codePointAt(0) ?? 0;
      // WinAnsi: acentos do português entram como escape octal, e o
      // stream continua ASCII puro — Length e offsets não quebram.
      if (codigo >= 32 && codigo <= 126) return caractere;
      if (codigo <= 255) return `\\${codigo.toString(8).padStart(3, "0")}`;
      return "-";
    })
    .join("");
}

function quebrarLinhasPdf(
  texto: string,
  largura: number,
  tamanho: number,
  negrito = false,
): string[] {
  const maximo = Math.max(
    8,
    Math.floor(largura / (tamanho * (negrito ? 0.54 : 0.5))),
  );
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    if (atual && atual.length + 1 + palavra.length > maximo) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = atual ? `${atual} ${palavra}` : palavra;
    }
  }
  if (atual) linhas.push(atual);
  return linhas.length ? linhas : [""];
}

function gerarPdfRelatorio(relatorio: Relatorio): string {
  const larguraPagina = 560;
  const margem = 42;
  const larguraUtil = larguraPagina - margem * 2;
  const tinta = "0.09 0.09 0.11";
  const suave = "0.38 0.38 0.42";
  const azul = "0 0.44 0.95";
  const fundoLeve = "0.96 0.96 0.97";
  const linhaGrade = "0.85 0.85 0.88";

  const alturaBloco = (bloco: Bloco): number => {
    const [tipo] = bloco;
    if (tipo === "capa") {
      return (
        16 +
        quebrarLinhasPdf(bloco[2], larguraUtil, 27, true).length * 32 +
        6 +
        quebrarLinhasPdf(bloco[3], larguraUtil, 12.5).length * 17 +
        22
      );
    }
    if (tipo === "metricas") return 66;
    if (tipo === "h2") return 30;
    if (tipo === "p")
      return quebrarLinhasPdf(bloco[1], larguraUtil, 10.5).length * 15 + 10;
    if (tipo === "lista") {
      return (
        bloco[1].reduce(
          (soma, item) =>
            soma +
            quebrarLinhasPdf(item, larguraUtil - 16, 10.5).length * 15 +
            4,
          0,
        ) + 8
      );
    }
    if (tipo === "nota")
      return quebrarLinhasPdf(bloco[1], larguraUtil - 24, 10).length * 14 + 26;
    if (tipo === "tabela") {
      const [, , linhas, larguras] = bloco;
      return (
        24 +
        linhas.reduce((soma, linha) => {
          const maior = Math.max(
            ...linha.map(
              (celula, indice) =>
                quebrarLinhasPdf(celula, larguras[indice] - 16, 9.5).length,
            ),
          );
          return soma + maior * 13 + 11;
        }, 0) +
        10
      );
    }
    return 0;
  };

  const conteudos = relatorio.paginas.map((blocos, indicePagina) => {
    const alturaPagina =
      40 + blocos.reduce((soma, bloco) => soma + alturaBloco(bloco), 0) + 36;
    const ops: string[] = [];
    const texto = (
      x: number,
      y: number,
      fonte: string,
      tamanho: number,
      cor: string,
      conteudo: string,
    ) =>
      ops.push(
        `BT /${fonte} ${tamanho} Tf ${cor} rg ${x.toFixed(1)} ${y.toFixed(1)} Td (${escaparTextoPdf(conteudo)}) Tj ET`,
      );
    const retangulo = (
      x: number,
      y: number,
      largura: number,
      altura: number,
      cor: string,
    ) =>
      ops.push(
        `${cor} rg ${x.toFixed(1)} ${y.toFixed(1)} ${largura.toFixed(1)} ${altura.toFixed(1)} re f`,
      );
    let y = alturaPagina - 40; // topo do conteúdo

    for (const bloco of blocos) {
      const [tipo] = bloco;
      if (tipo === "capa") {
        texto(margem, y - 10, "F2", 9, azul, bloco[1]);
        y -= 16;
        for (const linha of quebrarLinhasPdf(bloco[2], larguraUtil, 27, true)) {
          y -= 32;
          texto(margem, y + 5, "F2", 27, tinta, linha);
        }
        y -= 6;
        for (const linha of quebrarLinhasPdf(bloco[3], larguraUtil, 12.5)) {
          y -= 17;
          texto(margem, y + 4, "F1", 12.5, suave, linha);
        }
        y -= 14;
        retangulo(margem, y, 54, 3, azul);
        y -= 8;
      } else if (tipo === "metricas") {
        const itens = bloco[1];
        const larguraCaixa =
          (larguraUtil - (itens.length - 1) * 10) / itens.length;
        itens.forEach(([valor, rotulo], indice) => {
          const x = margem + indice * (larguraCaixa + 10);
          retangulo(x, y - 52, larguraCaixa, 52, fundoLeve);
          texto(x + 12, y - 27, "F2", 19, azul, valor);
          quebrarLinhasPdf(rotulo, larguraCaixa - 20, 8.5)
            .slice(0, 2)
            .forEach((linha, indiceLinha) =>
              texto(x + 12, y - 41 - indiceLinha * 10, "F1", 8.5, suave, linha),
            );
        });
        y -= 66;
      } else if (tipo === "h2") {
        retangulo(margem, y - 19, 4, 17, azul);
        texto(margem + 12, y - 16, "F2", 15.5, tinta, bloco[1]);
        y -= 30;
      } else if (tipo === "p") {
        for (const linha of quebrarLinhasPdf(bloco[1], larguraUtil, 10.5)) {
          y -= 15;
          texto(margem, y + 4, "F1", 10.5, tinta, linha);
        }
        y -= 10;
      } else if (tipo === "lista") {
        for (const item of bloco[1]) {
          const linhas = quebrarLinhasPdf(item, larguraUtil - 16, 10.5);
          linhas.forEach((linha, indiceLinha) => {
            y -= 15;
            if (indiceLinha === 0)
              texto(margem + 2, y + 4, "F2", 10.5, azul, "•");
            texto(margem + 16, y + 4, "F1", 10.5, tinta, linha);
          });
          y -= 4;
        }
        y -= 8;
      } else if (tipo === "nota") {
        const linhas = quebrarLinhasPdf(bloco[1], larguraUtil - 24, 10);
        const altura = linhas.length * 14 + 18;
        retangulo(margem, y - altura, larguraUtil, altura, "0.93 0.96 1");
        retangulo(margem, y - altura, 4, altura, azul);
        linhas.forEach((linha, indiceLinha) =>
          texto(margem + 14, y - 16 - indiceLinha * 14, "F3", 10, tinta, linha),
        );
        y -= altura + 8;
      } else if (tipo === "tabela") {
        const [, cabecalho, linhas, larguras] = bloco;
        retangulo(margem, y - 24, larguraUtil, 24, tinta);
        let x = margem;
        cabecalho.forEach((celula, indice) => {
          texto(x + 8, y - 16, "F2", 9, "1 1 1", celula);
          x += larguras[indice];
        });
        y -= 24;
        linhas.forEach((linha, indiceLinha) => {
          const celulas = linha.map((celula, indice) =>
            quebrarLinhasPdf(celula, larguras[indice] - 16, 9.5),
          );
          const alturaLinha =
            Math.max(...celulas.map((c) => c.length)) * 13 + 11;
          if (indiceLinha % 2 === 1)
            retangulo(
              margem,
              y - alturaLinha,
              larguraUtil,
              alturaLinha,
              fundoLeve,
            );
          let xCelula = margem;
          celulas.forEach((linhasCelula, indice) => {
            linhasCelula.forEach((linhaTexto, indiceTexto) =>
              texto(
                xCelula + 8,
                y - 16 - indiceTexto * 13,
                indice === 0 ? "F2" : "F1",
                9.5,
                tinta,
                linhaTexto,
              ),
            );
            xCelula += larguras[indice];
          });
          y -= alturaLinha;
          retangulo(margem, y, larguraUtil, 0.7, linhaGrade);
        });
        y -= 10;
      }
    }

    // Rodapé com paginação.
    retangulo(margem, 30, larguraUtil, 0.7, linhaGrade);
    texto(margem, 18, "F1", 8.5, suave, relatorio.rodape);
    const paginacao = `${indicePagina + 1} / ${relatorio.paginas.length}`;
    texto(
      larguraPagina - margem - paginacao.length * 4.6,
      18,
      "F1",
      8.5,
      suave,
      paginacao,
    );
    return { altura: Math.ceil(alturaPagina), conteudo: ops.join("\n") };
  });

  const totalPaginas = conteudos.length;
  const fonteBase = 3 + totalPaginas * 2;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${conteudos.map((_, indice) => `${3 + indice * 2} 0 R`).join(" ")}] /Count ${totalPaginas} >>`,
  ];
  conteudos.forEach(({ altura, conteudo }, indice) => {
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${larguraPagina} ${altura}] /Contents ${4 + indice * 2} 0 R /Resources << /Font << /F1 ${fonteBase} 0 R /F2 ${fonteBase + 1} 0 R /F3 ${fonteBase + 2} 0 R >> >> >>`,
      `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    );
  });
  objetos.push(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>",
  );
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objetos.forEach((objeto, indice) => {
    offsets.push(pdf.length);
    pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets)
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return pdf;
}

// Câmera do PDF, igual à do grafo: o viewport (.pdf-corpo) tem
// altura fixa e quem amplia é o conteúdo dentro dele. zoom 1 =
// página inteira cabendo no viewport; x/y = canto da página em
// px dentro do viewport (null = centrada/no topo). O canvas é
// posicionado por transform, então zoom/pan nunca mudam o
// tamanho do card — era esse o bug do zoom antigo, que
// redesenhava o canvas maior e o card crescia junto.
interface VistaPdf {
  zoom: number;
  x: number | null;
  y: number | null;
}

const PDF_ZOOM_MIN = 0.6;
const PDF_ZOOM_MAX = 4;
const PDF_MARGEM = 26; // respiro em volta da página no zoom 1

type AvisoPdf =
  { tipo: "inicial" | "pronto" } | { tipo: "erro"; mensagem: string };

export function Pdf() {
  const idioma = useLab((s) => s.idioma);
  const corpoRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoomMaisRef = useRef<HTMLButtonElement>(null);
  const zoomMenosRef = useRef<HTMLButtonElement>(null);
  const documentoRef = useRef<PDFDocumentProxy | null>(null);
  const cargaRef = useRef<PDFDocumentLoadingTask | null>(null);
  const paginaRef = useRef(useLab.getState().pdf.pagina);
  const vistaRef = useRef<VistaPdf>({
    zoom: useLab.getState().pdf.escala,
    x: useLab.getState().pdf.x,
    y: useLab.getState().pdf.y,
  });
  const tamanhoRef = useRef<{ largura: number; altura: number } | null>(null);
  const geracaoRef = useRef(0);
  const controlesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const renderizandoRef = useRef(false);
  const renderPendenteRef = useRef(false);
  const renderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tarefaRef = useRef<RenderTask | null>(null);
  const ponteirosRef = useRef(new Map<number, { x: number; y: number }>());
  const arrastoRef = useRef<{
    id: number;
    x: number;
    y: number;
    vistaX: number | null;
    vistaY: number | null;
    tipo: string;
    moveu: boolean;
  } | null>(null);
  const pinchRef = useRef<{
    distancia: number;
    vista: VistaPdf;
    centro: { x: number; y: number };
  } | null>(null);
  const [pagina, setPagina] = useState(paginaRef.current);
  const [total, setTotal] = useState<number | null>(null);
  const [aviso, setAviso] = useState<AvisoPdf>({ tipo: "inicial" });

  // Quanto a página precisa encolher pra caber inteira no viewport
  // (com a margem dos dois lados). null = sem página ou aba
  // escondida (viewport sem tamanho): não mexe na câmera.
  function ajustePdf() {
    const corpo = corpoRef.current;
    const tamanho = tamanhoRef.current;
    if (!corpo || !tamanho) return null;
    const largura = corpo.clientWidth;
    const altura = corpo.clientHeight;
    if (!largura || !altura) return null;
    return {
      largura,
      altura,
      ajuste: Math.min(
        (largura - PDF_MARGEM * 2) / tamanho.largura,
        (altura - PDF_MARGEM * 2) / tamanho.altura,
      ),
    };
  }

  // Pan limitado: página menor que o viewport fica centrada;
  // maior, o canto anda só até a margem oposta — dá pra alcançar
  // tudo sem perder a página de vista.
  function limitarVistaPdf() {
    const medida = ajustePdf();
    const tamanho = tamanhoRef.current;
    if (!medida || !tamanho) return null;
    const vista = vistaRef.current;
    const exibidaLargura = tamanho.largura * medida.ajuste * vista.zoom;
    const exibidaAltura = tamanho.altura * medida.ajuste * vista.zoom;
    if (vista.x === null) {
      vista.x = (medida.largura - exibidaLargura) / 2;
    }
    if (vista.y === null) {
      vista.y =
        exibidaAltura + PDF_MARGEM * 2 <= medida.altura
          ? (medida.altura - exibidaAltura) / 2
          : PDF_MARGEM;
    }
    vista.x =
      exibidaLargura + PDF_MARGEM * 2 <= medida.largura
        ? (medida.largura - exibidaLargura) / 2
        : Math.min(
            PDF_MARGEM,
            Math.max(medida.largura - exibidaLargura - PDF_MARGEM, vista.x),
          );
    vista.y =
      exibidaAltura + PDF_MARGEM * 2 <= medida.altura
        ? (medida.altura - exibidaAltura) / 2
        : Math.min(
            PDF_MARGEM,
            Math.max(medida.altura - exibidaAltura - PDF_MARGEM, vista.y),
          );
    return medida;
  }

  function aplicarVistaPdf() {
    const medida = limitarVistaPdf();
    const tamanho = tamanhoRef.current;
    const canvas = canvasRef.current;
    if (!medida || !tamanho || !canvas) return;
    const vista = vistaRef.current;
    canvas.style.width = `${tamanho.largura * medida.ajuste}px`;
    canvas.style.height = `${tamanho.altura * medida.ajuste}px`;
    canvas.style.transform = `translate(${vista.x}px, ${vista.y}px) scale(${vista.zoom})`;
    if (zoomMaisRef.current) {
      zoomMaisRef.current.disabled = vista.zoom >= PDF_ZOOM_MAX;
    }
    if (zoomMenosRef.current) {
      zoomMenosRef.current.disabled = vista.zoom <= PDF_ZOOM_MIN;
    }
  }

  function salvarVistaPdf() {
    useLab.getState().set({
      pdf: {
        pagina: paginaRef.current,
        escala: vistaRef.current.zoom,
        x: vistaRef.current.x,
        y: vistaRef.current.y,
      },
    });
  }

  // Controles flutuantes estilo player de vídeo: aparecem ao passar
  // o mouse, tocar ou focar pelo teclado, e somem depois de um
  // tempo parado. Enquanto o mouse está sobre os controles ou o
  // foco está neles, eles não somem.
  function mostrarControlesPdf({ agendar = true } = {}) {
    const corpo = corpoRef.current;
    if (!corpo) return;
    corpo.classList.add("controles-visiveis");
    if (controlesTimerRef.current) clearTimeout(controlesTimerRef.current);
    if (!agendar) return;
    controlesTimerRef.current = setTimeout(() => {
      const sobreControles = corpo.querySelector(".pdf-controles:hover");
      if (!sobreControles && !corpo.matches(":focus-within")) {
        corpo.classList.remove("controles-visiveis");
      }
    }, 2600);
  }

  function esconderControlesPdf() {
    if (controlesTimerRef.current) clearTimeout(controlesTimerRef.current);
    corpoRef.current?.classList.remove("controles-visiveis");
  }

  function agendarRenderPdf() {
    if (renderTimerRef.current) clearTimeout(renderTimerRef.current);
    renderTimerRef.current = setTimeout(
      () => void desenharPdf(geracaoRef.current),
      180,
    );
  }

  // Zoom ancorado num ponto do viewport (cursor, centro do pinch
  // ou centro da tela nos botões): o ponto da página sob a âncora
  // fica parado, igual ao zoom do grafo. O transform responde na
  // hora; o redesenho em resolução maior vem depois, com debounce.
  function zoomPdf(fator: number, px?: number, py?: number) {
    const medida = limitarVistaPdf();
    if (!medida) return;
    const vista = vistaRef.current;
    const ancoraX = px ?? medida.largura / 2;
    const ancoraY = py ?? medida.altura / 2;
    const novoZoom = Math.min(
      PDF_ZOOM_MAX,
      Math.max(PDF_ZOOM_MIN, vista.zoom * fator),
    );
    if (novoZoom === vista.zoom) return;
    const razao = novoZoom / vista.zoom;
    vistaRef.current = {
      zoom: novoZoom,
      x: ancoraX - (ancoraX - (vista.x ?? 0)) * razao,
      y: ancoraY - (ancoraY - (vista.y ?? 0)) * razao,
    };
    aplicarVistaPdf();
    salvarVistaPdf();
    mostrarControlesPdf();
    agendarRenderPdf();
  }

  async function desenharPdf(geracao: number): Promise<boolean> {
    const documento = documentoRef.current;
    if (!documento) return false;
    // Um render por vez: zoom/pan durante o desenho só marca
    // pendente e o redesenho sai logo depois, na câmera atual.
    if (renderizandoRef.current) {
      renderPendenteRef.current = true;
      return true;
    }
    renderizandoRef.current = true;
    try {
      const paginaDoc = await documento.getPage(paginaRef.current);
      if (geracao !== geracaoRef.current) return false;
      const base = paginaDoc.getViewport({ scale: 1 });
      tamanhoRef.current = { largura: base.width, altura: base.height };
      aplicarVistaPdf();
      // Bitmap na resolução do que está na tela (encaixe × zoom ×
      // DPR): o transform amplia o CSS, o desenho acompanha pra
      // não borrar. Quem define o tamanho exibido é o transform,
      // nunca o canvas — o card não cresce com o zoom.
      const medida = ajustePdf();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const escalaRender = Math.min(
        6,
        (medida ? medida.ajuste : 1) * Math.max(1, vistaRef.current.zoom) * dpr,
      );
      const viewport = paginaDoc.getViewport({ scale: escalaRender });
      const canvas = canvasRef.current;
      if (!canvas) return false;
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const tarefa = paginaDoc.render({ canvas, viewport });
      tarefaRef.current = tarefa;
      await tarefa.promise;
      if (geracao !== geracaoRef.current) return false;
      setPagina(paginaRef.current);
      setTotal(documento.numPages);
      return true;
    } catch (erro) {
      if (geracao !== geracaoRef.current) return false;
      setAviso({
        tipo: "erro",
        mensagem: erro instanceof Error ? erro.message : String(erro),
      });
      return false;
    } finally {
      renderizandoRef.current = false;
      tarefaRef.current = null;
      if (renderPendenteRef.current) {
        renderPendenteRef.current = false;
        if (corpoRef.current) void desenharPdf(geracaoRef.current);
      }
    }
  }

  async function carregarPdf(
    pdfjs: typeof import("pdfjs-dist"),
    idiomaAtual: Idioma,
  ) {
    const geracao = ++geracaoRef.current;
    try {
      const bytes = new TextEncoder().encode(
        gerarPdfRelatorio(relatorioPdf[idiomaAtual]),
      );
      const carga = pdfjs.getDocument({ data: bytes });
      const documento = await carga.promise;
      if (geracao !== geracaoRef.current) {
        void carga.destroy();
        return;
      }
      if (cargaRef.current && cargaRef.current !== carga) {
        void cargaRef.current.destroy();
      }
      cargaRef.current = carga;
      documentoRef.current = documento;
      const salvo = useLab.getState().pdf;
      paginaRef.current = Math.min(
        Math.max(1, salvo.pagina),
        documento.numPages,
      );
      vistaRef.current = { zoom: salvo.escala, x: salvo.x, y: salvo.y };
      const desenhou = await desenharPdf(geracao);
      if (!desenhou || geracao !== geracaoRef.current) return;
      setAviso({ tipo: "pronto" });
      // Página na tela: controles aparecem uma vez pra serem
      // descobertos e somem sozinhos, como num player.
      mostrarControlesPdf();
    } catch (erro) {
      if (geracao !== geracaoRef.current) return;
      setAviso({
        tipo: "erro",
        mensagem: erro instanceof Error ? erro.message : String(erro),
      });
    }
  }

  // Trocar de página mantém o zoom e volta o pan pro começo da
  // página (centrada/no topo); zoom dos botões ancora no centro
  // do viewport, como a roda ancora no cursor.
  function trocarPaginaPdf(novaPagina: number) {
    if (!documentoRef.current || novaPagina === paginaRef.current) return;
    paginaRef.current = novaPagina;
    vistaRef.current.x = null;
    vistaRef.current.y = null;
    salvarVistaPdf();
    mostrarControlesPdf();
    void desenharPdf(geracaoRef.current);
  }

  // Gestos do viewport: arrastar (pan), pinch, roda (zoom no
  // cursor), toque alternando os controles e foco de teclado.
  useEffect(() => {
    const corpo = corpoRef.current;
    if (!corpo) return;
    const ponteiros = ponteirosRef.current;

    const aoMover = (evento: PointerEvent) => {
      if (evento.pointerType !== "touch") mostrarControlesPdf();
      if (!ponteiros.has(evento.pointerId)) return;
      ponteiros.set(evento.pointerId, {
        x: evento.clientX,
        y: evento.clientY,
      });
      const caixa = corpo.getBoundingClientRect();
      const pinch = pinchRef.current;
      if (pinch && ponteiros.size === 2) {
        const [a, b] = [...ponteiros.values()] as [
          { x: number; y: number },
          { x: number; y: number },
        ];
        const distancia = Math.hypot(a.x - b.x, a.y - b.y);
        const centro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const novoZoom = Math.min(
          PDF_ZOOM_MAX,
          Math.max(
            PDF_ZOOM_MIN,
            pinch.vista.zoom * (distancia / Math.max(1, pinch.distancia)),
          ),
        );
        const razao = novoZoom / pinch.vista.zoom;
        const ancoraX = pinch.centro.x - caixa.left;
        const ancoraY = pinch.centro.y - caixa.top;
        vistaRef.current = {
          zoom: novoZoom,
          x:
            ancoraX -
            (ancoraX - (pinch.vista.x ?? 0)) * razao +
            (centro.x - pinch.centro.x),
          y:
            ancoraY -
            (ancoraY - (pinch.vista.y ?? 0)) * razao +
            (centro.y - pinch.centro.y),
        };
        aplicarVistaPdf();
        mostrarControlesPdf();
        agendarRenderPdf();
        return;
      }
      const arrasto = arrastoRef.current;
      if (!arrasto || arrasto.id !== evento.pointerId) return;
      const dx = evento.clientX - arrasto.x;
      const dy = evento.clientY - arrasto.y;
      if (!arrasto.moveu && Math.hypot(dx, dy) <= 4) return;
      arrasto.moveu = true;
      corpo.classList.add("arrastando");
      vistaRef.current.x = (arrasto.vistaX ?? 0) + dx;
      vistaRef.current.y = (arrasto.vistaY ?? 0) + dy;
      aplicarVistaPdf();
    };
    const aoSair = (evento: PointerEvent) => {
      if (evento.pointerType === "touch") return;
      if (!corpo.matches(":focus-within")) esconderControlesPdf();
    };
    const aoPressionar = (evento: PointerEvent) => {
      if ((evento.target as Element).closest(".pdf-controles")) {
        mostrarControlesPdf();
        return;
      }
      if (evento.pointerType !== "touch") mostrarControlesPdf();
      aplicarVistaPdf(); // garante x/y concretos antes de arrastar
      corpo.setPointerCapture?.(evento.pointerId);
      ponteiros.set(evento.pointerId, {
        x: evento.clientX,
        y: evento.clientY,
      });
      if (ponteiros.size === 2) {
        const [a, b] = [...ponteiros.values()] as [
          { x: number; y: number },
          { x: number; y: number },
        ];
        pinchRef.current = {
          distancia: Math.hypot(a.x - b.x, a.y - b.y),
          vista: { ...vistaRef.current },
          centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        };
        arrastoRef.current = null;
        corpo.classList.remove("arrastando");
        return;
      }
      arrastoRef.current = {
        id: evento.pointerId,
        x: evento.clientX,
        y: evento.clientY,
        vistaX: vistaRef.current.x,
        vistaY: vistaRef.current.y,
        tipo: evento.pointerType,
        moveu: false,
      };
    };
    const aoSoltar = (evento: PointerEvent) => {
      const eraPinch = Boolean(pinchRef.current);
      ponteiros.delete(evento.pointerId);
      if (ponteiros.size < 2) pinchRef.current = null;
      corpo.classList.remove("arrastando");
      if (eraPinch) {
        salvarVistaPdf();
        arrastoRef.current = null;
        return;
      }
      const arrasto = arrastoRef.current;
      if (!arrasto || arrasto.id !== evento.pointerId) return;
      arrastoRef.current = null;
      if (arrasto.moveu) {
        salvarVistaPdf();
      } else if (arrasto.tipo === "touch") {
        // Toque sem arrastar alterna os controles, como num
        // player: um toque mostra, outro esconde.
        if (corpo.classList.contains("controles-visiveis")) {
          esconderControlesPdf();
        } else {
          mostrarControlesPdf();
        }
      }
    };
    // Roda do mouse dá zoom dentro do viewport, ancorado no
    // cursor — mesmo gesto (e mesma sensibilidade) do grafo.
    const aoRolar = (evento: WheelEvent) => {
      if (!documentoRef.current) return;
      evento.preventDefault();
      const caixa = corpo.getBoundingClientRect();
      const delta = evento.deltaMode === 1 ? evento.deltaY * 16 : evento.deltaY;
      zoomPdf(
        Math.exp(-delta * 0.0015),
        evento.clientX - caixa.left,
        evento.clientY - caixa.top,
      );
    };
    const aoFocar = () => mostrarControlesPdf({ agendar: false });
    const aoDesfocar = (evento: FocusEvent) => {
      if (!corpo.contains(evento.relatedTarget as Node | null)) {
        mostrarControlesPdf();
      }
    };
    corpo.addEventListener("pointermove", aoMover);
    corpo.addEventListener("pointerleave", aoSair);
    corpo.addEventListener("pointerdown", aoPressionar);
    corpo.addEventListener("pointerup", aoSoltar);
    corpo.addEventListener("pointercancel", aoSoltar);
    corpo.addEventListener("wheel", aoRolar, { passive: false });
    corpo.addEventListener("focusin", aoFocar);
    corpo.addEventListener("focusout", aoDesfocar);
    // Viewport mudou de tamanho (janela, aba reaberta): a página
    // se reajusta ao novo encaixe e redesenha na resolução certa,
    // sem perder zoom/pan salvos.
    const observador =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => {
            if (!documentoRef.current) return;
            aplicarVistaPdf();
            agendarRenderPdf();
          })
        : null;
    observador?.observe(corpo);
    return () => {
      corpo.removeEventListener("pointermove", aoMover);
      corpo.removeEventListener("pointerleave", aoSair);
      corpo.removeEventListener("pointerdown", aoPressionar);
      corpo.removeEventListener("pointerup", aoSoltar);
      corpo.removeEventListener("pointercancel", aoSoltar);
      corpo.removeEventListener("wheel", aoRolar);
      corpo.removeEventListener("focusin", aoFocar);
      corpo.removeEventListener("focusout", aoDesfocar);
      observador?.disconnect();
      if (controlesTimerRef.current) clearTimeout(controlesTimerRef.current);
      if (renderTimerRef.current) clearTimeout(renderTimerRef.current);
      geracaoRef.current += 1;
      tarefaRef.current?.cancel();
      void cargaRef.current?.destroy();
      cargaRef.current = null;
      documentoRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Abrir a aba carrega o relatório; trocar PT/EN regenera no
  // idioma novo, mantendo página e zoom salvos.
  useEffect(() => {
    mostrarControlesPdf();
    let vivo = true;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        if (!vivo) return;
        await carregarPdf(pdfjs, idioma);
      } catch (erro) {
        if (!vivo) return;
        setAviso({
          tipo: "erro",
          mensagem: erro instanceof Error ? erro.message : String(erro),
        });
      }
    })();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idioma]);

  const textoAviso =
    aviso.tipo === "erro"
      ? idioma === "en"
        ? `PDF failed to load (network/CDN): ${aviso.mensagem}`
        : `PDF não carregou (rede/CDN): ${aviso.mensagem}`
      : t(
          idioma,
          aviso.tipo === "pronto"
            ? "Relatório técnico do briefingjs renderizado com pdfjs. Arraste pra navegar; a roda do mouse dá zoom dentro da página."
            : "Relatório técnico do briefingjs em PDF via pdfjs. Arraste pra navegar; a roda do mouse dá zoom dentro da página.",
        );

  return (
    <div className="tab-painel pg-janela" data-painel="pdf">
      <div className="pg-topo">
        <span className="pg-titulo">
          {t(idioma, "~/brunosrz/playground/relatorio-briefingjs.pdf")}
        </span>
        <span className="pg-meta">pdfjs</span>
      </div>
      <div className="pdf-corpo" ref={corpoRef}>
        <canvas
          ref={canvasRef}
          id="pdf-canvas"
          aria-label={t(idioma, "Relatório técnico do briefingjs em PDF")}
        />
        <div className="pdf-controles">
          <button
            id="pdf-anterior"
            disabled={total !== null && pagina <= 1}
            onClick={() => trocarPaginaPdf(Math.max(1, paginaRef.current - 1))}
          >
            {t(idioma, "Anterior")}
          </button>
          <span id="pdf-pagina">
            {total === null
              ? t(idioma, "Página 1")
              : idioma === "en"
                ? `Page ${pagina} of ${total}`
                : `Página ${pagina} de ${total}`}
          </span>
          <button
            id="pdf-proxima"
            disabled={total !== null && pagina >= total}
            onClick={() =>
              trocarPaginaPdf(
                Math.min(
                  documentoRef.current?.numPages ?? paginaRef.current,
                  paginaRef.current + 1,
                ),
              )
            }
          >
            {t(idioma, "Próxima")}
          </button>
          <button
            id="pdf-zoom-menos"
            ref={zoomMenosRef}
            onClick={() => zoomPdf(1 / 1.25)}
          >
            Zoom −
          </button>
          <button
            id="pdf-zoom-mais"
            ref={zoomMaisRef}
            onClick={() => zoomPdf(1.25)}
          >
            Zoom +
          </button>
        </div>
      </div>
      <p className="dica pg-status" id="pdf-aviso">
        {textoAviso}
      </p>
    </div>
  );
}
