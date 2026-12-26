import { useEffect, useRef, useState } from "react";
import { t } from "../data";
import { useLab, type Celula, type Idioma } from "../store";

// ---------- playground: jogo (Cobrinha do Bruno, portada) ----------
// Porte fiel do lab/html (que refez a Cobrinha em Godot dele,
// brunosrz/jogos-godot): tabuleiro quadriculado 18×18, começa com
// 3 células no centro subindo, pontos = tamanho da cobrinha,
// cronômetro com melhor tempo, espaço pausa (música junto) e as
// 3 músicas originais revezando a cada visita — convertidas pra
// Ogg leve e carregadas só ao jogar. A partida em andamento fica
// salva, como o save_player.cfg do original.
//
// Sistemas separados dentro do módulo: tabuleiro (geração de
// comidas/obstáculos nas quantidades configuradas), partida
// (passo, colisão, ritmo), recordes, áudio, render, HUD/opções
// e entrada (teclado/toque). Toda partida nasce pausada, com o
// tabuleiro já gerado: setas, WASD ou espaço continuam. Recorde
// e melhor tempo NÃO sobem durante a partida — consolidam só
// quando ela acaba (morte ou reiniciar), pra dar pra ver o
// recorde anterior e a evolução entre uma partida e outra.
const GRADE = 18;
const LIMITES = {
  comidas: { min: 1, max: 8 },
  obstaculos: { min: 0, max: 12 },
} as const;
const MUSICAS = [
  "/audio/musica-01.ogg",
  "/audio/musica-02.ogg",
  "/audio/musica-03.ogg",
];

type Fase = "pronto" | "jogando" | "pausado" | "fim";

interface Partida {
  cobra: Celula[];
  dir: Celula;
  fila: Celula[];
  comidas: Celula[];
  obstaculos: Celula[];
  tempo: number;
  fase: Fase;
  raf: number;
  ultimoQuadro: number;
  acumulador: number;
  recordesConsolidados: boolean;
  novoRecorde: boolean;
  novoMelhorTempo: boolean;
}

const limitar = (valor: number, min: number, max: number) =>
  Math.min(max, Math.max(min, valor));
const formatarTempo = (segundos: number) =>
  `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, "0")}`;

function textos(idioma: Idioma) {
  return idioma === "en"
    ? {
        alternar: {
          pronto: "Resume",
          jogando: "Pause",
          pausado: "Resume",
          fim: "Play again",
        },
        status: {
          pronto: "Paused — press the arrow keys, WASD, or space to continue.",
          jogando: "Go! Mind the obstacles.",
          pausado: "Paused — press the arrow keys, WASD, or space to continue.",
          fim: "Game over. Play again to beat your best.",
          fimRecorde: "New best! Play again and beat that one too.",
        },
        overlay: {
          pausado: "paused",
          instrucao: "press the arrow keys, WASD, or space to continue",
          fim: "game over",
          fimInstrucao: "space or Play again for a new match",
          recorde: "new best!",
        },
        mudo: "Unmute",
        som: "Mute",
      }
    : {
        alternar: {
          pronto: "Continuar",
          jogando: "Pausar",
          pausado: "Continuar",
          fim: "Jogar de novo",
        },
        status: {
          pronto: "Pausado — aperte as setas, WASD ou espaço para continuar.",
          jogando: "Vai! Cuidado com os obstáculos.",
          pausado: "Pausado — aperte as setas, WASD ou espaço para continuar.",
          fim: "Fim de jogo. Jogue de novo pra bater o recorde.",
          fimRecorde: "Novo recorde! Jogue de novo pra bater esse também.",
        },
        overlay: {
          pausado: "pausado",
          instrucao: "aperte as setas, WASD ou espaço para continuar",
          fim: "fim de jogo",
          fimInstrucao: "espaço ou Jogar de novo pra outra partida",
          recorde: "novo recorde!",
        },
        mudo: "Desmutar",
        som: "Mutar",
      };
}

