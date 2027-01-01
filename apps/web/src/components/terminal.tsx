import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";
import { projetos, t } from "../data";
import { useLab, type EstadoTerminal, type Idioma } from "../store";
import { temaTerminal } from "./tema-terminal";

// Terminal interativo portado fiel do lab/html (main.js, seção
// "playground: terminal xterm"): edição de linha com cursor,
// histórico, Tab, modo JS inspetor, matemática com mathjs do
// pacote + parser próprio de reserva, programação básica
// interpretada e comandos do shell. Só monta com a aba ativa
// (Radix desmonta): inicializa no useEffect, dispose no cleanup,
// e transcrição/histórico/rascunho/programa/input pendente vêm
// da store — trocar de aba e voltar (ou recarregar) devolve o
// terminal como estava.

interface Complexo {
  [chave: string]: number;
  re: number;
  im: number;
}

interface ParamProg {
  nome: string;
  padrao: NoProg | null;
}

interface AmbienteProg {
  vars: Record<string, ValorProg>;
  constantes: Set<string>;
  pai: AmbienteProg | null;
}

interface FuncaoProg {
  __progFuncao: true;
  nome: string | null;
  params: ParamProg[];
  corpo: NoProg[];
  env: AmbienteProg;
  fonte: string | null;
}

interface EmbutidaProg {
  __embutida: string;
}

type ValorProg =
  | number
  | string
  | boolean
  | null
  | undefined
  | ValorProg[]
  | FuncaoProg
  | EmbutidaProg
  | { [chave: string]: ValorProg };

interface TokenProg {
  tipo: string;
  valor: string | number;
  inicio: number;
  fim: number;
}

type NoProg =
  | { tipo: "se"; condicao: NoProg; entao: NoProg[]; senao: NoProg[] | null }
  | {
      tipo: "paraJs";
      inicio: NoProg | null;
      condicao: NoProg;
      passo: NoProg | null;
      corpo: NoProg[];
    }
  | { tipo: "paraCada"; variavel: string; iteravel: NoProg; corpo: NoProg[] }
  | {
      tipo: "paraContagem";
      variavel: string;
      de: NoProg;
      ate: NoProg;
      passo: NoProg | null;
      corpo: NoProg[];
    }
  | {
      tipo: "declaracao";
      constante: boolean;
      itens: { nome: string; valor: NoProg }[];
    }
  | { tipo: "enquanto"; condicao: NoProg; corpo: NoProg[] }
  | {
      tipo: "funcao";
      nome: string;
      params: ParamProg[];
      corpo: NoProg[];
      fonte: string;
    }
  | { tipo: "retorno"; valor: NoProg }
  | { tipo: "pare" }
  | { tipo: "continue" }
  | { tipo: "expressao"; expr: NoProg }
  | {
      tipo: "atribuicao";
      alvo: Extract<NoProg, { tipo: "nome" | "indice" | "propriedade" }>;
      op: string;
      valor: NoProg;
    }
  | { tipo: "binario"; op: string; esq: NoProg; dir: NoProg }
  | { tipo: "unario"; op: string; valor: NoProg }
  | { tipo: "incremento"; nome: string; delta: number }
  | { tipo: "chamada"; funcao: NoProg; args: NoProg[] }
  | { tipo: "fatia"; objeto: NoProg; de: NoProg | null; ate: NoProg | null }
  | { tipo: "indice"; objeto: NoProg; indice: NoProg }
  | { tipo: "propriedade"; objeto: NoProg; nome: string }
  | { tipo: "numero"; valor: number }
  | { tipo: "texto"; valor: string }
  | { tipo: "ftexto"; valor: string }
  | { tipo: "lista"; itens: NoProg[] }
  | { tipo: "objeto"; itens: { chave: string; valor: NoProg }[] }
  | { tipo: "grupo"; valor: NoProg }
  | { tipo: "bool"; valor: boolean }
  | { tipo: "nulo" }
  | {
      tipo: "funcaoExpr";
      nome: string | null;
      params: ParamProg[];
      corpo: NoProg[];
    }
  | { tipo: "nome"; nome: string };

interface CtxProg {
  saida: string[];
  passos: number;
  profundidade: number;
}

interface SinalProg {
  __sinal?: string;
  valor?: ValorProg;
}

interface ErroProg extends Error {
  saidaParcial?: string;
}

interface Comando {
  alias?: string[];
  comArgumento?: boolean;
  run: (args: string) => string | null;
}