export function Jogo() {
  const idioma = useLab((s) => s.idioma);
  const jogo = useLab((s) => s.jogo);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const partidaRef = useRef<Partida | null>(null);
  const ladoRef = useRef(0);
  const musicaRef = useRef<HTMLAudioElement | null>(null);
  const segundoExibidoRef = useRef(-1);
  const salvarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hud, setHud] = useState({
    pontos: 3,
    tempo: 0,
    fase: "pronto" as Fase,
    novoRecorde: false,
  });
  const txt = textos(idioma);

  const estadoJogo = () => useLab.getState().jogo;
  const gravarJogo = (patch: Partial<typeof jogo>) =>
    useLab.getState().set({ jogo: { ...estadoJogo(), ...patch } });

  // ----- tabuleiro: geração nas quantidades configuradas -----
  function celulasLivres({
    interior = false,
    longeDaCabeca = false,
  } = {}): Celula[] {
    const partida = partidaRef.current!;
    const ocupadas = new Set(
      [...partida.cobra, ...partida.comidas, ...partida.obstaculos].map(
        (p) => `${p.x},${p.y}`,
      ),
    );
    const cabeca = partida.cobra[0]!;
    const livres: Celula[] = [];
    for (let y = 0; y < GRADE; y++) {
      for (let x = 0; x < GRADE; x++) {
        if (
          interior &&
          (x === 0 || y === 0 || x === GRADE - 1 || y === GRADE - 1)
        )
          continue;
        if (ocupadas.has(`${x},${y}`)) continue;
        // Obstáculo novo não nasce colado na cabeça: sem morte
        // instantânea ao continuar nem armadilha sem saída.
        if (
          longeDaCabeca &&
          Math.abs(x - cabeca.x) + Math.abs(y - cabeca.y) <= 2
        )
          continue;
        livres.push({ x, y });
      }
    }
    return livres;
  }
  function sortearCelula(opcoes?: {
    interior?: boolean;
    longeDaCabeca?: boolean;
  }) {
    const livres = celulasLivres(opcoes);
    if (!livres.length) return null;
    return livres[Math.floor(Math.random() * livres.length)]!;
  }
  // Ajusta comidas/obstáculos no tabuleiro pra quantidade das
  // opções — vale na geração, ao restaurar e ao mexer no controle.
  function sincronizarEntidades() {
    const partida = partidaRef.current!;
    while (partida.comidas.length > estadoJogo().comidas) partida.comidas.pop();
    while (partida.comidas.length < estadoJogo().comidas) {
      const celula = sortearCelula();
      if (!celula) break;
      partida.comidas.push(celula);
    }
    while (partida.obstaculos.length > estadoJogo().obstaculos)
      partida.obstaculos.pop();
    while (partida.obstaculos.length < estadoJogo().obstaculos) {
      // Obstáculos fora das bordas, como no gerar_obstaculos() dele.
      const celula = sortearCelula({ interior: true, longeDaCabeca: true });
      if (!celula) break;
      partida.obstaculos.push(celula);
    }
  }

  // ----- partida: nascimento, restauração e permanência -----
  function novaPartida() {
    const meio = GRADE / 2;
    partidaRef.current = {
      cobra: [0, 1, 2].map((i) => ({ x: meio, y: meio + i })),
      dir: { x: 0, y: -1 },
      fila: [],
      comidas: [],
      obstaculos: [],
      tempo: 0,
      fase: "pronto",
      raf: 0,
      ultimoQuadro: 0,
      acumulador: 0,
      recordesConsolidados: false,
      novoRecorde: false,
      novoMelhorTempo: false,
    };
    // Tabuleiro gerado antes de andar: a tela de pausado já
    // mostra comidas e obstáculos da partida.
    sincronizarEntidades();
  }
  function restaurarPartida() {
    const salva = estadoJogo().partida;
    if (!salva) return false;
    novaPartida();
    const partida = partidaRef.current!;
    partida.cobra = salva.cobra.map((p) => ({ ...p }));
    partida.dir = { ...salva.dir };
    partida.comidas = salva.comidas.map((p) => ({ ...p }));
    partida.obstaculos = salva.obstaculos.map((p) => ({ ...p }));
    partida.tempo = salva.tempo;
    partida.fase = "pausado";
    sincronizarEntidades();
    return true;
  }
  function garantirPartida() {
    if (!partidaRef.current && !restaurarPartida()) novaPartida();
    return partidaRef.current!;
  }
  function gravarPartida() {
    const partida = partidaRef.current;
    if (!partida) return;
    gravarJogo({
      partida:
        partida.fase === "fim"
          ? null
          : {
              cobra: partida.cobra.map((p) => ({ ...p })),
              dir: { ...partida.dir },
              comidas: partida.comidas.map((p) => ({ ...p })),
              obstaculos: partida.obstaculos.map((p) => ({ ...p })),
              tempo: Math.round(partida.tempo * 10) / 10,
            },
    });
  }
  // Salvar agendado, como no lab/html: passo a passo não escreve
  // no localStorage a cada quadro; pausa/fim/saída gravam na hora.
  function salvarPartida(imediato = false) {
    if (salvarTimerRef.current) clearTimeout(salvarTimerRef.current);
    if (imediato) {
      salvarTimerRef.current = null;
      gravarPartida();
    } else {
      salvarTimerRef.current = setTimeout(() => {
        salvarTimerRef.current = null;
        gravarPartida();
      }, 250);
    }
  }

  // ----- recordes: só consolidam com a partida encerrada -----
  function consolidarRecordes() {
    const partida = partidaRef.current;
    if (!partida || partida.recordesConsolidados) return;
    partida.recordesConsolidados = true;
    partida.novoRecorde = partida.cobra.length > estadoJogo().recorde;
    const tempo = Math.round(partida.tempo * 10) / 10;
    partida.novoMelhorTempo = tempo > estadoJogo().melhorTempo;
    gravarJogo({
      recorde: partida.novoRecorde
        ? partida.cobra.length
        : estadoJogo().recorde,
      melhorTempo: partida.novoMelhorTempo ? tempo : estadoJogo().melhorTempo,
    });
  }

  // ----- áudio: música da visita, volume e mudo persistentes -----
  function garantirMusica() {
    if (!musicaRef.current) {
      musicaRef.current = new Audio(MUSICAS[estadoJogo().musica]);
      musicaRef.current.loop = true;
      musicaRef.current.preload = "auto";
    }
    musicaRef.current.volume = estadoJogo().volume;
    return musicaRef.current;
  }
  function tocarMusica() {
    if (estadoJogo().mudo || estadoJogo().volume === 0) return;
    garantirMusica()
      .play()
      .catch(() => {
        // Autoplay barrado: a música entra no próximo gesto.
      });
  }
  function pausarMusica() {
    musicaRef.current?.pause();
  }

  // ----- render -----
  function dimensionar() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const largura = canvas.clientWidth;
    if (!largura) return;
    ladoRef.current = largura;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(largura * dpr);
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function desenhar() {
    const partida = partidaRef.current;
    const canvas = canvasRef.current;
    const lado = ladoRef.current;
    if (!partida || !canvas || !lado) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const celula = lado / GRADE;
    // Quadriculado do original, escurecido pra paleta do site.
    for (let x = 0; x < GRADE; x++) {
      for (let y = 0; y < GRADE; y++) {
        ctx.fillStyle = (x + y) % 2 ? "#14171c" : "#191e26";
        ctx.fillRect(x * celula, y * celula, celula + 0.5, celula + 0.5);
      }
    }
    // Obstáculos cinza, como o Obstaculo.png dele.
    for (const obstaculo of partida.obstaculos) {
      ctx.fillStyle = "#808080";
      ctx.beginPath();
      ctx.roundRect(
        obstaculo.x * celula + 1,
        obstaculo.y * celula + 1,
        celula - 2,
        celula - 2,
        celula * 0.18,
      );
      ctx.fill();
    }
    // Comidas vermelhas com brilho contido.
    for (const comida of partida.comidas) {
      ctx.save();
      ctx.shadowColor = "rgba(239, 68, 68, 0.65)";
      ctx.shadowBlur = celula * 0.7;
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(
        (comida.x + 0.5) * celula,
        (comida.y + 0.5) * celula,
        celula * 0.32,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }
    // Cobrinha verde do sprite dele, cabeça com olhos.
    partida.cobra.forEach((parte, i) => {
      const margem = celula * 0.06;
      ctx.fillStyle =
        i === 0
          ? "#53ef87"
          : `rgba(83, 239, 135, ${Math.max(0.4, 0.92 - i * 0.03)})`;
      ctx.beginPath();
      ctx.roundRect(
        parte.x * celula + margem,
        parte.y * celula + margem,
        celula - margem * 2,
        celula - margem * 2,
        celula * 0.24,
      );
      ctx.fill();
      if (i === 0) {
        ctx.fillStyle = "#101013";
        for (const sinal of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(
            (parte.x + 0.5) * celula +
              partida.dir.x * celula * 0.16 -
              partida.dir.y * celula * 0.18 * sinal,
            (parte.y + 0.5) * celula +
              partida.dir.y * celula * 0.16 +
              partida.dir.x * celula * 0.18 * sinal,
            celula * 0.09,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
    });
    if (partida.fase === "jogando") return;
    const overlay = textos(useLab.getState().idioma).overlay;
    const titulo = partida.fase === "fim" ? overlay.fim : overlay.pausado;
    const subtitulo =
      partida.fase === "fim"
        ? partida.novoRecorde
          ? overlay.recorde
          : overlay.fimInstrucao
        : overlay.instrucao;
    ctx.fillStyle =
      partida.fase === "fim"
        ? "rgba(16, 16, 19, 0.55)"
        : "rgba(16, 16, 19, 0.48)";
    ctx.fillRect(0, 0, lado, lado);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fonteTitulo = Math.max(18, lado * 0.055);
    const fonteSub = Math.max(12.5, lado * 0.034);
    ctx.font = `500 ${fonteSub}px "JetBrains Mono", monospace`;
    const linhas: string[] = [];
    let linha = "";
    for (const palavra of subtitulo.split(" ")) {
      const candidata = linha ? `${linha} ${palavra}` : palavra;
      if (linha && ctx.measureText(candidata).width > lado * 0.86) {
        linhas.push(linha);
        linha = palavra;
      } else {
        linha = candidata;
      }
    }
    if (linha) linhas.push(linha);
    const alturaSub = linhas.length * fonteSub * 1.45;
    const topo = lado / 2 - (fonteTitulo + 14 + alturaSub) / 2;
    ctx.fillStyle = "#fafafa";
    ctx.font = `600 ${fonteTitulo}px "JetBrains Mono", monospace`;
    ctx.fillText(titulo, lado / 2, topo + fonteTitulo / 2);
    ctx.fillStyle = "rgba(250, 250, 250, 0.82)";
    ctx.font = `500 ${fonteSub}px "JetBrains Mono", monospace`;
    linhas.forEach((textoLinha, i) => {
      ctx.fillText(
        textoLinha,
        lado / 2,
        topo + fonteTitulo + 14 + fonteSub * 0.725 + i * fonteSub * 1.45,
      );
    });
  }

  // ----- HUD e opções -----
  function atualizarHud() {
    const partida = partidaRef.current;
    segundoExibidoRef.current = Math.floor(partida?.tempo ?? 0);
    setHud({
      pontos: partida?.cobra.length ?? 3,
      tempo: partida?.tempo ?? 0,
      fase: partida?.fase ?? "pronto",
      novoRecorde: partida?.novoRecorde ?? false,
    });
    desenhar();
  }
  function definirQuantidade(
    tipo: "comidas" | "obstaculos",
    valorBruto: string,
  ) {
    const { min, max } = LIMITES[tipo];
    const valor = Math.trunc(Number(valorBruto));
    gravarJogo({
      [tipo]: Number.isFinite(valor) ? limitar(valor, min, max) : min,
    });
    garantirPartida();
    sincronizarEntidades();
    salvarPartida();
    atualizarHud();
  }
  function definirVolume(valorBruto: string) {
    const valor = Number(valorBruto) / 100;
    const volume = Number.isFinite(valor) ? limitar(valor, 0, 1) : 0.5;
    gravarJogo({ volume, mudo: volume === 0 });
    if (musicaRef.current) musicaRef.current.volume = volume;
    if (volume === 0) pausarMusica();
    else if (partidaRef.current?.fase === "jogando") tocarMusica();
    atualizarHud();
  }
  function alternarMudo() {
    const mudo = !estadoJogo().mudo;
    gravarJogo({
      mudo,
      volume: !mudo && estadoJogo().volume === 0 ? 0.5 : estadoJogo().volume,
    });
    if (mudo) pausarMusica();
    else if (partidaRef.current?.fase === "jogando") tocarMusica();
    atualizarHud();
  }

  // ----- partida em movimento: passo, ritmo e fim -----
  function encerrarPartida() {
    const partida = partidaRef.current!;
    partida.fase = "fim";
    cancelAnimationFrame(partida.raf);
    pausarMusica();
    consolidarRecordes();
    salvarPartida(true);
    atualizarHud();
  }
  function passo() {
    const partida = partidaRef.current!;
    const proxima = partida.fila.shift();
    if (proxima) partida.dir = proxima;
    const cabeca = {
      x: partida.cobra[0]!.x + partida.dir.x,
      y: partida.cobra[0]!.y + partida.dir.y,
    };
    const comidaIndex = partida.comidas.findIndex(
      (c) => c.x === cabeca.x && c.y === cabeca.y,
    );
    const comeu = comidaIndex >= 0;
    const corpo = comeu ? partida.cobra : partida.cobra.slice(0, -1);
    if (
      cabeca.x < 0 ||
      cabeca.y < 0 ||
      cabeca.x >= GRADE ||
      cabeca.y >= GRADE ||
      corpo.some((p) => p.x === cabeca.x && p.y === cabeca.y) ||
      partida.obstaculos.some((p) => p.x === cabeca.x && p.y === cabeca.y)
    ) {
      encerrarPartida();
      return;
    }
    partida.cobra.unshift(cabeca);
    if (comeu) {
      partida.comidas.splice(comidaIndex, 1);
      sincronizarEntidades();
      if (!partida.comidas.length) {
        encerrarPartida(); // tabuleiro cheio: não há onde nascer comida
        return;
      }
    } else {
      partida.cobra.pop();
    }
    salvarPartida();
  }
  // Ritmo fixo do timer do original, acelerando de leve com o tamanho.
  const intervaloPasso = () =>
    Math.max(80, 160 - partidaRef.current!.cobra.length * 2);
  function laco(agora: number) {
    const partida = partidaRef.current;
    if (!partida || partida.fase !== "jogando") return;
    const dt = Math.min(agora - partida.ultimoQuadro, 250);
    partida.ultimoQuadro = agora;
    partida.tempo += dt / 1000;
    partida.acumulador += dt;
    let passos = 0;
    while (
      partida.acumulador >= intervaloPasso() &&
      partida.fase === "jogando" &&
      passos < 5
    ) {
      partida.acumulador -= intervaloPasso();
      passo();
      passos++;
    }
    if (passos === 5) partida.acumulador = 0;
    if (partida.fase !== "jogando") return;
    // HUD só quando algo muda: passo novo ou segundo virado.
    if (passos || Math.floor(partida.tempo) !== segundoExibidoRef.current)
      atualizarHud();
    partida.raf = requestAnimationFrame(laco);
  }

  // ----- fluxo: começar pausado, pausar, reiniciar -----
  function continuar() {
    const partida = garantirPartida();
    if (partida.fase === "jogando") return;
    if (partida.fase === "fim") {
      // Partida nova nasce pausada, tabuleiro já gerado.
      novaPartida();
      salvarPartida(true);
      atualizarHud();
      return;
    }
    partida.fase = "jogando";
    partida.ultimoQuadro = performance.now();
    partida.acumulador = 0;
    tocarMusica();
    atualizarHud();
    partida.raf = requestAnimationFrame(laco);
  }
  function pausar() {
    const partida = partidaRef.current;
    if (!partida || partida.fase !== "jogando") return;
    partida.fase = "pausado";
    cancelAnimationFrame(partida.raf);
    pausarMusica();
    salvarPartida(true);
    atualizarHud();
  }
  function alternar() {
    const partida = garantirPartida();
    if (partida.fase === "jogando") pausar();
    else continuar();
  }
  function reiniciar() {
    garantirPartida();
    cancelAnimationFrame(partidaRef.current!.raf);
    pausarMusica();
    // Reiniciar encerra a partida atual: recordes dela consolidam
    // antes da nova nascer pausada.
    consolidarRecordes();
    novaPartida();
    salvarPartida(true);
    dimensionar();
    atualizarHud();
  }
  function virar(dir: Celula) {
    const partida = garantirPartida();
    if (partida.fase === "fim") {
      continuar();
      return;
    }
    const referencia = partida.fila.at(-1) ?? partida.dir;
    const reverso = dir.x === -referencia.x && dir.y === -referencia.y;
    const igual = dir.x === referencia.x && dir.y === referencia.y;
    if (!reverso && !igual && partida.fila.length < 3) partida.fila.push(dir);
    if (partida.fase === "pronto" || partida.fase === "pausado") continuar();
  }

  // Entrada registrada uma vez, chamando sempre a versão atual
  // das ações (idioma/estado mudam sem re-registrar listener).
  const acoesRef = useRef({ alternar, virar, pausar, desenhar, dimensionar });
  acoesRef.current = { alternar, virar, pausar, desenhar, dimensionar };

  useEffect(() => {
    garantirPartida();
    dimensionar();
    atualizarHud();
    const canvas = canvasRef.current;
    const observador = canvas
      ? new ResizeObserver(() => {
          acoesRef.current.dimensionar();
          acoesRef.current.desenhar();
        })
      : null;
    if (canvas && observador) observador.observe(canvas);

    const DIRECOES: Record<string, Celula> = {
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      w: { x: 0, y: -1 },
      s: { x: 0, y: 1 },
      a: { x: -1, y: 0 },
      d: { x: 1, y: 0 },
    };
    const aoTeclar = (e: KeyboardEvent) => {
      // O painel só monta com a aba Jogo aberta, como o
      // estado.aba === "jogo" do lab/html.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const alvo = e.target;
      if (
        alvo instanceof HTMLElement &&
        alvo.closest("input, textarea, select, [contenteditable]")
      ) {
        return;
      }
      const dir = DIRECOES[e.key] ?? DIRECOES[e.key.toLowerCase()];
      if (dir) {
        e.preventDefault();
        if (!e.repeat) acoesRef.current.virar(dir);
      } else if (e.key === " " || e.key === "Enter") {
        // Espaço/Enter num botão focado já clica nele; não alternar duas vezes.
        if (alvo instanceof HTMLButtonElement || e.repeat) return;
        e.preventDefault();
        acoesRef.current.alternar();
      }
    };
    document.addEventListener("keydown", aoTeclar);

    let toque: { x: number; y: number } | null = null;
    const aoTocar = (e: TouchEvent) => {
      const toqueAtual = e.changedTouches[0]!;
      toque = { x: toqueAtual.clientX, y: toqueAtual.clientY };
    };
    const aoMoverToque = (e: TouchEvent) => e.preventDefault();
    const aoSoltarToque = (e: TouchEvent) => {
      if (!toque) return;
      const toqueAtual = e.changedTouches[0]!;
      const dx = toqueAtual.clientX - toque.x;
      const dy = toqueAtual.clientY - toque.y;
      toque = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
        acoesRef.current.alternar(); // toque curto: continuar/pausar
        return;
      }
      acoesRef.current.virar(
        Math.abs(dx) > Math.abs(dy)
          ? { x: Math.sign(dx), y: 0 }
          : { x: 0, y: Math.sign(dy) },
      );
    };
    canvas?.addEventListener("touchstart", aoTocar, { passive: true });
    canvas?.addEventListener("touchmove", aoMoverToque, { passive: false });
    canvas?.addEventListener("touchend", aoSoltarToque);

    const aoEsconder = () => {
      if (document.hidden) acoesRef.current.pausar();
    };
    document.addEventListener("visibilitychange", aoEsconder);

    return () => {
      // Trocar de aba pausa sem perder a partida, como no lab/html.
      const partida = partidaRef.current;
      if (partida) {
        if (partida.fase === "jogando") partida.fase = "pausado";
        cancelAnimationFrame(partida.raf);
      }
      pausarMusica();
      salvarPartida(true);
      observador?.disconnect();
      document.removeEventListener("keydown", aoTeclar);
      document.removeEventListener("visibilitychange", aoEsconder);
      canvas?.removeEventListener("touchstart", aoTocar);
      canvas?.removeEventListener("touchmove", aoMoverToque);
      canvas?.removeEventListener("touchend", aoSoltarToque);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trocar o idioma redesenha o overlay na língua nova.
  useEffect(() => {
    acoesRef.current.desenhar();
  }, [idioma]);

  const volume = Math.round(jogo.volume * 100);
  return (
    <div className="tab-painel pg-janela" data-painel="jogo">
      <div className="pg-topo">
        <span className="pg-titulo">
          {t(idioma, "~/brunosrz/playground/jogo")}
        </span>
        <span className="pg-meta">canvas</span>
      </div>
      <div className="jogo-grade">
        <div className="jogo-info">
          <h3>{t(idioma, "Cobrinha, a minha do Godot")}</h3>
          <p className="leitura">
            {t(
              idioma,
              "A Cobrinha que eu fiz na Godot, refeita aqui: tabuleiro 18×18, comidas e obstáculos configuráveis e as músicas originais revezando. Pontos são o tamanho dela; recorde, tempo e partida ficam salvos.",
            )}
          </p>
          <div className="jogo-placar">
            <div>
              <p className="jogo-rotulo">{t(idioma, "Pontos")}</p>
              <p className="jogo-numero" id="jogo-pontos">
                {hud.pontos}
              </p>
            </div>
            <div>
              <p className="jogo-rotulo">{t(idioma, "Recorde")}</p>
              {/* Recorde/melhor tempo exibidos são os da partida
                  anterior: os desta só entram quando ela acaba. */}
              <p className="jogo-numero" id="jogo-recorde">
                {jogo.recorde}
              </p>
            </div>
            <div>
              <p className="jogo-rotulo">{t(idioma, "Tempo")}</p>
              <p className="jogo-numero" id="jogo-tempo">
                {formatarTempo(hud.tempo)}
              </p>
            </div>
            <div>
              <p className="jogo-rotulo">{t(idioma, "Melhor tempo")}</p>
              <p className="jogo-numero" id="jogo-melhor-tempo">
                {formatarTempo(jogo.melhorTempo)}
              </p>
            </div>
          </div>
          <div className="jogo-opcoes">
            <label className="jogo-opcao">
              <span>{t(idioma, "Comidas")}</span>
              <input
                id="jogo-comidas"
                type="range"
                min={1}
                max={8}
                step={1}
                value={jogo.comidas}
                onChange={(e) => definirQuantidade("comidas", e.target.value)}
              />
              <output id="jogo-comidas-valor" htmlFor="jogo-comidas">
                {jogo.comidas}
              </output>
            </label>
            <label className="jogo-opcao">
              <span>{t(idioma, "Obstáculos")}</span>
              <input
                id="jogo-obstaculos"
                type="range"
                min={0}
                max={12}
                step={1}
                value={jogo.obstaculos}
                onChange={(e) =>
                  definirQuantidade("obstaculos", e.target.value)
                }
              />
              <output id="jogo-obstaculos-valor" htmlFor="jogo-obstaculos">
                {jogo.obstaculos}
              </output>
            </label>
            <label className="jogo-opcao">
              <span>Volume</span>
              <input
                id="jogo-volume"
                type="range"
                min={0}
                max={100}
                step={1}
                value={volume}
                onChange={(e) => definirVolume(e.target.value)}
              />
              <output id="jogo-volume-valor" htmlFor="jogo-volume">
                {volume}%
              </output>
            </label>
          </div>
          <div className="jogo-acoes">
            <button className="pg-acao" id="jogo-alternar" onClick={alternar}>
              {txt.alternar[hud.fase]}
            </button>
            <button
              className="pg-acao secundaria"
              id="jogo-reiniciar"
              onClick={reiniciar}
            >
              {t(idioma, "Reiniciar")}
            </button>
            <button
              className="pg-acao secundaria"
              id="jogo-mudo"
              onClick={alternarMudo}
            >
              {jogo.mudo ? txt.mudo : txt.som}
            </button>
          </div>
          <p className="dica" id="jogo-status" aria-live="polite">
            {hud.fase === "fim" && hud.novoRecorde
              ? txt.status.fimRecorde
              : txt.status[hud.fase]}
          </p>
        </div>
        <div className="jogo-palco">
          <canvas
            ref={canvasRef}
            id="jogo-canvas"
            tabIndex={0}
            aria-label={t(idioma, "Jogo da Cobrinha jogável")}
          />
        </div>
      </div>
    </div>
  );
}