export function Terminal() {
  const idioma = useLab((s) => s.idioma);
  const caixaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const caixa = caixaRef.current;
    if (!caixa) return;
    let cancelado = false;
    let limpeza: (() => void) | null = null;

    const iniciar = async () => {
      // mathjs do pacote, preguiçoso: até carregar (ou se falhar),
      // o parser próprio de reserva dá conta da matemática.
      let math: typeof import("mathjs") | null = null;
      void import("mathjs")
        .then((m) => {
          math = m;
        })
        .catch(() => {
          /* segue só com o parser próprio */
        });
      // Sem a fonte carregada o xterm mede a célula com a fonte de
      // reserva e as letras saem grudadas; espera a JetBrains Mono.
      try {
        await document.fonts.load('13.5px "JetBrains Mono"');
      } catch {
        /* segue com a stack de reserva */
      }
      // xterm dos pacotes, import dinâmico: no SSR ele quebraria
      // (window), e a aba só monta no navegador mesmo.
      const { Terminal: XTerm } = await import("@xterm/xterm");
      const { FitAddon } = await import("@xterm/addon-fit");
      if (cancelado) return;
      const term = new XTerm({
        convertEol: true,
        allowTransparency: true,
        fontFamily:
          '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 13.5,
        fontWeight: 400,
        fontWeightBold: 700,
        lineHeight: 1.5,
        letterSpacing: 0,
        cursorBlink: true,
        cursorStyle: "block",
        scrollback: 500,
        theme: temaTerminal,
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(caixa);
      fit.fit();
      const observador = new ResizeObserver(() => fit.fit());
      observador.observe(caixa);
      // Restaurar a aba no reload não rouba o foco (nem rola a
      // página); clicar na aba, sim.
      if (navigator.userActivation?.hasBeenActive) term.focus();

      // Espelho local do estado do terminal: o código portado muta
      // e chama salvarEstado() como no html; aqui salvar é gravar
      // na store (persistida), e o cleanup faz o flush final.
      const terminalLocal: EstadoTerminal = structuredClone(
        useLab.getState().terminal,
      );
      let salvarTimer: ReturnType<typeof setTimeout> | null = null;
      const salvarEstado = () => {
        if (salvarTimer) {
          clearTimeout(salvarTimer);
          salvarTimer = null;
        }
        useLab.getState().set({ terminal: structuredClone(terminalLocal) });
      };
      const salvarEstadoAgendado = () => {
        if (salvarTimer) clearTimeout(salvarTimer);
        salvarTimer = setTimeout(salvarEstado, 250);
      };
      const en = () => useLab.getState().idioma === "en";
      const aplicarTema = (novo: "claro" | "escuro") => {
        useLab.getState().set({ tema: novo });
        document.documentElement.dataset.tema = novo;
      };
      limpeza = () => {
        salvarEstado();
        observador.disconnect();
        term.dispose();
      };

      // Cores ANSI na paleta do site, compartilhadas pelos comandos.
      const cor: Record<string, (s: string) => string> = {
        cinza: (s: string) => `\x1b[38;2;161;161;170m${s}\x1b[0m`,
        azul: (s: string) => `\x1b[38;2;112;186;255m${s}\x1b[0m`,
        verde: (s: string) => `\x1b[38;2;119;214;162m${s}\x1b[0m`,
        ambar: (s: string) => `\x1b[38;2;251;191;36m${s}\x1b[0m`,
        vermelho: (s: string) => `\x1b[38;2;248;113;113m${s}\x1b[0m`,
      };
      // Histórico, transcrição e rascunho vêm do estado: recarregar
      // devolve o terminal como estava, setas inclusive.
      let linha = terminalLocal.rascunho;
      const historico = [...terminalLocal.historico];
      let indiceHistorico = -1;
      let rascunho = "";
      let modoJs = false;
      // input() esperando a próxima linha como resposta (programação
      // básica, mais abaixo); prompt vira "> " enquanto espera.
      let aguardandoInput: { pergunta: string; resto: string } | null = null;
      // Cursor dentro da linha (índice em pontos de código): setas
      // laterais movem, inserir/apagar acontece onde o cursor está,
      // não só no fim. Redesenhar reposiciona o cursor no lugar.
      let cursor = [...linha].length;
      const promptTexto = () =>
        aguardandoInput
          ? `${cor.ambar(">")} `
          : modoJs
            ? `${cor.ambar("js>")} `
            : `${cor.azul("brunosrz@lab")} ${cor.verde("$")} `;
      const prompt = () => {
        const resto = [...linha].length - cursor;
        term.write(
          `\r\n${promptTexto()}${linha}${resto > 0 ? `\x1b[${resto}D` : ""}`,
        );
      };
      const redesenhar = () => {
        const resto = [...linha].length - cursor;
        term.write(
          `\r\x1b[K${promptTexto()}${linha}${resto > 0 ? `\x1b[${resto}D` : ""}`,
        );
      };
      // Troca linha/cursor, persiste o rascunho e redesenha.
      const definirLinha = (nova: string, novoCursor = [...nova].length) => {
        linha = nova;
        cursor = Math.max(0, Math.min(novoCursor, [...linha].length));
        terminalLocal.rascunho = linha;
        salvarEstadoAgendado();
        redesenhar();
      };
      const registrar = (tipo: "cmd" | "out", v: string) => {
        terminalLocal.transcricao ??= [];
        terminalLocal.transcricao.push({ t: tipo, v });
        terminalLocal.transcricao = terminalLocal.transcricao.slice(-300);
        terminalLocal.historico = [...historico];
        terminalLocal.rascunho = linha;
        salvarEstado();
      };
      const imprimir = (texto: string) => {
        term.writeln(texto);
        registrar("out", texto);
      };
      // Saída que chega depois do prompt (Promise resolvida): escreve
      // por cima da linha atual e redesenha o prompt com o rascunho.
      const imprimirAssincrono = (texto: string) => {
        term.write(`\r\x1b[K${texto}\r\n`);
        registrar("out", texto);
        redesenhar();
      };
      const boasVindas = en()
        ? 'brunosrz lab terminal. Type help — or try print("hi") and 2+10.'
        : 'Terminal do laboratório brunosrz. Digite help — ou tente print("oi") e 2+10.';
      const boasVindasConhecidas = new Set([
        boasVindas,
        "brunosrz lab terminal. Type help.",
        "Terminal do laboratório brunosrz. Digite help.",
        "brunosrz lab terminal. Type help — or try js 2+2.",
        "Terminal do laboratório brunosrz. Digite help — ou tente js 2+2.",
        "brunosrz lab terminal. Type help — or try 2+10.",
        "Terminal do laboratório brunosrz. Digite help — ou tente 2+10.",
      ]);
      if (terminalLocal.transcricao === null) {
        terminalLocal.transcricao = [{ t: "out", v: boasVindas }];
        salvarEstado();
      }
      for (const entrada of terminalLocal.transcricao) {
        if (entrada.t === "cmd") {
          term.writeln(`${promptTexto()}${entrada.v}`);
        } else {
          term.writeln(
            boasVindasConhecidas.has(entrada.v)
              ? cor.cinza(entrada.v)
              : entrada.v,
          );
        }
      }
      prompt();
      term.scrollToBottom();

      // ---------- modo JS: inspetor no terminal ----------
      // Roda JavaScript de verdade no navegador, como o console do
      // inspetor: expressão devolve valor, console.log é capturado,
      // variável declarada sobrevive entre execuções e erro não quebra
      // o terminal. É a página do próprio visitante — mesmo poder (e
      // mesmo risco) do console que ele já tem no navegador.
      const formatarValor = (v: unknown, nivel = 0): string => {
        if (typeof v === "string") return nivel ? JSON.stringify(v) : `'${v}'`;
        if (v === null) return "null";
        if (v === undefined) return "undefined";
        if (typeof v === "bigint") return `${v}n`;
        if (typeof v === "number" || typeof v === "boolean") return String(v);
        if (typeof v === "symbol") return v.toString();
        if (typeof v === "function")
          return `[Function${(v as { name?: string }).name ? `: ${(v as { name?: string }).name}` : ""}]`;
        if (v instanceof Error) return `${v.name}: ${v.message}`;
        if (v instanceof Date) return v.toISOString();
        if (Array.isArray(v)) {
          if (nivel > 2) return "[...]";
          const itens = v
            .slice(0, 20)
            .map((item) => formatarValor(item, nivel + 1))
            .join(", ");
          return `[ ${itens}${v.length > 20 ? ", …" : ""} ]`;
        }
        if (typeof v === "object") {
          if (typeof (v as { then?: unknown }).then === "function")
            return "Promise { <pending> }";
          try {
            const json = JSON.stringify(v, null, nivel ? 0 : 2);
            if (json)
              return json.length > 800 ? `${json.slice(0, 800)}…` : json;
          } catch {
            /* objeto circular: cai na representação genérica */
          }
          return Object.prototype.toString.call(v);
        }
        return String(v);
      };
      const formatarLog = (args: unknown[]) =>
        args
          .map((a) => (typeof a === "string" ? a : formatarValor(a)))
          .join(" ");
      function rodarJs(codigo: string) {
        const linhas: string[] = [];
        const consoleFalso = {
          log: (...a: unknown[]) => {
            linhas.push(formatarLog(a));
          },
          info: (...a: unknown[]) => {
            linhas.push(formatarLog(a));
          },
          debug: (...a: unknown[]) => {
            linhas.push(cor.cinza(formatarLog(a)));
          },
          warn: (...a: unknown[]) => {
            linhas.push(cor.ambar(formatarLog(a)));
          },
          error: (...a: unknown[]) => {
            linhas.push(cor.vermelho(formatarLog(a)));
          },
          dir: (v: unknown) => {
            linhas.push(formatarValor(v));
          },
          table: (v: unknown) => {
            linhas.push(formatarValor(v));
          },
        };
        // let/const/var/function/class no nível de cima viram
        // atribuição: no inspetor a variável continua existindo na
        // próxima linha, e aqui também.
        const transformado = codigo
          .replace(
            /(^|[;\n])(\s*)(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=/g,
            "$1$2$3 =",
          )
          .replace(
            /(^|[;\n])(\s*)(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*(?=[;\n]|$)/g,
            "$1$2$3 = undefined",
          )
          .replace(
            /(^|[;\n])(\s*)function\s+([A-Za-z_$][\w$]*)\s*\(/g,
            "$1$2$3 = function $3(",
          )
          .replace(
            /(^|[;\n])(\s*)class\s+([A-Za-z_$][\w$]*)/g,
            "$1$2$3 = class $3",
          );
        try {
          // Função nova (modo sloppy) + eval direto: atribuição sem
          // declaração cai no escopo global e persiste, igual inspetor.
          // `projetos` entra como variável pronta pra brincar.
          const avaliar = new Function(
            "console",
            "projetos",
            "return eval(arguments[2]);",
          ) as (
            consoleFalso: unknown,
            projetos: unknown,
            codigo: string,
          ) => unknown;
          const resultado = avaliar(consoleFalso, projetos, transformado);
          if (
            resultado &&
            typeof resultado === "object" &&
            typeof (resultado as { then?: unknown }).then === "function"
          ) {
            (resultado as PromiseLike<unknown>).then(
              (v) => imprimirAssincrono(cor.cinza("← ") + formatarValor(v)),
              (e: unknown) =>
                imprimirAssincrono(cor.vermelho(`← ${formatarValor(e)}`)),
            );
          }
          linhas.push(cor.cinza("← ") + formatarValor(resultado));
        } catch (erro) {
          linhas.push(cor.vermelho(formatarValor(erro)));
        }
        return linhas.join("\n");
      }
      const textoAjudaJs = () =>
        en()
          ? [
              `${cor.azul("js <code>")}   run once: js 2+2 · js [1,2,3].map(x => x * x)`,
              `${cor.azul("js")}          enter JS mode (js> prompt), .exit leaves`,
              "Variables persist between runs: js let x = 21, then js x * 2",
              "console.log works and is captured. `projetos` comes ready:",
              "  js projetos.map(p => p.nome)",
              "Errors don't break the terminal — they print and life goes on.",
            ].join("\n")
          : [
              `${cor.azul("js <código>")} roda uma vez: js 2+2 · js [1,2,3].map(x => x * x)`,
              `${cor.azul("js")}          entra no modo JS (prompt js>), .exit sai`,
              "Variáveis persistem entre execuções: js let x = 21, depois js x * 2",
              "console.log funciona e é capturado. `projetos` já vem pronto:",
              "  js projetos.map(p => p.nome)",
              "Erro não quebra o terminal — imprime e segue o jogo.",
            ].join("\n");

      // Variáveis da programação básica (interpretador mais abaixo,
      // depois da matemática): restauradas do estado e sincronizadas
      // com o escopo da matemática — a = 5 vale pros dois lados.
      const variaveisProg: Record<string, ValorProg> = {
        ...(terminalLocal.programa.variaveis as Record<string, ValorProg>),
      };
      const constantesProg = new Set(terminalLocal.programa.constantes);

      // ---------- matemática direta ----------
      // Expressão digitada sem prefixo calcula: 2+10, sqrt(16),
      // log(100), 5!, regra de três e equação de segundo grau.
      // math.js do pacote, importado preguiçoso; se ele recusar
      // a sintaxe daqui), parser próprio dá conta do mesmo conjunto.
      // Convenções de escola: log é base 10 (ln é o natural) e
      // sin/cos/tan trabalham em graus — sin(30) = 0,5.
      const escopoMatematica: Record<string, number | Complexo> = {};
      for (const [nome, valor] of Object.entries(variaveisProg)) {
        if (typeof valor === "number") escopoMatematica[nome] = valor;
      }
      let ultimoResultado: number | Complexo | null = null;
      const paraRadianos = (x: number) => (x * Math.PI) / 180;
      const paraGraus = (x: number) => (x * 180) / Math.PI;
      const fatorial = (n: number) => {
        if (!Number.isInteger(n) || n < 0 || n > 170) {
          throw new Error(
            en()
              ? "factorial needs an integer between 0 and 170"
              : "fatorial precisa de inteiro entre 0 e 170",
          );
        }
        let resultado = 1;
        for (let i = 2; i <= n; i += 1) resultado *= i;
        return resultado;
      };
      const funcoesMatematica: Record<string, (...args: number[]) => number> = {
        sqrt: Math.sqrt,
        raiz: Math.sqrt,
        cbrt: Math.cbrt,
        log: (x: number, base = 10) => Math.log(x) / Math.log(base),
        ln: Math.log,
        log2: Math.log2,
        log10: Math.log10,
        sin: (x: number) => Math.sin(paraRadianos(x)),
        sen: (x: number) => Math.sin(paraRadianos(x)),
        cos: (x: number) => Math.cos(paraRadianos(x)),
        tan: (x: number) => Math.tan(paraRadianos(x)),
        tg: (x: number) => Math.tan(paraRadianos(x)),
        asin: (x: number) => paraGraus(Math.asin(x)),
        acos: (x: number) => paraGraus(Math.acos(x)),
        atan: (x: number) => paraGraus(Math.atan(x)),
        exp: Math.exp,
        abs: Math.abs,
        floor: Math.floor,
        ceil: Math.ceil,
        round: Math.round,
        min: Math.min,
        max: Math.max,
        fatorial,
        fat: fatorial,
      };
      const constantesMatematica: Record<string, number> = {
        pi: Math.PI,
        e: Math.E,
        tau: Math.PI * 2,
      };
      const formatarNumero = (n: number) => {
        if (Number.isNaN(n)) {
          throw new Error(
            en()
              ? "undefined result (domain)"
              : "resultado indefinido (domínio)",
          );
        }
        if (!Number.isFinite(n)) return n > 0 ? "∞" : "-∞";
        let v = Number(n.toPrecision(12));
        if (Object.is(v, -0)) v = 0;
        let texto =
          Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-9)
            ? v.toExponential(6).replace(/\.?0+e/, "e")
            : String(v);
        if (!en()) texto = texto.replace(".", ",");
        return texto;
      };
      const formatarResultado = (v: number | Complexo) => {
        if (typeof v === "number") return formatarNumero(v);
        if (v && typeof v === "object" && "re" in v && "im" in v) {
          if (!v.im) return formatarNumero(v.re);
          const sinal = v.im < 0 ? "-" : "+";
          const imaginario =
            Math.abs(v.im) === 1 ? "i" : `${formatarNumero(Math.abs(v.im))}i`;
          return v.re
            ? `${formatarNumero(v.re)} ${sinal} ${imaginario}`
            : `${v.im < 0 ? "-" : ""}${imaginario}`;
        }
        return String(v);
      };
      const erroMatematica = (erro: Error) =>
        cor.vermelho(
          en()
            ? `math: ${erro.message} — try help math`
            : `matemática: ${erro.message} — tenta help matematica`,
        );
      // x entre dois operandos é multiplicação: 2x10, 2 x 10,
      // 3x(1+2), (1+2)x3. Em equação x é a incógnita (2x+4=10,
      // 2x(x+1)=0), por isso tentarEquacao desliga o alias.
      const normalizarExpressao = (texto: string, aliasX = true) => {
        const base = texto
          .trim()
          .toLowerCase()
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/[−–]/g, "-")
          .replace(/π/g, "pi")
          .replace(/²/g, "^2")
          .replace(/³/g, "^3")
          .replace(/\*\*/g, "^")
          .replace(/√\s*\(/g, "sqrt(")
          .replace(/√\s*(\d+(?:[.,]\d+)?)/g, "sqrt($1)")
          .replace(/(\d)\s+(?=\()/g, "$1*");
        return aliasX
          ? base.replace(/([\d)%!])\s*x\s*(?=[\d(.])/g, "$1*")
          : base;
      };
      // Parser próprio (reserva sem math.js): + - * / % ^, parênteses,
      // multiplicação implícita (2pi, 2(3+4)), fatorial, porcentagem
      // no fim (50% = 0,5) e as funções acima. Vírgula separa
      // argumento (log(8,2)); se isso não fechar, tenta vírgula
      // decimal (2,5+1).
      function avaliarExpressaoPropria(
        original: string,
        virgulaDecimal = false,
      ): number {
        const expr = virgulaDecimal
          ? original.replace(/(\d),(\d)/g, "$1.$2")
          : original;
        let pos = 0;
        const pular = () => {
          while (expr[pos] === " ") pos += 1;
        };
        const olhar = () => {
          pular();
          return expr[pos];
        };
        const falhar = (): never => {
          throw new Error(
            en()
              ? `could not parse "${original}"`
              : `não consegui ler "${original}"`,
          );
        };
        function primario(): number {
          const atual = olhar();
          if (atual === undefined) falhar();
          if (atual === "(") {
            pos += 1;
            const v = expressao();
            if (olhar() !== ")") falhar();
            pos += 1;
            return v;
          }
          const numero = /(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?/y;
          numero.lastIndex = pos;
          const casaNumero = numero.exec(expr);
          if (casaNumero) {
            pos = numero.lastIndex;
            return Number(casaNumero[0]);
          }
          const nome = /[a-z_][a-z0-9_]*/y;
          nome.lastIndex = pos;
          const casaNome = nome.exec(expr);
          if (casaNome) {
            pos = nome.lastIndex;
            const id = casaNome[0];
            if (olhar() === "(") {
              pos += 1;
              const args: number[] = [];
              if (olhar() !== ")") {
                args.push(expressao());
                while (olhar() === "," || olhar() === ";") {
                  pos += 1;
                  args.push(expressao());
                }
              }
              if (olhar() !== ")") falhar();
              pos += 1;
              const funcao = funcoesMatematica[id];
              if (!funcao) {
                throw new Error(
                  en()
                    ? `unknown function: ${id}`
                    : `função desconhecida: ${id}`,
                );
              }
              return funcao(...args);
            }
            if (id in constantesMatematica) return constantesMatematica[id];
            if (id === "ans" || id === "resultado") {
              if (ultimoResultado === null) {
                throw new Error(
                  en()
                    ? "no previous result yet"
                    : "ainda não há resultado anterior",
                );
              }
              return ultimoResultado as number;
            }
            if (typeof escopoMatematica[id] === "number") {
              return escopoMatematica[id] as number;
            }
            if (funcoesMatematica[id]) return funcoesMatematica[id](primario());
            throw new Error(
              en() ? `unknown name: ${id}` : `nome desconhecido: ${id}`,
            );
          }
          return falhar();
        }
        function potencia(): number {
          let base = primario();
          for (;;) {
            const atual = olhar();
            if (atual === "!") {
              pos += 1;
              base = fatorial(base);
            } else if (atual === "%") {
              // % com operando depois é resto; no fim, porcentagem.
              const depois = expr.slice(pos + 1).trimStart()[0];
              if (depois !== undefined && /[\d(.a-z_]/.test(depois)) break;
              pos += 1;
              base /= 100;
            } else break;
          }
          if (olhar() === "^") {
            pos += 1;
            return base ** unario();
          }
          return base;
        }
        function unario(): number {
          const atual = olhar();
          if (atual === "-") {
            pos += 1;
            return -unario();
          }
          if (atual === "+") {
            pos += 1;
            return unario();
          }
          return potencia();
        }
        function termo(): number {
          let v = unario();
          for (;;) {
            const atual = olhar();
            if (atual === "*" || atual === "/" || atual === "%") {
              pos += 1;
              const outro = unario();
              v =
                atual === "*"
                  ? v * outro
                  : atual === "/"
                    ? v / outro
                    : v % outro;
            } else if (
              atual !== undefined &&
              (atual === "(" || /[\d.a-z_]/.test(atual))
            ) {
              v *= unario(); // multiplicação implícita: 2pi, 3(1+2)
            } else break;
          }
          return v;
        }
        function expressao(): number {
          let v = termo();
          for (;;) {
            const atual = olhar();
            if (atual === "+" || atual === "-") {
              pos += 1;
              const outro = termo();
              v = atual === "+" ? v + outro : v - outro;
            } else break;
          }
          return v;
        }
        const valor = expressao();
        if (olhar() !== undefined) falhar();
        return valor;
      }
      function calcularExpressao(original: string): number | Complexo {
        const expr = normalizarExpressao(original);
        if (math?.evaluate) {
          try {
            const escopo = {
              ...funcoesMatematica,
              ...escopoMatematica,
              // sqrt do math.js devolve complexo (sqrt(-1) = i);
              // o Math.sqrt da reserva devolveria NaN.
              sqrt: math.sqrt,
              raiz: math.sqrt,
              ...(ultimoResultado === null
                ? {}
                : { ans: ultimoResultado, resultado: ultimoResultado }),
            };
            const valor = math.evaluate(expr.replace(/;/g, ","), escopo);
            if (
              typeof valor !== "number" &&
              !(valor && typeof valor === "object" && "re" in valor)
            ) {
              throw new Error("tipo não numérico");
            }
            for (const [chave, v] of Object.entries(escopo)) {
              if (typeof v === "number" && !(chave in funcoesMatematica)) {
                escopoMatematica[chave] = v;
              }
            }
            return valor as number | Complexo;
          } catch {
            /* sintaxe daqui que o math.js não aceita: parser próprio */
          }
        }
        try {
          return avaliarExpressaoPropria(expr);
        } catch (primeiro) {
          try {
            return avaliarExpressaoPropria(expr, true);
          } catch {
            throw primeiro;
          }
        }
      }
      const numeroSolto = (texto: string) => Number(texto.replace(",", "."));
      function tentarRegra(texto: string): string | null {
        const limpo = texto
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim();
        const num = "(-?[\\d]+(?:[.,][\\d]+)?)";
        const padroes = [
          new RegExp(
            `^(?:regra(?: de tres)?|rule of three)\\s+${num}\\s+${num}\\s+${num}$`,
          ),
          new RegExp(
            `^${num}\\s+esta para\\s+${num}\\s+assim como\\s+${num}\\s+esta para\\s+x$`,
          ),
          new RegExp(
            `^${num}\\s+is to\\s+${num}\\s+as\\s+${num}\\s+is to\\s+x$`,
          ),
        ];
        for (const padrao of padroes) {
          const casa = limpo.match(padrao);
          if (casa) {
            const [a, b, c] = casa.slice(1).map(numeroSolto);
            if (a === 0) {
              throw new Error(
                en()
                  ? "rule of three with zero base"
                  : "regra de três com base zero",
              );
            }
            const x = (b * c) / a;
            ultimoResultado = x;
            return [
              cor.cinza(
                `x = ${formatarNumero(b)} × ${formatarNumero(c)} ÷ ${formatarNumero(a)}`,
              ),
              `${cor.cinza("← ")}${formatarNumero(x)}`,
            ].join("\n");
          }
        }
        // Proporção escrita como fração: 3/9 = 5/x (x em qualquer canto).
        const proporcao = limpo.match(
          new RegExp(
            `^(${num}|x)\\s*/\\s*(${num}|x)\\s*=\\s*(${num}|x)\\s*/\\s*(${num}|x)$`,
          ),
        );
        if (proporcao) {
          const lados = [
            proporcao[1],
            proporcao[3],
            proporcao[5],
            proporcao[7],
          ];
          if (lados.filter((l) => l === "x").length === 1) {
            const [a, b, c, d] = lados.map((l) =>
              l === "x" ? null : numeroSolto(l),
            );
            const x =
              a === null
                ? ((b as number) * (c as number)) / (d as number)
                : b === null
                  ? ((a as number) * (d as number)) / (c as number)
                  : c === null
                    ? ((a as number) * (d as number)) / (b as number)
                    : ((b as number) * (c as number)) / (a as number);
            ultimoResultado = x;
            return `${cor.cinza("← ")}${formatarNumero(x)}`;
          }
        }
        if (/^(regra|rule)\b/.test(limpo)) {
          throw new Error(
            en()
              ? "usage: rule 3 9 5 (3 is to 9 as 5 is to x)"
              : "uso: regra 3 9 5 (3 está pra 9, 5 está pra x)",
          );
        }
        return null;
      }
      function tentarEquacao(texto: string): string | null {
        const semPrefixo = texto.replace(
          /^(?:equa[cç][aã]o(?: de segundo grau)?|equation)\s+/i,
          "",
        );
        if (
          !semPrefixo.includes("=") ||
          !semPrefixo.toLowerCase().includes("x")
        ) {
          return null;
        }
        const partes = semPrefixo.split("=");
        if (partes.length !== 2) return null;
        // "a = x+1" é atribuição, não equação pra resolver.
        if (
          /^[a-z_][a-z0-9_]*$/i.test(partes[0].trim()) &&
          partes[0].trim().toLowerCase() !== "x"
        ) {
          return null;
        }
        const expr = normalizarExpressao(semPrefixo, false);
        if (!/^[0-9x+\-*/^().\s,=]+$/.test(expr)) return null;
        if (/\/\s*\(?\s*-?\s*x/.test(expr) || /\/\s*\([^)]*x/.test(expr)) {
          return null; // x no denominador: proporção já tratou o caso simples
        }
        const [esquerda, direita] = expr.split("=");
        const f = (valor: number) => {
          const substituir = (lado: string) =>
            lado
              .replace(/(\d)\s*x/g, "$1*x")
              .replace(/x\s*\(/g, "x*(")
              .replace(/\)\s*x/g, ")*x")
              .replace(/x/g, `(${valor})`);
          return (
            avaliarExpressaoPropria(substituir(esquerda as string), true) -
            avaliarExpressaoPropria(substituir(direita as string), true)
          );
        };
        // Coeficientes por avaliação: f(0), f(1) e f(-1) fecham
        // a, b e c de qualquer polinômio até o segundo grau,
        // inclusive fatorado — (x+1)(x-2)=0 funciona.
        const f0 = f(0);
        const f1 = f(1);
        const fMenos1 = f(-1);
        let a = (f1 + fMenos1 - 2 * f0) / 2;
        let b = (f1 - fMenos1) / 2;
        let c = f0;
        const tolerancia = 1e-9 * Math.max(1, Math.abs(f(2)));
        if (Math.abs(f(2) - (4 * a + 2 * b + c)) > tolerancia) {
          throw new Error(
            en()
              ? "only first and second degree equations here"
              : "aqui só equação de primeiro e segundo grau",
          );
        }
        const limpar = (v: number) => (Math.abs(v) < 1e-12 ? 0 : v);
        a = limpar(a);
        b = limpar(b);
        c = limpar(c);
        if (a === 0) {
          if (b === 0) {
            return cor.cinza(
              c === 0
                ? en()
                  ? "identity: every x works"
                  : "identidade: qualquer x serve"
                : en()
                  ? "no solution"
                  : "sem solução",
            );
          }
          const x = -c / b;
          ultimoResultado = x;
          return `${cor.cinza("x = ")}${formatarNumero(x)}`;
        }
        const delta = b * b - 4 * a * c;
        const cabecalho = cor.cinza(
          `a = ${formatarNumero(a)} · b = ${formatarNumero(b)} · c = ${formatarNumero(c)} · Δ = ${formatarNumero(delta)}`,
        );
        if (delta < 0) {
          const real = -b / (2 * a);
          const imaginario = Math.sqrt(-delta) / Math.abs(2 * a);
          const parteImaginaria =
            imaginario === 1 ? "i" : `${formatarNumero(imaginario)}i`;
          return [
            cabecalho,
            `x1 = ${formatarNumero(real)} + ${parteImaginaria}`,
            `x2 = ${formatarNumero(real)} - ${parteImaginaria}`,
          ].join("\n");
        }
        const raizDelta = Math.sqrt(delta);
        const x1 = (-b + raizDelta) / (2 * a);
        const x2 = (-b - raizDelta) / (2 * a);
        ultimoResultado = x1;
        return delta === 0
          ? [cabecalho, `x = ${formatarNumero(x1)}`].join("\n")
          : [
              cabecalho,
              `x1 = ${formatarNumero(x1)}`,
              `x2 = ${formatarNumero(x2)}`,
            ].join("\n");
      }
      function calcularMatematica(texto: string): string {
        const regra = tentarRegra(texto);
        if (regra !== null) return regra;
        const equacao = tentarEquacao(texto);
        if (equacao !== null) return equacao;
        const limpo = texto
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim();
        const porcentagem = limpo.match(/^(.+?)%\s+(?:de|of)\s+(.+)$/);
        if (porcentagem) {
          const valor =
            ((calcularExpressao(porcentagem[1] as string) as number) / 100) *
            (calcularExpressao(porcentagem[2] as string) as number);
          ultimoResultado = valor;
          return `${cor.cinza("← ")}${formatarResultado(valor)}`;
        }
        const frase = limpo.match(
          /^(raiz quadrada de|raiz cubica de|square root of|cube root of|logaritmo de|logarithm of|fatorial de|factorial of)\s+(.+)$/,
        );
        if (frase) {
          const funcao =
            frase[1].startsWith("raiz quadrada") ||
            frase[1].startsWith("square")
              ? "sqrt"
              : frase[1].startsWith("raiz cubica") ||
                  frase[1].startsWith("cube")
                ? "cbrt"
                : frase[1].startsWith("fatorial") ||
                    frase[1].startsWith("factorial")
                  ? "fatorial"
                  : "log";
          const valor = calcularExpressao(`${funcao}(${frase[2]})`);
          ultimoResultado = valor;
          return `${cor.cinza("← ")}${formatarResultado(valor)}`;
        }
        const atribuicao = normalizarExpressao(texto).match(
          /^([a-z_][a-z0-9_]*)\s*=\s*(.+)$/,
        );
        if (
          atribuicao &&
          !(atribuicao[1] in funcoesMatematica) &&
          !(atribuicao[1] in constantesMatematica) &&
          atribuicao[1] !== "ans" &&
          atribuicao[1] !== "resultado"
        ) {
          const valor = calcularExpressao(atribuicao[2] as string);
          escopoMatematica[atribuicao[1] as string] = valor;
          variaveisProg[atribuicao[1] as string] = valor;
          salvarPrograma();
          ultimoResultado = valor;
          return `${atribuicao[1]} = ${formatarResultado(valor)}`;
        }
        const valor = calcularExpressao(texto);
        ultimoResultado = valor;
        return `${cor.cinza("← ")}${formatarResultado(valor)}`;
      }
      const nomesMatematica = new Set([
        ...Object.keys(funcoesMatematica),
        ...Object.keys(constantesMatematica),
        "ans",
        "resultado",
        "x",
        "de",
        "of",
        "esta",
        "para",
        "assim",
        "como",
        "is",
        "to",
        "as",
      ]);
      function ehMatematica(texto: string) {
        const limpo = texto
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim();
        if (
          /^(regra|rule of three|equacao|equation|raiz quadrada de|raiz cubica de|square root of|cube root of|logaritmo de|logarithm of|fatorial de|factorial of)\b/.test(
            limpo,
          )
        ) {
          return true;
        }
        if (/^[a-z_][a-z0-9_]*\s*=/.test(limpo) && !limpo.startsWith("x=")) {
          return true;
        }
        if (!/^[0-9(+\-.√π]/.test(limpo) && !/^[a-z_]/.test(limpo))
          return false;
        if (
          !/[0-9]/.test(limpo) &&
          !/^(pi|tau|e|ans|resultado)$/.test(limpo) &&
          !/^[a-z_]+\s*\(/.test(limpo)
        ) {
          return false;
        }
        if (!/^[0-9a-z_+\-*/^%().,;!=\s√π×÷]+$/.test(limpo)) return false;
        // x operador sai antes de conferir os nomes, senão "2x10"
        // parece o nome "x10" e cai em comando não encontrado.
        // Na equação o x que sobra é a incógnita, que já está no
        // conjunto — "2x+4=10" continua equação.
        const semAlias = limpo.replace(/([\d)%!])\s*x(?=\s*[\d(.])/g, "$1*");
        // Só sequestra a linha se todo nome for de matemática —
        // "2 bananas" continua comando não encontrado.
        return (semAlias.match(/[a-z_][a-z0-9_]*/g) ?? []).every(
          (nome) => nomesMatematica.has(nome) || nome in escopoMatematica,
        );
      }
      const textoAjudaMatematica = () =>
        en()
          ? [
              "Math works straight in the shell, no prefix:",
              `  ${cor.azul("2+10 · 2x10 · 3x(1+2) · 2^10 · 10%3")}   arithmetic (x multiplies, ^ power)`,
              `  ${cor.azul("sqrt(16) · raiz(16) · √16 · cbrt(27)")}   roots`,
              `  ${cor.azul("log(100) · log(8,2) · ln(e) · log2(8)")}   log is base 10, ln natural`,
              `  ${cor.azul("sin(30) · cos(60) · tan(45)")}   trig in degrees`,
              `  ${cor.azul("pi · e · 5! · fatorial(5) · 15% de 200")}   constants, factorial, percent`,
              `  ${cor.azul("rule 3 9 5")}   rule of three: 3 is to 9 as 5 is to x`,
              `  ${cor.azul("3 is to 9 as 5 is to x · 3/9 = 5/x")}   same, spelled out`,
              `  ${cor.azul("2x^2+3x-5=0")}   quadratic equation, roots included`,
              `  ${cor.azul("a = 5 · a*2 · ans")}   variables and last result stick around`,
              cor.cinza(
                "Decimal comma works too: 2,5+1. bundled math.js, own parser as backup.",
              ),
            ].join("\n")
          : [
              "Matemática funciona direto no shell, sem prefixo:",
              `  ${cor.azul("2+10 · 2x10 · 3x(1+2) · 2^10 · 10%3")}   aritmética (x multiplica, ^ potência)`,
              `  ${cor.azul("sqrt(16) · raiz(16) · √16 · cbrt(27)")}   raízes`,
              `  ${cor.azul("log(100) · log(8,2) · ln(e) · log2(8)")}   log é base 10, ln é o natural`,
              `  ${cor.azul("sin(30) · cos(60) · tan(45)")}   trigonometria em graus`,
              `  ${cor.azul("pi · e · 5! · fatorial(5) · 15% de 200")}   constantes, fatorial, porcentagem`,
              `  ${cor.azul("regra 3 9 5")}   regra de três: 3 está pra 9, 5 está pra x`,
              `  ${cor.azul("3 está para 9 assim como 5 está para x")}   idem, por extenso`,
              `  ${cor.azul("3/9 = 5/x · 2x^2+3x-5=0")}   proporção e equação de segundo grau`,
              `  ${cor.azul("a = 5 · a*2 · ans")}   variável e último resultado ficam guardados`,
              cor.cinza(
                "Vírgula decimal funciona: 2,5+1. math.js do pacote, parser próprio de reserva.",
              ),
            ].join("\n");

      // ---------- programação básica no shell ----------
      // print, variável, if/for/while, função, len/upper/lower/type
      // e input simulado, sintaxe amigável Python/JS misturada — e em
      // português também: se/senão, para, enquanto, função, retorne.
      // Interpretador próprio pequeno, sem eval, com limite de passos
      // e de saída pra um while infinito não travar a página. Erro
      // imprime e segue o jogo; variável e função persistem no reload.
      const erroProg = (pt: string, textoEn: string) =>
        new Error(en() ? textoEn : pt);
      const semAcento = (s: string) =>
        s
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
      const ehFuncaoProg = (v: ValorProg): v is FuncaoProg =>
        Boolean(
          v && typeof v === "object" && "__progFuncao" in v && v.__progFuncao,
        );
      const tipoProg = (v: ValorProg) => {
        if (v === null || v === undefined) return en() ? "null" : "nulo";
        if (Array.isArray(v)) return en() ? "list" : "lista";
        if (ehFuncaoProg(v) || typeof v === "function")
          return en() ? "function" : "função";
        const mapa: Record<string, string> = en()
          ? {
              number: "number",
              string: "string",
              boolean: "boolean",
              object: "object",
            }
          : {
              number: "número",
              string: "texto",
              boolean: "booleano",
              object: "objeto",
            };
        return mapa[typeof v] ?? typeof v;
      };
      const formatarProg = (v: ValorProg, detalhado = false): string => {
        if (typeof v === "string") return detalhado ? JSON.stringify(v) : v;
        if (v === null || v === undefined) return en() ? "null" : "nulo";
        if (typeof v === "number") {
          try {
            return formatarNumero(v);
          } catch {
            return String(v);
          }
        }
        if (typeof v === "boolean") return String(v);
        if (Array.isArray(v)) {
          return `[${v.map((item) => formatarProg(item, true)).join(", ")}]`;
        }
        if (ehFuncaoProg(v))
          return `<${en() ? "function" : "função"} ${v.nome}>`;
        if (typeof v === "object") {
          const itens = Object.entries(v).map(
            ([chave, valor]) => `${chave}: ${formatarProg(valor, true)}`,
          );
          return `{${itens.join(", ")}}`;
        }
        return String(v);
      };
      const verdadeiroProg = (v: ValorProg) =>
        !(
          v === false ||
          v === null ||
          v === undefined ||
          v === 0 ||
          v === "" ||
          (Array.isArray(v) && v.length === 0)
        );

      function tokenizarProg(codigo: string): TokenProg[] {
        const tokens: TokenProg[] = [];
        let i = 0;
        const empurrar = (
          tipo: string,
          valor: string | number,
          inicio: number,
          fim: number,
        ) => tokens.push({ tipo, valor, inicio, fim });
        while (i < codigo.length) {
          const c = codigo[i];
          if (c === " " || c === "\t" || c === "\n" || c === "\r") {
            i += 1;
            continue;
          }
          // Comentário é # (Python) ou // no começo/ depois de ";".
          // Entre operandos, // é divisão inteira: 7 // 2 = 3.
          const ultimoToken = tokens[tokens.length - 1];
          if (
            c === "#" ||
            (c === "/" &&
              codigo[i + 1] === "/" &&
              (!ultimoToken ||
                (ultimoToken.tipo === "simbolo" &&
                  [";", "{", "}"].includes(String(ultimoToken.valor)))))
          ) {
            while (i < codigo.length && codigo[i] !== "\n") i += 1;
            continue;
          }
          const inicio = i;
          if (
            /[0-9]/.test(c) ||
            (c === "." && /[0-9]/.test(codigo[i + 1] ?? ""))
          ) {
            const casa = codigo
              .slice(i)
              .match(/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/);
            i += (casa?.[0] ?? "").length;
            empurrar("numero", Number(casa?.[0]), inicio, i);
            // 2x10 multiplica aqui também, igual na matemática.
            if (
              (codigo[i] === "x" || codigo[i] === "X") &&
              /[0-9(]/.test(codigo[i + 1] ?? "")
            ) {
              empurrar("simbolo", "*", i, i + 1);
              i += 1;
            }
            continue;
          }
          const fstring =
            (c === "f" || c === "F") &&
            ["'", '"'].includes(codigo[i + 1] ?? "");
          if (fstring || c === "'" || c === '"' || c === "`") {
            const aspas = fstring ? codigo[i + 1] : c;
            i += fstring ? 2 : 1;
            let texto = "";
            let fechou = false;
            while (i < codigo.length) {
              const atual = codigo[i];
              if (atual === "\\" && i + 1 < codigo.length) {
                const esc = codigo[i + 1];
                texto +=
                  esc === "n"
                    ? "\n"
                    : esc === "t"
                      ? "\t"
                      : esc === "r"
                        ? "\r"
                        : esc;
                i += 2;
                continue;
              }
              if (atual === aspas) {
                fechou = true;
                i += 1;
                break;
              }
              texto += atual;
              i += 1;
            }
            if (!fechou) {
              throw erroProg(
                "texto sem fechar as aspas",
                "string missing its closing quote",
              );
            }
            empurrar(fstring ? "ftexto" : "texto", texto, inicio, i);
            continue;
          }
          if (/[\p{L}_$]/u.test(c)) {
            const casa = codigo.slice(i).match(/^[\p{L}_$][\p{L}\p{N}_$]*/u);
            i += (casa?.[0] ?? "").length;
            empurrar("nome", casa?.[0] ?? "", inicio, i);
            continue;
          }
          const duplo = codigo.slice(i, i + 2);
          if (
            [
              "**",
              "//",
              "==",
              "!=",
              "<=",
              ">=",
              "+=",
              "-=",
              "*=",
              "/=",
              "%=",
              "++",
              "--",
              "=>",
            ].includes(duplo)
          ) {
            empurrar("simbolo", duplo, inicio, i + 2);
            i += 2;
            continue;
          }
          if ("+-*/%^()[]{},:;.=<>!".includes(c)) {
            empurrar("simbolo", c, inicio, i + 1);
            i += 1;
            continue;
          }
          throw erroProg(
            `caractere inesperado: ${c}`,
            `unexpected character: ${c}`,
          );
        }
        empurrar("fim", "", codigo.length, codigo.length);
        return tokens;
      }

      function analisarProg(codigo: string): NoProg[] {
        const tokens = tokenizarProg(codigo);
        let pos = 0;
        let dentroChaves = 0;
        let dentroColon = 0;
        const atual = (): TokenProg => tokens[pos] as TokenProg;
        const olhar = (n = 1): TokenProg =>
          tokens[Math.min(pos + n, tokens.length - 1)] as TokenProg;
        const ehSimbolo = (s: string, t: TokenProg = atual()) =>
          t.tipo === "simbolo" && t.valor === s;
        const ehPalavra = (...palavras: string[]) =>
          atual().tipo === "nome" &&
          palavras.includes(semAcento(String(atual().valor)));
        const consumir = (): TokenProg => tokens[pos++] as TokenProg;
        const descrever = (t: TokenProg) =>
          t.tipo === "fim"
            ? en()
              ? "end of line"
              : "fim da linha"
            : `"${t.valor}"`;
        const esperarSimbolo = (s: string) => {
          if (!ehSimbolo(s)) {
            throw erroProg(
              `esperava "${s}", achei ${descrever(atual())}`,
              `expected "${s}", found ${descrever(atual())}`,
            );
          }
          pos += 1;
        };
        const pularSeparadores = () => {
          while (ehSimbolo(";")) pos += 1;
        };

        function bloco(): NoProg[] {
          if (ehSimbolo("{")) {
            pos += 1;
            dentroChaves += 1;
            const stmts = lista();
            dentroChaves -= 1;
            esperarSimbolo("}");
            return stmts;
          }
          if (ehSimbolo(":")) {
            pos += 1;
            // Suite com ":" no nível de cima pega os ";" seguintes
            // (while x < 3: print(x); x += 1). Aninhada ou dentro de
            // chaves, pega uma declaração só — senão o print depois
            // de um if dentro do for cairia dentro do if.
            if (dentroChaves > 0 || dentroColon > 0) return [declaracao()];
            dentroColon += 1;
            const stmts: NoProg[] = [];
            pularSeparadores();
            while (
              atual().tipo !== "fim" &&
              !ehSimbolo("}") &&
              !ehPalavra("else", "senao", "elif")
            ) {
              stmts.push(declaracao());
              pularSeparadores();
            }
            dentroColon -= 1;
            return stmts;
          }
          return [declaracao()];
        }
        function lista(): NoProg[] {
          const stmts: NoProg[] = [];
          pularSeparadores();
          while (atual().tipo !== "fim" && !ehSimbolo("}")) {
            stmts.push(declaracao());
            pularSeparadores();
          }
          return stmts;
        }
        function parametros(): ParamProg[] {
          esperarSimbolo("(");
          const params: ParamProg[] = [];
          if (!ehSimbolo(")")) {
            for (;;) {
              if (atual().tipo !== "nome") {
                throw erroProg(
                  `parâmetro precisa de nome, achei ${descrever(atual())}`,
                  `parameter needs a name, found ${descrever(atual())}`,
                );
              }
              const nome = String(consumir().valor);
              const padrao = ehSimbolo("=") ? (pos++, expressao()) : null;
              params.push({ nome, padrao });
              if (!ehSimbolo(",")) break;
              pos += 1;
            }
          }
          esperarSimbolo(")");
          return params;
        }
        function analisarSe(): NoProg {
          consumir(); // if / se / elif
          const condicao = expressao();
          const entao = bloco();
          pularSeparadores();
          let senao: NoProg[] | null = null;
          if (ehPalavra("elif")) {
            senao = [analisarSe()];
          } else if (ehPalavra("else", "senao")) {
            consumir();
            senao = ehPalavra("if", "se") ? [analisarSe()] : bloco();
          }
          return { tipo: "se", condicao, entao, senao };
        }
        function analisarPara(): NoProg {
          consumir(); // for / para
          // JS: for (let i = 0; i < 5; i++) { ... }
          if (ehSimbolo("(")) {
            let profundidade = 0;
            let temPontoVirgula = false;
            for (let j = pos; j < tokens.length; j += 1) {
              if (ehSimbolo("(", tokens[j])) profundidade += 1;
              else if (ehSimbolo(")", tokens[j])) {
                profundidade -= 1;
                if (profundidade === 0) break;
              } else if (ehSimbolo(";", tokens[j]) && profundidade === 1) {
                temPontoVirgula = true;
              }
            }
            if (temPontoVirgula) {
              pos += 1;
              const inicio = ehSimbolo(";") ? null : declaracao();
              esperarSimbolo(";");
              const condicao: NoProg = ehSimbolo(";")
                ? { tipo: "bool", valor: true }
                : expressao();
              esperarSimbolo(";");
              const passo = ehSimbolo(")") ? null : expressao();
              esperarSimbolo(")");
              return {
                tipo: "paraJs",
                inicio,
                condicao,
                passo,
                corpo: bloco(),
              };
            }
          }
          if (atual().tipo !== "nome") {
            throw erroProg(
              "uso: for i in range(5): print(i)",
              "usage: for i in range(5): print(i)",
            );
          }
          const variavel = String(consumir().valor);
          if (ehPalavra("in", "em")) {
            consumir();
            const iteravel = expressao();
            return { tipo: "paraCada", variavel, iteravel, corpo: bloco() };
          }
          if (ehSimbolo("=") || ehPalavra("de")) {
            consumir();
            const de = expressao();
            if (!ehPalavra("to", "ate")) {
              throw erroProg(
                "uso: for i = 1 to 5: print(i)",
                "usage: for i = 1 to 5: print(i)",
              );
            }
            consumir();
            const ate = expressao();
            let passo: NoProg | null = null;
            if (ehPalavra("step", "passo")) {
              consumir();
              passo = expressao();
            }
            return {
              tipo: "paraContagem",
              variavel,
              de,
              ate,
              passo,
              corpo: bloco(),
            };
          }
          throw erroProg(
            "uso: for i in range(5): print(i) — ou for i = 1 to 5: print(i)",
            "usage: for i in range(5): print(i) — or for i = 1 to 5: print(i)",
          );
        }
        function declaracao(): NoProg {
          pularSeparadores();
          if (ehPalavra("let", "const", "var")) {
            const constante = semAcento(String(consumir().valor)) === "const";
            const itens: { nome: string; valor: NoProg }[] = [];
            for (;;) {
              if (atual().tipo !== "nome") {
                throw erroProg(
                  `variável precisa de nome, achei ${descrever(atual())}`,
                  `variable needs a name, found ${descrever(atual())}`,
                );
              }
              const nome = String(consumir().valor);
              const valor: NoProg = ehSimbolo("=")
                ? (pos++, expressao())
                : { tipo: "nulo" };
              itens.push({ nome, valor });
              if (!ehSimbolo(",")) break;
              pos += 1;
            }
            return { tipo: "declaracao", constante, itens };
          }
          if (ehPalavra("if", "se")) return analisarSe();
          if (ehPalavra("for", "para")) return analisarPara();
          if (ehPalavra("while", "enquanto")) {
            consumir();
            const condicao = expressao();
            return { tipo: "enquanto", condicao, corpo: bloco() };
          }
          if (
            ehPalavra("function", "def", "funcao") &&
            olhar().tipo === "nome" &&
            ehSimbolo("(", olhar(2))
          ) {
            const inicio = atual().inicio;
            consumir();
            const nome = String(consumir().valor);
            const params = parametros();
            const corpo = bloco();
            return {
              tipo: "funcao",
              nome,
              params,
              corpo,
              fonte: codigo.slice(inicio, tokens[pos - 1].fim),
            };
          }
          if (ehPalavra("return", "retorne", "retorna")) {
            consumir();
            const valor: NoProg =
              atual().tipo === "fim" ||
              ehSimbolo(";") ||
              ehSimbolo("}") ||
              ehPalavra("else", "senao", "elif")
                ? { tipo: "nulo" }
                : expressao();
            return { tipo: "retorno", valor };
          }
          if (ehPalavra("break", "pare")) {
            consumir();
            return { tipo: "pare" };
          }
          if (ehPalavra("continue", "continuar")) {
            consumir();
            return { tipo: "continue" };
          }
          return { tipo: "expressao", expr: expressao() };
        }
        function expressao(): NoProg {
          const esq = ou();
          if (
            atual().tipo === "simbolo" &&
            ["=", "+=", "-=", "*=", "/=", "%="].includes(
              String(atual().valor),
            ) &&
            ["nome", "indice", "propriedade"].includes(esq.tipo)
          ) {
            const op = String(consumir().valor);
            return {
              tipo: "atribuicao",
              alvo: esq as Extract<
                NoProg,
                { tipo: "nome" | "indice" | "propriedade" }
              >,
              op,
              valor: expressao(),
            };
          }
          return esq;
        }
        function ou(): NoProg {
          let esq = e();
          while (ehPalavra("or", "ou") || ehSimbolo("||")) {
            consumir();
            esq = { tipo: "binario", op: "or", esq, dir: e() };
          }
          return esq;
        }
        function e(): NoProg {
          let esq = comparacao();
          while (ehPalavra("and", "e") || ehSimbolo("&&")) {
            consumir();
            esq = { tipo: "binario", op: "and", esq, dir: comparacao() };
          }
          return esq;
        }
        function comparacao(): NoProg {
          let esq = soma();
          for (;;) {
            if (
              atual().tipo === "simbolo" &&
              ["==", "!=", "<", "<=", ">", ">="].includes(String(atual().valor))
            ) {
              const op = String(consumir().valor);
              esq = { tipo: "binario", op, esq, dir: soma() };
            } else if (ehPalavra("in", "em")) {
              consumir();
              esq = { tipo: "binario", op: "in", esq, dir: soma() };
            } else break;
          }
          return esq;
        }
        function soma(): NoProg {
          let esq = termo();
          while (ehSimbolo("+") || ehSimbolo("-")) {
            const op = String(consumir().valor);
            esq = { tipo: "binario", op, esq, dir: termo() };
          }
          return esq;
        }
        function termo(): NoProg {
          let esq = unario();
          for (;;) {
            if (
              atual().tipo === "simbolo" &&
              ["*", "/", "//", "%"].includes(String(atual().valor))
            ) {
              const op = String(consumir().valor);
              esq = { tipo: "binario", op, esq, dir: unario() };
            } else if (
              // Multiplicação implícita contida: 2(3+4), 2pi, (2)(3).
              (ehSimbolo("(") &&
                ["numero", "texto", "grupo", "lista"].includes(esq.tipo)) ||
              (esq.tipo === "numero" &&
                atual().tipo === "nome" &&
                (["pi", "e", "tau"].includes(
                  semAcento(String(atual().valor)),
                ) ||
                  String(atual().valor) in variaveisProg))
            ) {
              esq = { tipo: "binario", op: "*", esq, dir: unario() };
            } else break;
          }
          return esq;
        }
        function unario(): NoProg {
          if (ehSimbolo("-") || ehSimbolo("+")) {
            const op = String(consumir().valor);
            return { tipo: "unario", op, valor: unario() };
          }
          if (ehSimbolo("!") || ehPalavra("not", "nao")) {
            consumir();
            return { tipo: "unario", op: "not", valor: unario() };
          }
          if ((ehSimbolo("++") || ehSimbolo("--")) && olhar().tipo === "nome") {
            const op = String(consumir().valor);
            return {
              tipo: "incremento",
              nome: String(consumir().valor),
              delta: op === "++" ? 1 : -1,
            };
          }
          return potencia();
        }
        function potencia(): NoProg {
          const base = posfixo();
          if (ehSimbolo("**") || ehSimbolo("^")) {
            consumir();
            return { tipo: "binario", op: "**", esq: base, dir: unario() };
          }
          return base;
        }
        function posfixo(): NoProg {
          let no = primario();
          for (;;) {
            if (ehSimbolo("(")) {
              pos += 1;
              const args: NoProg[] = [];
              if (!ehSimbolo(")")) {
                args.push(expressao());
                while (ehSimbolo(",")) {
                  pos += 1;
                  if (ehSimbolo(")")) break;
                  args.push(expressao());
                }
              }
              esperarSimbolo(")");
              no = { tipo: "chamada", funcao: no, args };
            } else if (ehSimbolo("[")) {
              pos += 1;
              const de = ehSimbolo(":") ? null : expressao();
              if (ehSimbolo(":")) {
                pos += 1;
                const ate = ehSimbolo("]") ? null : expressao();
                esperarSimbolo("]");
                no = { tipo: "fatia", objeto: no, de, ate };
              } else {
                esperarSimbolo("]");
                no = { tipo: "indice", objeto: no, indice: de as NoProg };
              }
            } else if (ehSimbolo(".")) {
              pos += 1;
              if (atual().tipo !== "nome") {
                throw erroProg(
                  `esperava nome depois do ponto, achei ${descrever(atual())}`,
                  `expected a name after the dot, found ${descrever(atual())}`,
                );
              }
              no = {
                tipo: "propriedade",
                objeto: no,
                nome: String(consumir().valor),
              };
            } else if (
              (ehSimbolo("++") || ehSimbolo("--")) &&
              no.tipo === "nome"
            ) {
              const op = String(consumir().valor);
              no = {
                tipo: "incremento",
                nome: no.nome,
                delta: op === "++" ? 1 : -1,
              };
            } else break;
          }
          return no;
        }
        function primario(): NoProg {
          const t = atual();
          if (t.tipo === "numero") {
            consumir();
            return { tipo: "numero", valor: t.valor as number };
          }
          if (t.tipo === "texto") {
            consumir();
            return { tipo: "texto", valor: t.valor as string };
          }
          if (t.tipo === "ftexto") {
            consumir();
            return { tipo: "ftexto", valor: t.valor as string };
          }
          if (ehSimbolo("(")) {
            // (x, y) => x + y é função; (expr) é grupo; (1, 2) é lista.
            let profundidade = 0;
            let fecha = -1;
            for (let j = pos; j < tokens.length; j += 1) {
              if (ehSimbolo("(", tokens[j])) profundidade += 1;
              else if (ehSimbolo(")", tokens[j])) {
                profundidade -= 1;
                if (profundidade === 0) {
                  fecha = j;
                  break;
                }
              }
            }
            if (
              fecha !== -1 &&
              ehSimbolo(
                "=>",
                tokens[fecha + 1] ?? {
                  tipo: "fim",
                  valor: "",
                  inicio: 0,
                  fim: 0,
                },
              )
            ) {
              const params = parametros();
              esperarSimbolo("=>");
              const corpo: NoProg[] = ehSimbolo("{")
                ? bloco()
                : [{ tipo: "retorno", valor: expressao() }];
              return { tipo: "funcaoExpr", nome: null, params, corpo };
            }
            pos += 1;
            if (ehSimbolo(")")) {
              pos += 1;
              return { tipo: "lista", itens: [] };
            }
            const primeiro = expressao();
            if (ehSimbolo(",")) {
              const itens: NoProg[] = [primeiro];
              while (ehSimbolo(",")) {
                pos += 1;
                if (ehSimbolo(")")) break;
                itens.push(expressao());
              }
              esperarSimbolo(")");
              return { tipo: "lista", itens };
            }
            esperarSimbolo(")");
            return { tipo: "grupo", valor: primeiro };
          }
          if (ehSimbolo("[")) {
            pos += 1;
            const itens: NoProg[] = [];
            if (!ehSimbolo("]")) {
              itens.push(expressao());
              while (ehSimbolo(",")) {
                pos += 1;
                if (ehSimbolo("]")) break;
                itens.push(expressao());
              }
            }
            esperarSimbolo("]");
            return { tipo: "lista", itens };
          }
          if (ehSimbolo("{")) {
            pos += 1;
            const itens: { chave: string; valor: NoProg }[] = [];
            if (!ehSimbolo("}")) {
              for (;;) {
                const chave =
                  atual().tipo === "nome" || atual().tipo === "texto"
                    ? String(consumir().valor)
                    : null;
                if (chave === null) {
                  throw erroProg(
                    `chave de objeto precisa de nome, achei ${descrever(atual())}`,
                    `object key needs a name, found ${descrever(atual())}`,
                  );
                }
                esperarSimbolo(":");
                itens.push({ chave, valor: expressao() });
                if (!ehSimbolo(",")) break;
                pos += 1;
                if (ehSimbolo("}")) break;
              }
            }
            esperarSimbolo("}");
            return { tipo: "objeto", itens };
          }
          if (t.tipo === "nome") {
            const palavra = semAcento(String(t.valor));
            if (["true", "verdadeiro"].includes(palavra)) {
              consumir();
              return { tipo: "bool", valor: true };
            }
            if (["false", "falso"].includes(palavra)) {
              consumir();
              return { tipo: "bool", valor: false };
            }
            if (["null", "nulo", "none", "undefined"].includes(palavra)) {
              consumir();
              return { tipo: "nulo" };
            }
            if (["function", "def", "funcao"].includes(palavra)) {
              consumir();
              const nome =
                atual().tipo === "nome" ? String(consumir().valor) : null;
              const params = parametros();
              const corpo = bloco();
              return { tipo: "funcaoExpr", nome, params, corpo };
            }
            if (ehSimbolo("=>", olhar())) {
              const nome = String(consumir().valor);
              consumir(); // =>
              const corpo: NoProg[] = ehSimbolo("{")
                ? bloco()
                : [{ tipo: "retorno", valor: expressao() }];
              return {
                tipo: "funcaoExpr",
                nome: null,
                params: [{ nome, padrao: null }],
                corpo,
              };
            }
            consumir();
            return { tipo: "nome", nome: t.valor as string };
          }
          throw erroProg(
            `não consegui ler ${descrever(t)} — tenta help programacao`,
            `could not read ${descrever(t)} — try help programming`,
          );
        }
        const stmts = lista();
        if (atual().tipo !== "fim") {
          throw erroProg(
            `sobrou ${descrever(atual())} no fim da linha`,
            `leftover ${descrever(atual())} at the end of the line`,
          );
        }
        return stmts;
      }

      const ambienteGlobalProg: AmbienteProg = {
        vars: variaveisProg,
        constantes: constantesProg,
        pai: null,
      };
      function salvarPrograma() {
        const persistivel = (v: ValorProg, nivel = 0): unknown => {
          if (v === null || typeof v === "boolean" || typeof v === "string")
            return v;
          if (typeof v === "number") return Number.isFinite(v) ? v : null;
          if (Array.isArray(v) && nivel < 5) {
            return v.slice(0, 200).map((item) => persistivel(item, nivel + 1));
          }
          if (v && typeof v === "object" && !ehFuncaoProg(v) && nivel < 5) {
            return Object.fromEntries(
              Object.entries(v)
                .slice(0, 50)
                .map(([chave, valor]) => [
                  chave,
                  persistivel(valor, nivel + 1),
                ]),
            );
          }
          return null;
        };
        const variaveis: Record<string, unknown> = {};
        const funcoes: Record<string, string> = {};
        for (const [nome, valor] of Object.entries(variaveisProg).slice(
          0,
          50,
        )) {
          if (ehFuncaoProg(valor)) {
            if (valor.fonte) funcoes[nome] = valor.fonte.slice(0, 2000);
          } else {
            variaveis[nome] = persistivel(valor);
          }
        }
        const programa = {
          variaveis,
          constantes: [...constantesProg].slice(0, 50),
          funcoes,
        };
        if (JSON.stringify(programa).length > 20000) return;
        terminalLocal.programa = programa;
        salvarEstado();
      }
      const buscarAmbiente = (
        env: AmbienteProg,
        nome: string,
      ): AmbienteProg | null => {
        for (let e: AmbienteProg | null = env; e; e = e.pai) {
          if (nome in e.vars) return e;
        }
        return null;
      };
      function atribuirProg(env: AmbienteProg, nome: string, valor: ValorProg) {
        const dono = buscarAmbiente(env, nome) ?? env;
        if (dono.constantes.has(nome)) {
          throw erroProg(
            `${nome} é const — não dá pra trocar o valor`,
            `${nome} is const — its value cannot change`,
          );
        }
        dono.vars[nome] = valor;
        if (dono === ambienteGlobalProg && typeof valor === "number") {
          escopoMatematica[nome] = valor;
        }
        return valor;
      }
      function lerNomeProg(env: AmbienteProg, nome: string): ValorProg {
        const dono = buscarAmbiente(env, nome);
        if (dono) return dono.vars[nome];
        if (nome === "pi") return Math.PI;
        if (nome === "tau") return Math.PI * 2;
        if (nome === "e") return Math.E;
        if (nome === "ans" || nome === "resultado") {
          if (ultimoResultado === null) {
            throw erroProg(
              "ainda não há resultado anterior",
              "no previous result yet",
            );
          }
          return ultimoResultado;
        }
        if (nome in funcoesEmbutidasProg) return { __embutida: nome };
        throw erroProg(
          `variável desconhecida: ${nome} — cria com ${nome} = valor`,
          `unknown variable: ${nome} — create it with ${nome} = value`,
        );
      }
      const numeroProg = (v: ValorProg, contexto: string) => {
        if (typeof v === "number") return v;
        if (typeof v === "boolean") return v ? 1 : 0;
        throw erroProg(
          `${contexto} precisa de número, veio ${tipoProg(v)}`,
          `${contexto} needs a number, got ${tipoProg(v)}`,
        );
      };
      function aplicarOperador(
        op: string,
        esq: ValorProg,
        dir: ValorProg,
      ): ValorProg {
        if (op === "==" || op === "!=") {
          const igual =
            JSON.stringify(esq ?? null) === JSON.stringify(dir ?? null);
          return op === "==" ? igual : !igual;
        }
        if (op === "in") {
          if (Array.isArray(dir)) {
            return dir.some(
              (item) =>
                JSON.stringify(item ?? null) === JSON.stringify(esq ?? null),
            );
          }
          if (typeof dir === "string" && typeof esq === "string") {
            return dir.includes(esq);
          }
          throw erroProg(
            "in precisa de lista ou texto do lado direito",
            "in needs a list or string on the right side",
          );
        }
        if (["<", "<=", ">", ">="].includes(op)) {
          if (
            !(typeof esq === "number" && typeof dir === "number") &&
            !(typeof esq === "string" && typeof dir === "string")
          ) {
            throw erroProg(
              `não dá pra comparar ${tipoProg(esq)} com ${tipoProg(dir)}`,
              `cannot compare ${tipoProg(esq)} with ${tipoProg(dir)}`,
            );
          }
          return op === "<"
            ? (esq as number) < (dir as number)
            : op === "<="
              ? (esq as number) <= (dir as number)
              : op === ">"
                ? (esq as number) > (dir as number)
                : (esq as number) >= (dir as number);
        }
        if (op === "+") {
          if (typeof esq === "string" || typeof dir === "string") {
            return formatarProg(esq) + formatarProg(dir);
          }
          if (Array.isArray(esq) && Array.isArray(dir)) return [...esq, ...dir];
          return numeroProg(esq, "+") + numeroProg(dir, "+");
        }
        if (op === "*") {
          if (typeof esq === "string" && typeof dir === "number") {
            if (!Number.isInteger(dir) || dir < 0 || esq.length * dir > 10000) {
              throw erroProg(
                "repetição de texto grande demais",
                "string repeat too large",
              );
            }
            return esq.repeat(dir);
          }
          if (typeof dir === "string" && typeof esq === "number") {
            return aplicarOperador("*", dir, esq);
          }
          if (Array.isArray(esq) && typeof dir === "number") {
            if (!Number.isInteger(dir) || dir < 0 || esq.length * dir > 1000) {
              throw erroProg(
                "repetição de lista grande demais",
                "list repeat too large",
              );
            }
            return Array.from({ length: dir }, () => [...esq]).flat();
          }
          return numeroProg(esq, "*") * numeroProg(dir, "*");
        }
        const a = numeroProg(esq, op);
        const b = numeroProg(dir, op);
        if ((op === "/" || op === "//" || op === "%") && b === 0) {
          throw erroProg("divisão por zero", "division by zero");
        }
        if (op === "-") return a - b;
        if (op === "/") return a / b;
        if (op === "//") return Math.floor(a / b);
        if (op === "%") return a % b;
        if (op === "**") return a ** b;
        throw erroProg(
          `operador desconhecido: ${op}`,
          `unknown operator: ${op}`,
        );
      }
      function chamarFuncaoProg(
        funcao: FuncaoProg,
        args: ValorProg[],
        ctx: CtxProg,
      ): ValorProg {
        if (ctx.profundidade >= 100) {
          throw erroProg(
            "recursão fundo demais (100 chamadas)",
            "recursion too deep (100 calls)",
          );
        }
        const obrigatorios = funcao.params.filter((p) => !p.padrao).length;
        if (args.length < obrigatorios || args.length > funcao.params.length) {
          throw erroProg(
            `${funcao.nome ?? "função"} espera ${funcao.params.length} argumento(s), veio ${args.length}`,
            `${funcao.nome ?? "function"} expects ${funcao.params.length} argument(s), got ${args.length}`,
          );
        }
        const env: AmbienteProg = {
          vars: {},
          constantes: new Set<string>(),
          pai: funcao.env,
        };
        funcao.params.forEach((param, i) => {
          env.vars[param.nome] =
            i < args.length
              ? args[i]
              : avaliarProg(param.padrao as NoProg, env, ctx);
        });
        ctx.profundidade += 1;
        try {
          executarListaProg(funcao.corpo, env, ctx);
          return null;
        } catch (sinal) {
          const s = sinal as SinalProg;
          if (s && s.__sinal === "retorno") return s.valor ?? null;
          throw sinal;
        } finally {
          ctx.profundidade -= 1;
        }
      }
      function metodoProg(
        objeto: ValorProg,
        nome: string,
        args: ValorProg[],
      ): ValorProg {
        const metodo = semAcento(nome);
        if (typeof objeto === "string") {
          if (["upper", "maiusculas"].includes(metodo))
            return objeto.toUpperCase();
          if (["lower", "minusculas"].includes(metodo))
            return objeto.toLowerCase();
          if (["strip", "trim"].includes(metodo)) return objeto.trim();
          if (metodo === "split") return objeto.split(String(args[0] ?? " "));
          if (metodo === "replace") {
            return objeto.replaceAll(
              String(args[0] ?? ""),
              String(args[1] ?? ""),
            );
          }
          if (["includes", "contem"].includes(metodo)) {
            return objeto.includes(String(args[0] ?? ""));
          }
        }
        if (Array.isArray(objeto)) {
          if (["push", "append", "adicionar"].includes(metodo)) {
            objeto.push(...args);
            return objeto;
          }
          if (["pop", "remover"].includes(metodo)) return objeto.pop() ?? null;
          if (["join", "juntar"].includes(metodo)) {
            return objeto
              .map((item) => formatarProg(item))
              .join(String(args[0] ?? ", "));
          }
          if (["includes", "contem"].includes(metodo))
            return objeto.includes(args[0]);
          if (["sort", "ordenar"].includes(metodo)) {
            objeto.sort((a, b) =>
              typeof a === "number" && typeof b === "number"
                ? a - b
                : String(a).localeCompare(String(b)),
            );
            return objeto;
          }
        }
        if (
          objeto &&
          typeof objeto === "object" &&
          ehFuncaoProg((objeto as Record<string, ValorProg>)[nome] as ValorProg)
        ) {
          return (objeto as Record<string, ValorProg>)[nome] as ValorProg;
        }
        throw erroProg(
          `${tipoProg(objeto)} não tem método ${nome}`,
          `${tipoProg(objeto)} has no method ${nome}`,
        );
      }
      const funcoesEmbutidasProg: Record<
        string,
        (args: ValorProg[], ctx: CtxProg) => ValorProg
      > = {
        print: (args: ValorProg[], ctx: CtxProg) => {
          if (ctx.saida.length >= 200) {
            throw erroProg(
              "saída longa demais (200 linhas)",
              "output too long (200 lines)",
            );
          }
          ctx.saida.push(args.map((a) => formatarProg(a)).join(" "));
          return null;
        },
        imprima: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.print(args, ctx),
        input: () => {
          throw erroProg(
            'input vai direto na linha: nome = input("Seu nome? ")',
            'input goes straight in the line: name = input("Your name? ")',
          );
        },
        ler: (args: ValorProg[], ctx: CtxProg) =>
          (
            funcoesEmbutidasProg.input as (
              a: ValorProg[],
              c: CtxProg,
            ) => ValorProg
          )(args, ctx),
        len: (args: ValorProg[]) => {
          const v = args[0];
          if (typeof v === "string" || Array.isArray(v)) return v.length;
          if (v && typeof v === "object") return Object.keys(v).length;
          throw erroProg(
            `len precisa de texto ou lista, veio ${tipoProg(v)}`,
            `len needs a string or list, got ${tipoProg(v)}`,
          );
        },
        tamanho: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.len(args, ctx),
        upper: (args: ValorProg[]) => String(args[0] ?? "").toUpperCase(),
        maiusculas: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.upper(args, ctx),
        lower: (args: ValorProg[]) => String(args[0] ?? "").toLowerCase(),
        minusculas: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.lower(args, ctx),
        type: (args: ValorProg[]) => tipoProg(args[0]),
        tipo: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.type(args, ctx),
        str: (args: ValorProg[]) => formatarProg(args[0]),
        texto: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.str(args, ctx),
        int: (args: ValorProg[]) => {
          const v = Math.trunc(Number(args[0]));
          if (Number.isNaN(v)) {
            throw erroProg(
              `não dá pra virar inteiro: ${formatarProg(args[0], true)}`,
              `cannot convert to integer: ${formatarProg(args[0], true)}`,
            );
          }
          return v;
        },
        inteiro: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.int(args, ctx),
        float: (args: ValorProg[]) => {
          const v = Number(String(args[0]).replace(",", "."));
          if (Number.isNaN(v)) {
            throw erroProg(
              `não dá pra virar número: ${formatarProg(args[0], true)}`,
              `cannot convert to number: ${formatarProg(args[0], true)}`,
            );
          }
          return v;
        },
        decimal: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.float(args, ctx),
        bool: (args: ValorProg[]) => verdadeiroProg(args[0]),
        booleano: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.bool(args, ctx),
        range: (args: ValorProg[]) => {
          const [de, ate, passo] =
            args.length === 1
              ? [0, args[0], 1]
              : [args[0], args[1], args[2] ?? 1];
          const inicio = numeroProg(de, "range");
          const fim = numeroProg(ate, "range");
          const salto = numeroProg(passo, "range");
          if (salto === 0)
            throw erroProg("range com passo zero", "range with zero step");
          const lista: number[] = [];
          for (let v = inicio; salto > 0 ? v < fim : v > fim; v += salto) {
            lista.push(v);
            if (lista.length > 10000) {
              throw erroProg("range grande demais", "range too large");
            }
          }
          return lista;
        },
        intervalo: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.range(args, ctx),
        abs: (args: ValorProg[]) => Math.abs(numeroProg(args[0], "abs")),
        sqrt: (args: ValorProg[]) => Math.sqrt(numeroProg(args[0], "sqrt")),
        raiz: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.sqrt(args, ctx),
        round: (args: ValorProg[]) => Math.round(numeroProg(args[0], "round")),
        arredondar: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.round(args, ctx),
        min: (args: ValorProg[]) =>
          Math.min(...args.flat().map((v) => numeroProg(v, "min"))),
        menor: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.min(args, ctx),
        max: (args: ValorProg[]) =>
          Math.max(...args.flat().map((v) => numeroProg(v, "max"))),
        maior: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.max(args, ctx),
        sum: (args: ValorProg[]) => {
          const lista = Array.isArray(args[0]) ? args[0] : args;
          return lista.reduce(
            (total: number, v: ValorProg) => total + numeroProg(v, "sum"),
            0,
          );
        },
        soma: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.sum(args, ctx),
        sorted: (args: ValorProg[]) => {
          if (!Array.isArray(args[0])) {
            throw erroProg("sorted precisa de lista", "sorted needs a list");
          }
          return [...args[0]].sort((a, b) =>
            typeof a === "number" && typeof b === "number"
              ? a - b
              : String(a).localeCompare(String(b)),
          );
        },
        ordenar: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.sorted(args, ctx),
        reversed: (args: ValorProg[]) =>
          Array.isArray(args[0])
            ? [...args[0]].reverse()
            : [...String(args[0] ?? "")].reverse().join(""),
        inverter: (args: ValorProg[], ctx: CtxProg) =>
          funcoesEmbutidasProg.reversed(args, ctx),
      };
      function avaliarProg(
        no: NoProg,
        env: AmbienteProg,
        ctx: CtxProg,
      ): ValorProg {
        ctx.passos += 1;
        if (ctx.passos > 50000) {
          throw erroProg(
            "passos demais (50 mil) — loop infinito?",
            "too many steps (50k) — infinite loop?",
          );
        }
        switch (no.tipo) {
          case "numero":
          case "texto":
          case "bool":
            return no.valor;
          case "nulo":
            return null;
          case "ftexto":
            return no.valor.replace(
              /\{([^{}]+)\}/g,
              (_m: string, expr: string) =>
                formatarProg(avaliarExpressaoProg(expr, env, ctx)),
            );
          case "lista":
            return no.itens.map((item) => avaliarProg(item, env, ctx));
          case "objeto":
            return Object.fromEntries(
              no.itens.map((item) => [
                item.chave,
                avaliarProg(item.valor, env, ctx),
              ]),
            );
          case "grupo":
            return avaliarProg(no.valor, env, ctx);
          case "nome":
            return lerNomeProg(env, no.nome);
          case "funcaoExpr":
            return {
              __progFuncao: true,
              nome: no.nome,
              params: no.params,
              corpo: no.corpo,
              env,
              fonte: null,
            };
          case "unario": {
            if (no.op === "not")
              return !verdadeiroProg(avaliarProg(no.valor, env, ctx));
            const v = numeroProg(avaliarProg(no.valor, env, ctx), no.op);
            return no.op === "-" ? -v : v;
          }
          case "incremento": {
            const atualValor = numeroProg(lerNomeProg(env, no.nome), no.nome);
            return atribuirProg(env, no.nome, atualValor + no.delta);
          }
          case "binario": {
            if (no.op === "and") {
              const esq = avaliarProg(no.esq, env, ctx);
              return verdadeiroProg(esq) ? avaliarProg(no.dir, env, ctx) : esq;
            }
            if (no.op === "or") {
              const esq = avaliarProg(no.esq, env, ctx);
              return verdadeiroProg(esq) ? esq : avaliarProg(no.dir, env, ctx);
            }
            return aplicarOperador(
              no.op,
              avaliarProg(no.esq, env, ctx),
              avaliarProg(no.dir, env, ctx),
            );
          }
          case "atribuicao": {
            let valor = avaliarProg(no.valor, env, ctx);
            if (no.op !== "=") {
              const atualValor =
                no.alvo.tipo === "nome"
                  ? lerNomeProg(env, no.alvo.nome)
                  : avaliarProg(no.alvo, env, ctx);
              valor = aplicarOperador(no.op.slice(0, -1), atualValor, valor);
            }
            if (no.alvo.tipo === "nome") {
              return atribuirProg(env, no.alvo.nome, valor);
            }
            const objeto = avaliarProg(no.alvo.objeto, env, ctx);
            if (no.alvo.tipo === "indice") {
              const indice = avaliarProg(no.alvo.indice, env, ctx);
              if (Array.isArray(objeto)) {
                objeto[
                  (indice as number) < 0
                    ? objeto.length + (indice as number)
                    : (indice as number)
                ] = valor;
                return valor;
              }
              if (objeto && typeof objeto === "object") {
                (objeto as Record<string, ValorProg>)[String(indice)] = valor;
                return valor;
              }
            }
            if (objeto && typeof objeto === "object") {
              (objeto as Record<string, ValorProg>)[
                (no.alvo as { nome: string }).nome
              ] = valor;
              return valor;
            }
            throw erroProg(
              `não dá pra atribuir em ${tipoProg(objeto)}`,
              `cannot assign into ${tipoProg(objeto)}`,
            );
          }
          case "indice": {
            const objeto = avaliarProg(no.objeto, env, ctx);
            const indice = avaliarProg(no.indice, env, ctx);
            if (typeof objeto === "string" || Array.isArray(objeto)) {
              const posicao =
                typeof indice === "number" && indice < 0
                  ? objeto.length + indice
                  : indice;
              if (!((posicao as number) in (objeto as object))) {
                throw erroProg(
                  `índice fora do alcance: ${formatarProg(indice)}`,
                  `index out of range: ${formatarProg(indice)}`,
                );
              }
              return objeto[posicao as number] as ValorProg;
            }
            if (objeto && typeof objeto === "object") {
              return (
                (objeto as Record<string, ValorProg>)[String(indice)] ?? null
              );
            }
            throw erroProg(
              `${tipoProg(objeto)} não tem índice`,
              `${tipoProg(objeto)} is not indexable`,
            );
          }
          case "fatia": {
            const objeto = avaliarProg(no.objeto, env, ctx);
            if (typeof objeto !== "string" && !Array.isArray(objeto)) {
              throw erroProg(
                "fatia precisa de texto ou lista",
                "slice needs a string or list",
              );
            }
            const de = no.de ? avaliarProg(no.de, env, ctx) : undefined;
            const ate = no.ate ? avaliarProg(no.ate, env, ctx) : undefined;
            return objeto.slice(
              de as number | undefined,
              ate as number | undefined,
            );
          }
          case "propriedade": {
            const objeto = avaliarProg(no.objeto, env, ctx);
            if (["length", "tamanho", "size"].includes(semAcento(no.nome))) {
              if (typeof objeto === "string" || Array.isArray(objeto)) {
                return objeto.length;
              }
            }
            if (objeto && typeof objeto === "object") {
              return (objeto as Record<string, ValorProg>)[no.nome] ?? null;
            }
            throw erroProg(
              `${tipoProg(objeto)} não tem propriedade ${no.nome}`,
              `${tipoProg(objeto)} has no property ${no.nome}`,
            );
          }
          case "chamada": {
            const args = no.args.map((arg) => avaliarProg(arg, env, ctx));
            if (no.funcao.tipo === "propriedade") {
              const objeto = avaliarProg(no.funcao.objeto, env, ctx);
              const metodo = metodoProg(objeto, no.funcao.nome, args);
              return ehFuncaoProg(metodo)
                ? chamarFuncaoProg(metodo, args, ctx)
                : metodo;
            }
            if (
              no.funcao.tipo === "nome" &&
              !buscarAmbiente(env, no.funcao.nome) &&
              !(no.funcao.nome in funcoesEmbutidasProg)
            ) {
              throw erroProg(
                `função desconhecida: ${no.funcao.nome} — cria com function ${no.funcao.nome}(x) { return x } ou tenta help programacao`,
                `unknown function: ${no.funcao.nome} — create it with function ${no.funcao.nome}(x) { return x } or try help programming`,
              );
            }
            const callee = avaliarProg(no.funcao, env, ctx);
            if (ehFuncaoProg(callee))
              return chamarFuncaoProg(callee, args, ctx);
            if (
              callee &&
              typeof callee === "object" &&
              "__embutida" in callee &&
              callee.__embutida
            ) {
              return (
                funcoesEmbutidasProg[(callee as EmbutidaProg).__embutida] as (
                  args: ValorProg[],
                  ctx: CtxProg,
                ) => ValorProg
              )(args, ctx);
            }
            const nome =
              no.funcao.tipo === "nome"
                ? no.funcao.nome
                : formatarProg(callee, true);
            throw erroProg(
              `função desconhecida: ${nome} — cria com function ${nome}(x) { return x } ou tenta help programacao`,
              `unknown function: ${nome} — create it with function ${nome}(x) { return x } or try help programming`,
            );
          }
          default:
            throw erroProg(
              `nó desconhecido: ${no.tipo}`,
              `unknown node: ${no.tipo}`,
            );
        }
      }
      function avaliarExpressaoProg(
        codigo: string,
        env: AmbienteProg,
        ctx: CtxProg,
      ): ValorProg {
        const stmts = analisarProg(codigo);
        if (stmts.length !== 1 || stmts[0]?.tipo !== "expressao") {
          throw erroProg("expressão inválida", "invalid expression");
        }
        return avaliarProg(
          (stmts[0] as Extract<NoProg, { tipo: "expressao" }>).expr,
          env,
          ctx,
        );
      }
      function executarNoProg(
        no: NoProg,
        env: AmbienteProg,
        ctx: CtxProg,
      ): ValorProg {
        ctx.passos += 1;
        if (ctx.passos > 50000) {
          throw erroProg(
            "passos demais (50 mil) — loop infinito?",
            "too many steps (50k) — infinite loop?",
          );
        }
        switch (no.tipo) {
          case "expressao":
            return avaliarProg(no.expr, env, ctx);
          case "declaracao": {
            let ultimo: ValorProg = null;
            for (const item of no.itens) {
              if (
                item.nome in env.vars &&
                env === ambienteGlobalProg &&
                no.constante
              ) {
                throw erroProg(
                  `${item.nome} já existe — const não redefine`,
                  `${item.nome} already exists — const cannot redefine`,
                );
              }
              ultimo = avaliarProg(item.valor, env, ctx);
              env.vars[item.nome] = ultimo;
              if (no.constante) env.constantes.add(item.nome);
              else env.constantes.delete(item.nome);
              if (env === ambienteGlobalProg && typeof ultimo === "number") {
                escopoMatematica[item.nome] = ultimo;
              }
            }
            return ultimo;
          }
          case "se":
            return executarListaProg(
              verdadeiroProg(avaliarProg(no.condicao, env, ctx))
                ? no.entao
                : (no.senao ?? []),
              env,
              ctx,
            );
          case "paraCada": {
            const iteravel = avaliarProg(no.iteravel, env, ctx);
            const itens =
              typeof iteravel === "string" ? [...iteravel] : iteravel;
            if (!Array.isArray(itens)) {
              throw erroProg(
                `for precisa de lista ou texto, veio ${tipoProg(iteravel)}`,
                `for needs a list or string, got ${tipoProg(iteravel)}`,
              );
            }
            for (const item of itens) {
              atribuirProg(env, no.variavel, item);
              try {
                executarListaProg(no.corpo, env, ctx);
              } catch (sinal) {
                if ((sinal as SinalProg)?.__sinal === "pare") break;
                if ((sinal as SinalProg)?.__sinal === "continue") continue;
                throw sinal;
              }
            }
            return null;
          }
          case "paraContagem": {
            const de = numeroProg(avaliarProg(no.de, env, ctx), "for");
            const ate = numeroProg(avaliarProg(no.ate, env, ctx), "for");
            const passo = no.passo
              ? numeroProg(avaliarProg(no.passo, env, ctx), "for")
              : de <= ate
                ? 1
                : -1;
            if (passo === 0)
              throw erroProg("for com passo zero", "for with zero step");
            for (let v = de; passo > 0 ? v <= ate : v >= ate; v += passo) {
              atribuirProg(env, no.variavel, v);
              try {
                executarListaProg(no.corpo, env, ctx);
              } catch (sinal) {
                if ((sinal as SinalProg)?.__sinal === "pare") break;
                if ((sinal as SinalProg)?.__sinal === "continue") continue;
                throw sinal;
              }
            }
            return null;
          }
          case "paraJs": {
            if (no.inicio) executarNoProg(no.inicio, env, ctx);
            while (verdadeiroProg(avaliarProg(no.condicao, env, ctx))) {
              try {
                executarListaProg(no.corpo, env, ctx);
              } catch (sinal) {
                if ((sinal as SinalProg)?.__sinal === "pare") break;
                if ((sinal as SinalProg)?.__sinal !== "continue") throw sinal;
              }
              if (no.passo) avaliarProg(no.passo, env, ctx);
            }
            return null;
          }
          case "enquanto":
            while (verdadeiroProg(avaliarProg(no.condicao, env, ctx))) {
              try {
                executarListaProg(no.corpo, env, ctx);
              } catch (sinal) {
                if ((sinal as SinalProg)?.__sinal === "pare") break;
                if ((sinal as SinalProg)?.__sinal !== "continue") throw sinal;
              }
            }
            return null;
          case "funcao": {
            const funcao: FuncaoProg = {
              __progFuncao: true,
              nome: no.nome,
              params: no.params,
              corpo: no.corpo,
              env,
              fonte: no.fonte,
            };
            atribuirProg(env, no.nome, funcao);
            return funcao;
          }
          case "retorno":
            throw {
              __sinal: "retorno",
              valor: avaliarProg(no.valor, env, ctx),
            };
          case "pare":
            throw { __sinal: "pare" };
          case "continue":
            throw { __sinal: "continue" };
          default:
            throw erroProg(
              `declaração desconhecida: ${no.tipo}`,
              `unknown statement: ${no.tipo}`,
            );
        }
      }
      function executarListaProg(
        stmts: NoProg[],
        env: AmbienteProg,
        ctx: CtxProg,
        topo = false,
      ): ValorProg {
        let ultimo: ValorProg = null;
        for (const no of stmts) {
          ultimo = executarNoProg(no, env, ctx);
          if (!topo) continue;
          // No nível de cima, resultado aparece como no REPL:
          // expressão ganha "← valor", atribuição confirma o valor
          // e função definida avisa. print já imprimiu, não repete.
          if (no.tipo === "expressao" && no.expr.tipo !== "atribuicao") {
            if (ultimo !== null && ultimo !== undefined) {
              ctx.saida.push(`${cor.cinza("← ")}${formatarProg(ultimo, true)}`);
            }
          } else if (
            (no.tipo === "expressao" &&
              no.expr.tipo === "atribuicao" &&
              no.expr.alvo.tipo === "nome") ||
            no.tipo === "declaracao"
          ) {
            const nome =
              no.tipo === "declaracao"
                ? (no.itens[no.itens.length - 1] as { nome: string }).nome
                : (no as { expr: { alvo: { nome: string } } }).expr.alvo.nome;
            ctx.saida.push(`${nome} = ${formatarProg(ultimo, true)}`);
          } else if (no.tipo === "funcao") {
            ctx.saida.push(
              cor.cinza(
                en()
                  ? `function ${no.nome} defined — try ${no.nome}(...)`
                  : `função ${no.nome} definida — tenta ${no.nome}(...)`,
              ),
            );
          }
        }
        return ultimo;
      }
      function executarCodigoProg(codigo: string): string {
        const ctx: CtxProg = { saida: [], passos: 0, profundidade: 0 };
        try {
          executarListaProg(
            analisarProg(codigo),
            ambienteGlobalProg,
            ctx,
            true,
          );
        } catch (sinal) {
          if ((sinal as SinalProg)?.__sinal === "retorno") {
            throw erroProg(
              "return só dentro de função",
              "return only works inside a function",
            );
          }
          if (
            (sinal as SinalProg)?.__sinal === "pare" ||
            (sinal as SinalProg)?.__sinal === "continue"
          ) {
            throw erroProg(
              "break/continue só dentro de for/while",
              "break/continue only work inside for/while",
            );
          }
          // Saída parcial antes do erro não se perde.
          if (ctx.saida.length)
            (sinal as ErroProg).saidaParcial = ctx.saida.join("\n");
          throw sinal;
        }
        return ctx.saida.join("\n");
      }
      // input simulado sem travar: acha a chamada input(...) fora de
      // texto, pergunta na tela e a próxima linha digitada vira a
      // resposta (substituída como texto no código e executada).
      const PLACEHOLDER_INPUT = "\u0000resposta\u0000";
      function encontrarInput(
        codigo: string,
      ): { inicio: number; fim: number; argumento: string } | null {
        let aspas: string | null = null;
        for (let i = 0; i < codigo.length; i += 1) {
          const c = codigo[i];
          if (aspas) {
            if (c === "\\") i += 1;
            else if (c === aspas) aspas = null;
            continue;
          }
          if (c === "'" || c === '"' || c === "`") {
            aspas = c;
            continue;
          }
          const casa = codigo.slice(i).match(/^(input|ler|perguntar)\s*\(/i);
          if (!casa) continue;
          if (i > 0 && /[\p{L}\p{N}_$.]/u.test(codigo[i - 1])) continue;
          const abre = i + casa[0].length - 1;
          let profundidade = 0;
          let aspasInternas: string | null = null;
          for (let j = abre; j < codigo.length; j += 1) {
            const cj = codigo[j];
            if (aspasInternas) {
              if (cj === "\\") j += 1;
              else if (cj === aspasInternas) aspasInternas = null;
              continue;
            }
            if (cj === "'" || cj === '"' || cj === "`") aspasInternas = cj;
            else if (cj === "(") profundidade += 1;
            else if (cj === ")") {
              profundidade -= 1;
              if (profundidade === 0) {
                return {
                  inicio: i,
                  fim: j + 1,
                  argumento: codigo.slice(abre + 1, j),
                };
              }
            }
          }
          return null;
        }
        return null;
      }
      function processarProgramacao(codigo: string): null {
        const pedido = encontrarInput(codigo);
        if (pedido) {
          // Declarações antes do input rodam antes da pergunta, pra
          // não repetirem quando a resposta chegar. Bloco com ":"
          // não separa — input dentro de loop/if pede a resposta uma
          // vez e usa o mesmo valor (documentado no help).
          const antes = codigo.slice(0, pedido.inicio);
          const separador = antes.lastIndexOf(";");
          if (
            separador !== -1 &&
            !/^\s*(if|se|for|para|while|enquanto|function|def|funcao|função)\b/i.test(
              antes,
            ) &&
            !antes.includes(":")
          ) {
            processarProgramacao(antes.slice(0, separador));
            return processarProgramacao(codigo.slice(separador + 1));
          }
          let pergunta = en() ? "Type: " : "Digite: ";
          if (pedido.argumento.trim()) {
            try {
              const ctx: CtxProg = { saida: [], passos: 0, profundidade: 0 };
              pergunta = formatarProg(
                avaliarExpressaoProg(pedido.argumento, ambienteGlobalProg, ctx),
              );
            } catch {
              pergunta = pedido.argumento.trim().replace(/^["']|["']$/g, "");
            }
          }
          const resto =
            codigo.slice(0, pedido.inicio) +
            PLACEHOLDER_INPUT +
            codigo.slice(pedido.fim);
          aguardandoInput = { pergunta, resto };
          terminalLocal.aguardandoInput = { pergunta, resto };
          salvarEstado();
          imprimir(pergunta);
          return null;
        }
        try {
          const saida = executarCodigoProg(codigo);
          if (saida) imprimir(saida);
        } catch (erro) {
          const e = erro as ErroProg;
          if (e.saidaParcial) imprimir(e.saidaParcial);
          imprimir(
            cor.vermelho(
              en()
                ? `error: ${e.message} — try help programming`
                : `erro: ${e.message} — tenta help programacao`,
            ),
          );
        }
        salvarPrograma();
        return null;
      }
      function ehProgramacaoForte(texto: string) {
        const limpo = texto.trim();
        if (
          /^(let|const|var|if|se|for|para|while|enquanto|function|def|funcao|função|return|retorne|retorna|break|pare|continue|continuar)\b/i.test(
            limpo,
          )
        ) {
          return true;
        }
        if (
          /^(print|imprima|input|ler|perguntar|len|tamanho|upper|maiusculas|lower|minusculas|type|tipo|str|texto|int|inteiro|float|decimal|range|intervalo|sum|soma|sorted|ordenar|reversed|inverter)\s*\(/i.test(
            limpo,
          )
        ) {
          return true;
        }
        if (/^[A-Za-z_$][\w$]*\s*(\+\+|--)\s*$/.test(limpo)) return true;
        const atribuicao = limpo.match(
          /^([A-Za-z_$][\w$]*)\s*(\+|-|\*|\/|%)?=(?!=)\s*(.+)$/,
        );
        if (atribuicao) {
          const direita = atribuicao[3];
          // Frase da matemática continua da matemática (e sincroniza
          // a variável de volta): a = 15% de 200 · a = 2,5
          if (/%\s+(de|of)\s+/i.test(direita)) return false;
          if (/^[\d\s.,+\-*/^%()]+$/.test(direita) && direita.includes(",")) {
            return false;
          }
          return true;
        }
        const chamada = limpo.match(/^([A-Za-z_$][\w$]*)\s*\(/);
        if (chamada && ehFuncaoProg(variaveisProg[chamada[1]])) return true;
        if (/^(f?["'`]|\[)/.test(limpo)) return true;
        return false;
      }
      function ehProgramacao(texto: string) {
        if (ehProgramacaoForte(texto)) return true;
        const limpo = texto.trim();
        const inicio = limpo.match(/^([A-Za-z_$][\w$]*)/);
        if (inicio && inicio[1] in variaveisProg) return true;
        if (/^[A-Za-z_$][\w$]*\s*\(.*\)\s*$/.test(limpo)) return true;
        if (
          /(==|!=|>=|<=|&&|\|\|)/.test(limpo) ||
          /\b(and|or|not|nao|não)\b/i.test(limpo)
        ) {
          return true;
        }
        return false;
      }
      const textoAjudaProgramacao = () =>
        en()
          ? [
              "Basic programming, straight in the shell (Python/JS mix):",
              `  ${cor.azul('print("hi") · print(2 + 2) · print("x", 42)')}   print values`,
              `  ${cor.azul('name = "Bruno" · let age = 30 · const PI2 = 6.28')}   variables`,
              `  ${cor.azul("age + 1 · age >= 18 · name")}   expression shows its value`,
              `  ${cor.azul('if age >= 18: print("adult") else: print("minor")')}   if/else`,
              `  ${cor.azul("for i in range(5): print(i)")}   for (also for i = 1 to 5)`,
              `  ${cor.azul("x = 0; while x < 3: print(x); x += 1")}   while`,
              `  ${cor.azul("function double(x) { return x * 2 }")}   then double(21)`,
              `  ${cor.azul('len("abc") · upper(name) · lower(name) · type(age)')}   helpers`,
              `  ${cor.azul('name = input("Your name? ")')}   asks, next line is the answer`,
              `  ${cor.azul("list = [3, 1, 2] · list[0] · sum(list) · sorted(list)")}   lists`,
              `  ${cor.azul('print(f"hi {name}, age {age}")')}   f-string`,
              cor.cinza(
                "Variables and functions survive reloads. vars lists them. Errors print, terminal lives.",
              ),
            ].join("\n")
          : [
              "Programação básica, direto no shell (Python/JS misturado):",
              `  ${cor.azul('print("oi") · print(2 + 2) · print("x", 42)')}   imprime valores`,
              `  ${cor.azul('nome = "Bruno" · let idade = 30 · const PI2 = 6.28')}   variáveis`,
              `  ${cor.azul("idade + 1 · idade >= 18 · nome")}   expressão mostra o valor`,
              `  ${cor.azul('if idade >= 18: print("maior") else: print("menor")')}   if/else (se/senão também)`,
              `  ${cor.azul("for i in range(5): print(i)")}   for (também for i = 1 to 5)`,
              `  ${cor.azul("x = 0; while x < 3: print(x); x += 1")}   while (enquanto também)`,
              `  ${cor.azul("function dobro(x) { return x * 2 }")}   depois dobro(21)`,
              `  ${cor.azul('len("abc") · upper(nome) · lower(nome) · type(idade)')}   ajudantes (tamanho/tipo também)`,
              `  ${cor.azul('nome = input("Seu nome? ")')}   pergunta, a próxima linha é a resposta`,
              `  ${cor.azul("lista = [3, 1, 2] · lista[0] · sum(lista) · sorted(lista)")}   listas`,
              `  ${cor.azul('print(f"oi {nome}, idade {idade}")')}   f-string`,
              cor.cinza(
                "Variável e função sobrevivem ao reload. vars lista tudo. Erro imprime, terminal vive.",
              ),
            ].join("\n");
      // Funções salvas voltam definidas; input pendente volta esperando.
      for (const fonte of Object.values(terminalLocal.programa.funcoes)) {
        try {
          executarCodigoProg(fonte);
        } catch {
          /* fonte salva inválida: ignora, terminal abre mesmo assim */
        }
      }
      if (terminalLocal.aguardandoInput) {
        aguardandoInput = { ...terminalLocal.aguardandoInput };
        redesenhar();
      }

      // ---------- comandos ----------
      const normalizar = (s: string) =>
        s
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]/g, "");
      const acharProjeto = (alvo: string) => {
        const n = normalizar(alvo);
        if (!n) return null;
        return (
          projetos.find((p) => normalizar(p.nome) === n) ||
          projetos.find((p) => normalizar(p.nome).startsWith(n)) ||
          null
        );
      };
      const links: Record<string, string> = {
        github: "https://github.com/brunosrz",
        youtube: "https://www.youtube.com/@machiatodev",
        site: "https://brunosrz.com",
        bau: "https://github.com/brunosrz/bau-de-berries",
        ability: "https://github.com/brunosrz/AbilitySystem",
        bot: "https://github.com/vectora-workspace-ai/vectora-bot",
      };
      for (const p of projetos) links[normalizar(p.nome)] = p.href;

      function textoAjuda() {
        const linhas = en()
          ? [
              [null, "About"],
              ["about", "who Bruno is, in two lines"],
              ["whoami", "the short version"],
              [
                "projects [name]",
                "list projects, or detail one (projects briefingjs)",
              ],
              ["stack", "the full stack, by layer"],
              ["contact", "where to find me"],
              [null, "Math (no prefix needed)"],
              [
                "2+10 · 2x10 · sqrt(16)",
                "direct expression: log, roots, 5!, pi",
              ],
              ["rule 3 9 5", "rule of three (regra 3 9 5 works too)"],
              ["2x^2+3x-5=0", "quadratic equation, roots included"],
              ["help math", "full math syntax"],
              [null, "Programming"],
              ['print("hi") · print(2+2)', "print values, Python style"],
              ['name = "Bruno" · let age = 30', "variables that stick around"],
              ["if / for / while / function", "basic programming, right here"],
              ["help programming", "full programming syntax"],
              [null, "Play"],
              ["js <code>", "run JavaScript like the browser console (js 2+2)"],
              ["js", "enter JS mode — variables persist, .exit leaves"],
              ["briefingjs build", "simulate a briefingjs build of this lab"],
              ["open <target>", "open github, youtube, site or a project"],
              ["theme [light|dark]", "show or switch the site theme"],
              ["lang [pt|en]", "show or switch the language"],
              [null, "Shell"],
              ["echo <text>", "print text back"],
              ["date / time", "now, in your timezone"],
              ["history", "commands you ran (arrows navigate them)"],
              ["clear", "clear the screen (Ctrl+L too)"],
              ["joke", "a dev joke, no refunds"],
            ]
          : [
              [null, "Sobre"],
              ["sobre", "quem é o Bruno, em duas linhas"],
              ["whoami", "a versão curta"],
              [
                "projetos [nome]",
                "lista os projetos, ou detalha um (projetos briefingjs)",
              ],
              ["stack", "a stack completa, por camada"],
              ["contato", "onde me encontrar"],
              [null, "Matemática (sem prefixo)"],
              ["2+10 · 2x10 · sqrt(16)", "expressão direta: log, raiz, 5!, pi"],
              ["regra 3 9 5", "regra de três: 3 está pra 9, 5 está pra x"],
              ["2x^2+3x-5=0", "equação de segundo grau, com as raízes"],
              ["help matematica", "sintaxe completa da matemática"],
              [null, "Programação"],
              ['print("oi") · print(2+2)', "imprime valores, estilo Python"],
              [
                'nome = "Bruno" · let idade = 30',
                "variáveis que ficam guardadas",
              ],
              ["if / for / while / function", "programação básica, aqui mesmo"],
              ["help programacao", "sintaxe completa da programação"],
              [null, "Brincar"],
              [
                "js <código>",
                "roda JavaScript como o console do navegador (js 2+2)",
              ],
              ["js", "entra no modo JS — variáveis persistem, .exit sai"],
              ["briefingjs build", "simula um build do briefingjs neste lab"],
              ["abrir <alvo>", "abre github, youtube, site ou um projeto"],
              ["tema [claro|escuro]", "mostra ou troca o tema do site"],
              ["idioma [pt|en]", "mostra ou troca o idioma"],
              [null, "Shell"],
              ["eco <texto>", "imprime o texto de volta"],
              ["data / hora", "agora, no seu fuso"],
              ["historico", "comandos que você rodou (setas navegam)"],
              ["limpar", "limpa a tela (Ctrl+L também)"],
              ["piada", "piada de dev, sem reembolso"],
            ];
        const titulo = en()
          ? "Commands (Tab completes, ↑/↓ navigate history):"
          : "Comandos (Tab completa, ↑/↓ navegam o histórico):";
        return [
          titulo,
          ...linhas.map(([comando, descricao]) =>
            comando === null
              ? `\n${cor.cinza(descricao as string)}`
              : `  ${cor.azul(comando.padEnd(22))}${descricao}`,
          ),
        ].join("\n");
      }

      // Argumento solto de comando de programação: print oi imprime
      // "oi", upper bruno vira BRUNO, mas print nome usa a variável
      // se ela existir e print 2+2 calcula.
      const argumentoProg = (args: string): string | null => {
        const limpo = args.trim();
        if (!limpo) return null;
        if (/^(f?["'`(]|\[|-?\d)/.test(limpo)) return limpo;
        if (/^[A-Za-z_$][\w$]*$/.test(limpo) && limpo in variaveisProg) {
          return limpo;
        }
        if (/[+\-*/%^<>=!&|]/.test(limpo)) return limpo;
        return JSON.stringify(limpo);
      };
      const comandoProg = (nome: string): Comando => ({
        comArgumento: true,
        run: (args: string) => {
          const argumento = argumentoProg(args);
          if (argumento === null) return textoAjudaProgramacao();
          processarProgramacao(`${nome}(${argumento})`);
          return null;
        },
      });

      const comandos: Record<string, Comando> = {
        help: {
          alias: ["ajuda"],
          comArgumento: true,
          run: (args: string) => {
            const alvo = normalizar(args);
            if (alvo === "js") return textoAjudaJs();
            if (["matematica", "math", "calc", "calculadora"].includes(alvo)) {
              return textoAjudaMatematica();
            }
            if (
              [
                "programacao",
                "programming",
                "codigo",
                "code",
                "print",
              ].includes(alvo)
            ) {
              return textoAjudaProgramacao();
            }
            if (alvo === "briefingjs") return comandos.briefingjs.run("--help");
            return textoAjuda();
          },
        },
        sobre: {
          alias: ["about"],
          run: () =>
            en()
              ? "Bruno Soares, independent software engineer. Started in 2020; focused on applied AI and full-stack products.\nPrinciple: make the powerful parts useful, observable, and under human control."
              : "Bruno Soares, engenheiro de software independente. Comecei em 2020; foco em IA aplicada e produtos full stack.\nPrincípio: tornar o que é poderoso útil, observável e sob controle humano.",
        },
        whoami: {
          run: () =>
            en()
              ? `bruno soares (brunosrz) — independent software engineer\n${cor.cinza("you: curious visitor. welcome to the lab.")}`
              : `bruno soares (brunosrz) — engenheiro de software independente\n${cor.cinza("você: visitante curioso. bem-vindo ao laboratório.")}`,
        },
        projetos: {
          alias: ["projects", "projeto", "project"],
          comArgumento: true,
          run: (args: string) => {
            if (!args) {
              const linhas = projetos.map(
                (p) =>
                  `  ${cor.azul(p.nome.padEnd(16))}${cor.cinza(p.badges.join(", "))}`,
              );
              return [
                en()
                  ? "Projects (projects <name> for detail):"
                  : "Projetos (projetos <nome> pra detalhar):",
                ...linhas,
              ].join("\n");
            }
            const p = acharProjeto(args);
            if (!p)
              return en()
                ? `project not found: ${args} — try projects`
                : `projeto não encontrado: ${args} — tenta projetos`;
            return [
              `${cor.azul(p.nome)} ${cor.cinza(p.badges.join(", "))}`,
              t(useLab.getState().idioma, p.texto),
              `stack: ${p.stack}`,
              p.href,
            ].join("\n");
          },
        },
        stack: {
          run: () => {
            const camadas = en()
              ? [
                  [
                    "Languages",
                    "TypeScript, Rust, Python, C++, GDScript, HTML/CSS",
                  ],
                  [
                    "Frontend",
                    "React 19, TanStack Router/Query/Virtual, Vite, Tailwind v4",
                  ],
                  [
                    "UI",
                    "Radix, shadcn/ui (cva + clsx + tailwind-merge), Lucide, Motion",
                  ],
                  ["State/data", "Zustand + Immer, Zod, date-fns"],
                  [
                    "Backend",
                    "Nitro, Cloudflare Workers, Rust (Vectora domain)",
                  ],
                  ["Tools", "Bun, Monaco, xterm, pdfjs, dnd-kit, Paraglide"],
                  ["Tests", "Vitest, Testing Library, Playwright, pre-commit"],
                ]
              : [
                  [
                    "Linguagens",
                    "TypeScript, Rust, Python, C++, GDScript, HTML/CSS",
                  ],
                  [
                    "Frontend",
                    "React 19, TanStack Router/Query/Virtual, Vite, Tailwind v4",
                  ],
                  [
                    "UI",
                    "Radix, shadcn/ui (cva + clsx + tailwind-merge), Lucide, Motion",
                  ],
                  ["Estado/dados", "Zustand + Immer, Zod, date-fns"],
                  [
                    "Backend",
                    "Nitro, Cloudflare Workers, Rust (domínio do Vectora)",
                  ],
                  [
                    "Ferramentas",
                    "Bun, Monaco, xterm, pdfjs, dnd-kit, Paraglide",
                  ],
                  ["Testes", "Vitest, Testing Library, Playwright, pre-commit"],
                ];
            return camadas
              .map(([nome, itens]) => `  ${cor.azul(nome.padEnd(14))}${itens}`)
              .join("\n");
          },
        },
        contato: {
          alias: ["contact"],
          run: () =>
            en()
              ? "github.com/brunosrz · YouTube: brunosrz — open to new challenges\n(tip: open github)"
              : "github.com/brunosrz · YouTube: brunosrz — aberto a novos desafios\n(dica: abrir github)",
        },
        js: {
          alias: ["eval", "node", "repl"],
          comArgumento: true,
          run: (args: string) => {
            if (!args) {
              modoJs = true;
              return cor.cinza(
                en()
                  ? "JS mode — variables persist, console.log works. .exit leaves, help explains."
                  : "Modo JS — variáveis persistem, console.log funciona. .exit sai, help explica.",
              );
            }
            return rodarJs(args);
          },
        },
        matematica: {
          alias: ["math", "calc", "calculadora"],
          run: () => textoAjudaMatematica(),
        },
        regra: {
          alias: ["rule"],
          comArgumento: true,
          run: (args: string) => {
            try {
              return calcularMatematica(`regra ${args}`);
            } catch (erro) {
              return erroMatematica(erro as Error);
            }
          },
        },
        equacao: {
          alias: ["equation"],
          comArgumento: true,
          run: (args: string) => {
            if (!args) return textoAjudaMatematica();
            try {
              return calcularMatematica(args);
            } catch (erro) {
              return erroMatematica(erro as Error);
            }
          },
        },
        programacao: {
          alias: ["programming", "codigo", "code"],
          run: () => textoAjudaProgramacao(),
        },
        print: {
          alias: ["imprima"],
          comArgumento: true,
          run: (args: string) => {
            if (!args.trim()) return textoAjudaProgramacao();
            if (args.trim().startsWith("(")) {
              processarProgramacao(`print${args.trim()}`);
            } else {
              processarProgramacao(`print(${argumentoProg(args)})`);
            }
            return null;
          },
        },
        input: {
          alias: ["ler", "perguntar"],
          comArgumento: true,
          run: (args: string) => {
            const pergunta =
              argumentoProg(args) ??
              JSON.stringify(en() ? "Type: " : "Digite: ");
            processarProgramacao(`resposta = input(${pergunta})`);
            return null;
          },
        },
        len: { alias: ["tamanho"], ...comandoProg("len") },
        upper: { alias: ["maiusculas"], ...comandoProg("upper") },
        lower: { alias: ["minusculas"], ...comandoProg("lower") },
        type: { alias: ["tipo"], ...comandoProg("type") },
        variaveis: {
          alias: ["vars", "variables"],
          run: () => {
            const nomes = Object.keys(variaveisProg);
            if (!nomes.length) {
              return en()
                ? 'no variables yet — try name = "Bruno"'
                : 'nenhuma variável ainda — tenta nome = "Bruno"';
            }
            return nomes
              .map(
                (nome) =>
                  `  ${cor.azul(nome.padEnd(16))}${formatarProg(variaveisProg[nome], true)}${constantesProg.has(nome) ? cor.cinza(" (const)") : ""}`,
              )
              .join("\n");
          },
        },
        briefingjs: {
          comArgumento: true,
          run: (args: string) => {
            const sub = args.trim().toLowerCase();
            if (sub === "build" || sub.startsWith("build ")) {
              return (
                en()
                  ? [
                      `${cor.verde("$")} briefingjs build lab/html`,
                      "detecting project... plain HTML, no framework, no build step",
                      "capturing routes... / × mobile, tablet, laptop, widescreen (4 screens)",
                      "theme... 13 light variables · 13 dark, dark by default",
                      "components... repetition becomes one component, the rest is instances",
                      "proof... dist/html.txt written — a missing section is a proven bug, no need to open the .fig",
                      `output... dist/html.json + dist/html.fig ${cor.verde("✓")}`,
                    ]
                  : [
                      `${cor.verde("$")} briefingjs build lab/html`,
                      "detectando projeto... HTML puro, sem framework e sem etapa de build",
                      "capturando rotas... / × mobile, tablet, laptop, widescreen (4 telas)",
                      "theme... 13 variáveis claras · 13 escuras, padrão escuro",
                      "componentes... repetição vira componente uma vez, resto é instância",
                      "prova... dist/html.txt gerada — seção faltando é erro provado, sem abrir o .fig",
                      `saída... dist/html.json + dist/html.fig ${cor.verde("✓")}`,
                    ]
              ).join("\n");
            }
            if (sub === "prova" || sub === "proof") {
              return en()
                ? "The .txt proof is the fast check: if it comes out empty, broken, or with fewer sections and components than it should, the .fig is wrong too — no need to open it."
                : "A prova .txt é a checagem rápida: se sair vazia, bugada ou com menos seções e componentes do que deveria, o .fig também está errado — nem precisa abrir.";
            }
            if (sub === "" || sub === "--help" || sub === "help") {
              return en()
                ? "briefingjs — code ⇄ Figma\n  briefingjs build   simulate a build of this lab\n  briefingjs prova   what the .txt proof is for"
                : "briefingjs — código ⇄ Figma\n  briefingjs build   simula um build deste lab\n  briefingjs prova   pra que serve a prova .txt";
            }
            return en()
              ? `briefingjs: unknown command "${sub}" — try briefingjs --help`
              : `briefingjs: comando desconhecido "${sub}" — tenta briefingjs --help`;
          },
        },
        abrir: {
          alias: ["open"],
          comArgumento: true,
          run: (args: string) => {
            const url = links[normalizar(args)] || acharProjeto(args)?.href;
            if (!url) {
              return en()
                ? "usage: open github | youtube | site | <project>"
                : "uso: abrir github | youtube | site | <projeto>";
            }
            window.open(url, "_blank", "noopener");
            return `${en() ? "opening" : "abrindo"} ${url} …`;
          },
        },
        tema: {
          alias: ["theme"],
          comArgumento: true,
          run: (args: string) => {
            const mapa: Record<string, "claro" | "escuro"> = {
              claro: "claro",
              light: "claro",
              escuro: "escuro",
              dark: "escuro",
            };
            const alvo = normalizar(args);
            if (!alvo) {
              return en()
                ? `theme: ${useLab.getState().tema === "claro" ? "light" : "dark"} — use theme light|dark`
                : `tema: ${useLab.getState().tema} — use tema claro|escuro`;
            }
            const novo = mapa[alvo];
            if (!novo) {
              return en()
                ? `unknown theme: ${args} — light or dark`
                : `tema desconhecido: ${args} — claro ou escuro`;
            }
            aplicarTema(novo);
            return en()
              ? `theme: ${novo === "claro" ? "light" : "dark"}`
              : `tema: ${novo}`;
          },
        },
        idioma: {
          alias: ["lang", "language"],
          comArgumento: true,
          run: (args: string) => {
            const alvo = normalizar(args);
            if (!alvo) {
              return en()
                ? "language: en — use lang pt|en"
                : "idioma: pt — use idioma pt|en";
            }
            if (alvo !== "pt" && alvo !== "en") {
              return en()
                ? `unknown language: ${args} — pt or en`
                : `idioma desconhecido: ${args} — pt ou en`;
            }
            if (alvo === useLab.getState().idioma) {
              return en() ? "already in English" : "já está em português";
            }
            useLab.getState().set({ idioma: alvo as Idioma });
            const url = new URL(location.href);
            if (en()) url.searchParams.set("lang", "en");
            else url.searchParams.delete("lang");
            history.replaceState(null, "", url);
            return en() ? "language: en" : "idioma: pt";
          },
        },
        eco: {
          alias: ["echo"],
          comArgumento: true,
          run: (args: string) => args,
        },
        data: {
          alias: ["date"],
          run: () =>
            new Intl.DateTimeFormat(en() ? "en-US" : "pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date()),
        },
        hora: {
          alias: ["time"],
          run: () =>
            `${new Intl.DateTimeFormat(en() ? "en-US" : "pt-BR", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }).format(
              new Date(),
            )} ${cor.cinza(Intl.DateTimeFormat().resolvedOptions().timeZone)}`,
        },
        historico: {
          alias: ["history"],
          run: () =>
            historico.length
              ? historico
                  .map(
                    (c, i) => `  ${cor.cinza(String(i + 1).padStart(3))}  ${c}`,
                  )
                  .join("\n")
              : en()
                ? "history is empty"
                : "histórico vazio",
        },
        limpar: { alias: ["clear", "cls"], run: () => null },
        piada: {
          alias: ["joke"],
          run: () => {
            const piadas = en()
              ? [
                  "There are only 10 types of people: those who understand binary and those who don't.",
                  "A SQL query walks into a bar, sees two tables and asks: mind if I join you?",
                  "Why do programmers prefer dark mode? Because light attracts bugs.",
                  "It works on my machine — then we'll ship your machine.",
                ]
              : [
                  "Só existem 10 tipos de pessoas: as que entendem binário e as que não entendem.",
                  "Uma query SQL entra num bar, vê duas tabelas e pergunta: posso me juntar a vocês?",
                  "Por que programador prefere tema escuro? Porque luz atrai bug.",
                  "Na minha máquina funciona — então a gente entrega a sua máquina.",
                ];
            return piadas[Math.floor(Math.random() * piadas.length)];
          },
        },
        sudo: {
          comArgumento: true,
          run: () =>
            en()
              ? "brunosrz is not in the sudoers file. This incident will be reported.\n(kidding — you're in charge here: try js, that one really runs)"
              : "brunosrz não está no arquivo sudoers. Este incidente será reportado.\n(brincadeira — aqui quem manda é você: tenta js, esse roda de verdade)",
        },
        cafe: {
          alias: ["coffee"],
          run: () =>
            en()
              ? "error 418: I'm a teapot. Real coffee only outside the terminal."
              : "erro 418: sou um bule. Café de verdade só fora do terminal.",
        },
        ls: { run: () => "projetos/  playground/  sobre.txt  contato.txt" },
        pwd: { run: () => "/home/brunosrz/lab" },
        cd: {
          comArgumento: true,
          run: () =>
            en()
              ? "cd: already in the right place"
              : "cd: já estamos no lugar certo",
        },
        versao: {
          alias: ["version"],
          run: () =>
            en()
              ? "brunosrz lab 1.0 — plain HTML, vanilla JS, state that survives reloads"
              : "brunosrz lab 1.0 — HTML, JS vanilla, estado que sobrevive ao reload",
        },
        sair: {
          alias: ["exit", "quit"],
          run: () =>
            en()
              ? "there's nowhere to exit to: this is a portfolio. help lists what you can do in here."
              : "não tem pra onde sair: é um portfólio. help lista o que dá pra fazer aqui dentro.",
        },
      };
      const acharComando = (chave: string): Comando | null =>
        comandos[chave] ||
        Object.values(comandos).find((c) => c.alias?.includes(chave)) ||
        null;
      const nomesComandos = () => [
        ...Object.keys(comandos),
        ...Object.values(comandos).flatMap((c) => c.alias ?? []),
      ];

      function naoEncontrado(nome: string, texto: string) {
        // Matemática já foi tentada antes daqui; o que sobra com cara
        // de código é JavaScript: aponta pro js.
        if (/^[[{'"`]/.test(texto) || texto.includes("=>")) {
          return en()
            ? `command not found: ${nome} — that looks like code, try help programming or js ${texto}`
            : `comando não encontrado: ${nome} — isso tem cara de código, tenta help programacao ou js ${texto}`;
        }
        const chave = normalizar(nome);
        const parecido =
          chave.length >= 3
            ? nomesComandos().find((c) => c.startsWith(chave.slice(0, 3)))
            : null;
        const dica = parecido
          ? en()
            ? ` — did you mean ${parecido}?`
            : ` — você quis dizer ${parecido}?`
          : en()
            ? " — type help"
            : " — digite help";
        return (
          (en()
            ? `command not found: ${nome}`
            : `comando não encontrado: ${nome}`) + dica
        );
      }

      // Executa uma linha digitada; devolve true se limpou a tela
      // (aí o prompt não ganha a linha em branco de respiro).
      function executar(digitado: string): boolean {
        const texto = digitado.trim();
        // input() esperando: a linha é a resposta, não comando —
        // nem entra no histórico de comandos.
        if (aguardandoInput) {
          const pendente = aguardandoInput;
          aguardandoInput = null;
          terminalLocal.aguardandoInput = null;
          registrar("cmd", digitado);
          processarProgramacao(
            pendente.resto.replace(PLACEHOLDER_INPUT, JSON.stringify(digitado)),
          );
          return false;
        }
        if (texto && historico[historico.length - 1] !== texto) {
          historico.push(texto);
          if (historico.length > 100)
            historico.splice(0, historico.length - 100);
        }
        registrar("cmd", digitado);
        if (modoJs) {
          const saida = [".exit", "exit", "sair", ".sair", "quit"];
          if (saida.includes(texto.toLowerCase())) {
            modoJs = false;
            imprimir(
              cor.cinza(
                en()
                  ? "back to shell. Type help."
                  : "de volta ao shell. Digite help.",
              ),
            );
          } else if (["help", ".help", "ajuda"].includes(texto.toLowerCase())) {
            imprimir(textoAjudaJs());
          } else if (texto) {
            imprimir(rodarJs(texto));
          }
          return false;
        }
        if (!texto) return false;
        const espaco = texto.indexOf(" ");
        const nome = espaco === -1 ? texto : texto.slice(0, espaco);
        const args = espaco === -1 ? "" : texto.slice(espaco + 1).trim();
        const chave = nome === "?" ? "help" : normalizar(nome);
        if (["limpar", "clear", "cls"].includes(chave) && !args) {
          term.clear();
          terminalLocal.transcricao = [];
          terminalLocal.rascunho = "";
          terminalLocal.historico = [...historico];
          salvarEstado();
          return true;
        }
        // Programação forte vem antes de comando e matemática:
        // print("oi"), nome = "Bruno", if/for/while/function e
        // chamada de função definida não são comando do shell.
        if (ehProgramacaoForte(texto)) {
          processarProgramacao(texto);
          return false;
        }
        const comando = acharComando(chave);
        if (!comando) {
          // Sem comando, expressão matemática calcula direto —
          // 2+10 não precisa mais do js na frente.
          if (ehMatematica(texto)) {
            try {
              imprimir(calcularMatematica(texto));
            } catch (erro) {
              imprimir(erroMatematica(erro as Error));
            }
            return false;
          }
          if (ehProgramacao(texto)) {
            processarProgramacao(texto);
            return false;
          }
          imprimir(naoEncontrado(nome, texto));
          return false;
        }
        const resposta = comando.run(args);
        if (resposta) imprimir(resposta);
        return false;
      }

      // Tab completa comando e subargumento conhecido; com vários
      // candidatos, completa o prefixo comum ou lista as opções.
      const subCompletaveis: Record<string, () => string[]> = {
        projetos: () => projetos.map((p) => p.nome),
        projects: () => projetos.map((p) => p.nome),
        abrir: () => [
          "github",
          "youtube",
          "site",
          ...projetos.map((p) => p.nome),
        ],
        open: () => [
          "github",
          "youtube",
          "site",
          ...projetos.map((p) => p.nome),
        ],
        tema: () => ["claro", "escuro"],
        theme: () => ["light", "dark"],
        idioma: () => ["pt", "en"],
        lang: () => ["pt", "en"],
        briefingjs: () => ["build", "prova", "--help"],
        help: () => ["js", "matematica", "programacao", "briefingjs"],
        ajuda: () => ["js", "matematica", "programacao", "briefingjs"],
      };
      function completar() {
        if (modoJs) return;
        const parcial = linha.trimStart();
        if (!parcial) return;
        const espaco = parcial.indexOf(" ");
        let base = "";
        let prefixo: string;
        let candidatos: string[];
        if (espaco === -1) {
          prefixo = parcial.toLowerCase();
          candidatos = nomesComandos().filter((c) => c.startsWith(prefixo));
        } else {
          const nome = parcial.slice(0, espaco).toLowerCase();
          const opcoes = subCompletaveis[nome]?.();
          if (!opcoes) return;
          base = `${nome} `;
          prefixo = parcial.slice(espaco + 1).toLowerCase();
          candidatos = opcoes.filter((c) =>
            c.toLowerCase().startsWith(prefixo),
          );
        }
        if (!candidatos.length) return;
        const aplicar = (valor: string) => definirLinha(valor);
        if (candidatos.length === 1) {
          const unico = candidatos[0] as string;
          const espacoFinal =
            espaco === -1 && comandos[unico]?.comArgumento ? " " : "";
          aplicar(base + unico + espacoFinal);
          return;
        }
        let comum = candidatos[0] as string;
        for (const c of candidatos) {
          while (comum && !c.toLowerCase().startsWith(comum.toLowerCase())) {
            comum = comum.slice(0, -1);
          }
        }
        if (comum.length > prefixo.length) {
          aplicar(base + comum);
          return;
        }
        term.write(`\r\n${cor.cinza(candidatos.join("  "))}\r\n`);
        redesenhar();
      }

      // Edição de linha de verdade: cursor anda com ←/→ (e Home/End,
      // Ctrl+A/E, Ctrl+←/→ por palavra), inserir e apagar acontecem
      // onde o cursor está. Sequência de escape nunca vira texto.
      const moverCursor = (novo: number) => {
        cursor = Math.max(0, Math.min(novo, [...linha].length));
        redesenhar();
      };
      const inicioPalavra = (de: number) => {
        const pontos = [...linha];
        let i = de;
        while (i > 0 && pontos[i - 1] === " ") i -= 1;
        while (i > 0 && pontos[i - 1] !== " ") i -= 1;
        return i;
      };
      const fimPalavra = (de: number) => {
        const pontos = [...linha];
        let i = de;
        while (i < pontos.length && pontos[i] === " ") i += 1;
        while (i < pontos.length && pontos[i] !== " ") i += 1;
        return i;
      };
      function tratarEscape(sequencia: string) {
        // CSI: ESC [ parâmetros final · SS3: ESC O final · Alt+tecla.
        const csi = sequencia.match(/^\x1b\[([0-9;]*)([~A-Za-z])$/);
        const ss3 = sequencia.match(/^\x1bO([A-Za-z])$/);
        const final = csi?.[2] ?? ss3?.[1];
        const parametros = csi?.[1] ?? "";
        if (final === "A") {
          if (historico.length && indiceHistorico < historico.length - 1) {
            if (indiceHistorico === -1) rascunho = linha;
            indiceHistorico += 1;
            definirLinha(historico[historico.length - 1 - indiceHistorico]);
          }
        } else if (final === "B") {
          if (indiceHistorico >= 0) {
            indiceHistorico -= 1;
            definirLinha(
              indiceHistorico === -1
                ? rascunho
                : historico[historico.length - 1 - indiceHistorico],
            );
          }
        } else if (final === "C") {
          moverCursor(
            parametros.includes(";5") ? fimPalavra(cursor) : cursor + 1,
          );
        } else if (final === "D") {
          moverCursor(
            parametros.includes(";5") ? inicioPalavra(cursor) : cursor - 1,
          );
        } else if (
          final === "H" ||
          sequencia === "\x1b[1~" ||
          sequencia === "\x1b[7~"
        ) {
          moverCursor(0);
        } else if (
          final === "F" ||
          sequencia === "\x1b[4~" ||
          sequencia === "\x1b[8~"
        ) {
          moverCursor([...linha].length);
        } else if (sequencia === "\x1b[3~") {
          // Delete: apaga o caractere sob o cursor.
          const pontos = [...linha];
          if (cursor < pontos.length) {
            pontos.splice(cursor, 1);
            definirLinha(pontos.join(""), cursor);
          }
        } else if (sequencia === "\x1bb") {
          moverCursor(inicioPalavra(cursor));
        } else if (sequencia === "\x1bf") {
          moverCursor(fimPalavra(cursor));
        } else if (sequencia === "\x1b\x7f") {
          const alvo = inicioPalavra(cursor);
          const pontos = [...linha];
          pontos.splice(alvo, cursor - alvo);
          definirLinha(pontos.join(""), alvo);
        }
        // Qualquer outra sequência (F1, Insert...) é ignorada.
      }
      term.onData((dados) => {
        let i = 0;
        while (i < dados.length) {
          if (dados[i] === "\x1b") {
            const resto = dados.slice(i);
            const casa =
              resto.match(/^\x1b\[[0-9;]*[~A-Za-z]/) ||
              resto.match(/^\x1bO[A-Za-z]/) ||
              resto.match(/^\x1b[\s\S]/);
            if (!casa) break;
            tratarEscape(casa[0]);
            i += casa[0].length;
            continue;
          }
          const tecla = String.fromCodePoint(dados.codePointAt(i) as number);
          i += tecla.length;
          if (tecla === "\r" || tecla === "\n") {
            const digitado = linha;
            term.write("\r\n");
            linha = "";
            cursor = 0;
            indiceHistorico = -1;
            rascunho = "";
            const limpo = executar(digitado);
            if (limpo) term.write(promptTexto());
            else prompt();
          } else if (tecla === "\x7f" || tecla === "\b") {
            if (cursor > 0) {
              const pontos = [...linha];
              pontos.splice(cursor - 1, 1);
              definirLinha(pontos.join(""), cursor - 1);
            }
          } else if (tecla === "\x03") {
            const digitado = linha;
            linha = "";
            cursor = 0;
            indiceHistorico = -1;
            term.write("^C");
            registrar("cmd", `${digitado}^C`);
            modoJs = false;
            aguardandoInput = null;
            terminalLocal.aguardandoInput = null;
            salvarEstado();
            prompt();
          } else if (tecla === "\x01") {
            moverCursor(0); // Ctrl+A
          } else if (tecla === "\x05") {
            moverCursor([...linha].length); // Ctrl+E
          } else if (tecla === "\x0b") {
            definirLinha([...linha].slice(0, cursor).join(""), cursor); // Ctrl+K
          } else if (tecla === "\x17") {
            const alvo = inicioPalavra(cursor); // Ctrl+W
            const pontos = [...linha];
            pontos.splice(alvo, cursor - alvo);
            definirLinha(pontos.join(""), alvo);
          } else if (tecla === "\x15") {
            definirLinha("", 0); // Ctrl+U
          } else if (tecla === "\x0c") {
            term.clear();
            terminalLocal.transcricao = [];
            salvarEstado();
            redesenhar();
          } else if (tecla === "\t") {
            completar();
          } else if (tecla >= " ") {
            const pontos = [...linha];
            pontos.splice(cursor, 0, tecla);
            indiceHistorico = -1;
            definirLinha(pontos.join(""), cursor + 1);
          }
        }
      });
    };
    void iniciar();
    return () => {
      cancelado = true;
      limpeza?.();
    };
  }, []);

  return (
    <div className="tab-painel pg-janela" data-painel="terminal">
      <div className="pg-topo">
        <span className="pg-titulo">~/brunosrz/playground/terminal</span>
        <span className="pg-meta">xterm.js</span>
      </div>
      <div id="xterm" ref={caixaRef} aria-label="Terminal interativo" />
      <p className="dica pg-status">
        {t(
          idioma,
          'Comandos: help, print("oi"), 2+10, projetos, briefingjs build',
        )}
      </p>
    </div>
  );
}
