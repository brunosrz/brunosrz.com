import { useCallback, useEffect, useRef, useState } from "react";
import type * as MonacoNs from "monaco-editor";
import type { Node as TreeSitterNode } from "web-tree-sitter";
import { t } from "../data";
import { useLab, type Idioma } from "../store";
import { temaTerminal } from "./tema-terminal";
import "@xterm/xterm/css/xterm.css";

type Monaco = typeof MonacoNs;
type EditorMonaco = MonacoNs.editor.IStandaloneCodeEditor;
type TerminalSaida = InstanceType<typeof import("@xterm/xterm").Terminal>;
type FitSaida = InstanceType<typeof import("@xterm/addon-fit").FitAddon>;

type ArquivoId =
  "briefingjs" | "vectora" | "imagens" | "healthcheck" | "ability";
type Linguagem = "typescript" | "rust" | "python" | "go" | "gdscript";

interface ArquivoEditor {
  linguagem: Linguagem;
  codigo: string;
  codigoEn: string;
  saida?: string;
  saidaEn?: string;
}

const en = () => useLab.getState().idioma === "en";

// Arquivo atual vem da store (sobrevive ao desmonte da aba);
// valor fora da lista cai no briefingjs, como a sanitização dela.
function arquivoAtual(): ArquivoId {
  const salvo = useLab.getState().arquivo;
  return salvo in arquivos ? (salvo as ArquivoId) : "briefingjs";
}

// ---------- playground: Monaco ----------
// Porte fiel do lab/html (js/main.js): os cinco arquivos
// completos PT/EN e as saídas simuladas são os mesmos.
const arquivos: Record<ArquivoId, ArquivoEditor> = {
  briefingjs: {
    linguagem: "typescript",
    codigo: `// briefingjs — builder: código ⇄ Figma, sem redesenhar
// Sobe o app do jeito que ele já sobe, captura cada rota nos
// quatro tamanhos e reconhece componente por repetição de
// estrutura: componente uma vez, o resto vira instância.

const TAMANHOS = ["mobile", "tablet", "laptop", "widescreen"];

function capturar(projeto) {
  return {
    // Theme claro/escuro vira variável no Figma, não cor solta.
    theme: { claro: 13, escuro: 13 },
    nos: [
      { assinatura: "article.card", texto: "Vectora" },
      { assinatura: "article.card", texto: "briefingjs" },
      { assinatura: "article.card", texto: "bau-de-berries" },
      { assinatura: "article.card", texto: "hotel" },
      { assinatura: "article.card", texto: "Vectora Bot" },
      { assinatura: "article.card", texto: "AbilitySystem" },
      { assinatura: "button.primario", texto: "Contato" },
    ],
    telas: projeto.rotas.flatMap((rota) =>
      TAMANHOS.map((tamanho) => ({ rota, tamanho })),
    ),
  };
}

// Estrutura repetida = um componente com N instâncias;
// variante (badge âmbar, botão claro) não vira componente novo.
function reconhecerComponentes(nos) {
  const porAssinatura = new Map();
  for (const no of nos) {
    const atual = porAssinatura.get(no.assinatura) ?? [];
    atual.push(no.texto);
    porAssinatura.set(no.assinatura, atual);
  }
  return [...porAssinatura].map(([nome, instancias]) => ({
    nome,
    instancias: instancias.length,
  }));
}

export function build(projeto) {
  const bundle = capturar(projeto);
  const componentes = reconhecerComponentes(bundle.nos);
  return {
    projeto: projeto.nome,
    variaveis: bundle.theme,
    componentes,
    telas: bundle.telas,
    // Prova em .txt (pseudocódigo) antes de abrir o .fig:
    // se a prova sai vazia ou curta, o erro já está provado.
    prova: ["dist/html.txt", "dist/html.fig"],
  };
}

const resultado = build({ nome: "lab/html", rotas: ["/"] });
console.log("briefingjs build " + resultado.projeto);
console.log("telas: " + resultado.telas.length + " (rota × tamanho)");
for (const c of resultado.componentes) {
  console.log("componente " + c.nome + " ×" + c.instancias + " instâncias");
}
console.log(
  "variáveis: " +
    resultado.variaveis.claro +
    " claras / " +
    resultado.variaveis.escuro +
    " escuras",
);
console.log("prova: " + resultado.prova.join(" + "));`,
    codigoEn: `// briefingjs — builder: code ⇄ Figma, without redesigning
// Boots the app the way it already boots, captures each route
// at four sizes and recognizes components by repeated
// structure: component once, the rest becomes instances.

const SIZES = ["mobile", "tablet", "laptop", "widescreen"];

function capture(project) {
  return {
    // Light/dark theme becomes Figma variables, not loose color.
    theme: { light: 13, dark: 13 },
    nodes: [
      { signature: "article.card", text: "Vectora" },
      { signature: "article.card", text: "briefingjs" },
      { signature: "article.card", text: "bau-de-berries" },
      { signature: "article.card", text: "hotel" },
      { signature: "article.card", text: "Vectora Bot" },
      { signature: "article.card", text: "AbilitySystem" },
      { signature: "button.primary", text: "Contact" },
    ],
    screens: project.routes.flatMap((route) =>
      SIZES.map((size) => ({ route, size })),
    ),
  };
}

// Repeated structure = one component with N instances;
// a variant (amber badge, light button) is not a new component.
function recognizeComponents(nodes) {
  const bySignature = new Map();
  for (const node of nodes) {
    const current = bySignature.get(node.signature) ?? [];
    current.push(node.text);
    bySignature.set(node.signature, current);
  }
  return [...bySignature].map(([name, instances]) => ({
    name,
    instances: instances.length,
  }));
}

export function build(project) {
  const bundle = capture(project);
  const components = recognizeComponents(bundle.nodes);
  return {
    project: project.name,
    variables: bundle.theme,
    components,
    screens: bundle.screens,
    // Proof as .txt (pseudocode) before opening the .fig:
    // if the proof comes out empty or short, the bug is proven.
    proof: ["dist/html.txt", "dist/html.fig"],
  };
}

const result = build({ name: "lab/html", routes: ["/"] });
console.log("briefingjs build " + result.project);
console.log("screens: " + result.screens.length + " (route × size)");
for (const c of result.components) {
  console.log("component " + c.name + " ×" + c.instances + " instances");
}
console.log(
  "variables: " +
    result.variables.light +
    " light / " +
    result.variables.dark +
    " dark",
);
console.log("proof: " + result.proof.join(" + "));`,
  },
  vectora: {
    linguagem: "rust",
    codigo: `// Vectora — IA sob controle humano
// Backend de domínio em Rust: o agente planeja e executa,
// mas ferramenta de escrita só roda com aprovação humana.
// Cada passo vira evento observável — nada de caixa-preta
// mexendo no seu projeto sem você ver.

use std::collections::HashSet;

const PRINCIPIO: &str =
    "Tornar o que é poderoso útil, observável e sob controle humano.";

#[derive(Clone, Copy, PartialEq, Eq)]
enum Permissao {
    Leitura,
    Escrita,
}

struct Ferramenta {
    nome: &'static str,
    permissao: Permissao,
    descricao: &'static str,
}

// Evento é a trilha de auditoria: plano, execução e gate
// ficam registrados do mesmo jeito, sem exceção silenciosa.
enum Evento {
    Plano(String),
    Executada(&'static str, &'static str),
    Gate(&'static str),
    Concluido,
}

impl Evento {
    fn registrar(&self) {
        match self {
            Evento::Plano(tarefa) => println!("[plano] {tarefa}"),
            Evento::Executada(nome, descricao) => {
                println!("[ok] {nome} — {descricao}")
            }
            Evento::Gate(nome) => {
                println!("[gate] aguardando aprovação: {nome}")
            }
            Evento::Concluido => {
                println!("[concluído] tarefa entregue sob supervisão")
            }
        }
    }
}

enum Resultado {
    PausadoNoGate(&'static str),
    Concluido { eventos: usize },
}

struct Agente {
    ferramentas: Vec<Ferramenta>,
    aprovacoes: HashSet<&'static str>,
}

impl Agente {
    fn novo(aprovacoes: &[&'static str]) -> Self {
        Self {
            ferramentas: vec![
                Ferramenta {
                    nome: "ler_arquivo",
                    permissao: Permissao::Leitura,
                    descricao: "lê o arquivo alvo",
                },
                Ferramenta {
                    nome: "buscar_contexto",
                    permissao: Permissao::Leitura,
                    descricao: "procura usos e testes relacionados",
                },
                Ferramenta {
                    nome: "rodar_testes",
                    permissao: Permissao::Leitura,
                    descricao: "confere o estado antes de mexer",
                },
                Ferramenta {
                    nome: "editar_arquivo",
                    permissao: Permissao::Escrita,
                    descricao: "aplica a correção proposta",
                },
                Ferramenta {
                    nome: "abrir_pull_request",
                    permissao: Permissao::Escrita,
                    descricao: "publica a mudança pra revisão",
                },
            ],
            aprovacoes: aprovacoes.iter().copied().collect(),
        }
    }

    fn executar(&self, tarefa: &str) -> Resultado {
        let mut eventos = Vec::new();
        let mut emitir = |evento: Evento| {
            evento.registrar();
            eventos.push(evento);
        };

        emitir(Evento::Plano(tarefa.to_string()));
        for ferramenta in &self.ferramentas {
            let precisa_aprovar = ferramenta.permissao == Permissao::Escrita
                && !self.aprovacoes.contains(ferramenta.nome);
            if precisa_aprovar {
                // Sem aprovação, para e pergunta: não inventa
                // permissão nem segue no escuro.
                emitir(Evento::Gate(ferramenta.nome));
                return Resultado::PausadoNoGate(ferramenta.nome);
            }
            emitir(Evento::Executada(ferramenta.nome, ferramenta.descricao));
        }

        emitir(Evento::Concluido);
        Resultado::Concluido {
            eventos: eventos.len(),
        }
    }
}

fn main() {
    println!("{PRINCIPIO}");

    // Primeira tentativa: nenhuma escrita aprovada ainda.
    let agente = Agente::novo(&[]);
    if let Resultado::PausadoNoGate(ferramenta) = agente.executar("corrigir o hero") {
        println!("→ pausado no gate: {ferramenta}");
    }

    // Humano aprovou as duas escritas: agora pode concluir.
    let agente = Agente::novo(&["editar_arquivo", "abrir_pull_request"]);
    if let Resultado::Concluido { eventos } = agente.executar("corrigir o hero") {
        println!("→ concluído sob supervisão ({eventos} eventos)");
    }
}`,
    codigoEn: `// Vectora — AI under human control
// Rust domain backend: the agent plans and executes, but
// write tools only run with human approval. Every step
// becomes an observable event — no black box touching
// your project unseen.

use std::collections::HashSet;

const PRINCIPLE: &str =
    "Make the powerful parts useful, observable, and under human control.";

#[derive(Clone, Copy, PartialEq, Eq)]
enum Permission {
    Read,
    Write,
}

struct Tool {
    name: &'static str,
    permission: Permission,
    description: &'static str,
}

// An event is the audit trail: plan, execution and gate are
// all recorded the same way, with no silent exceptions.
enum Event {
    Plan(String),
    Executed(&'static str, &'static str),
    Gate(&'static str),
    Done,
}

impl Event {
    fn record(&self) {
        match self {
            Event::Plan(task) => println!("[plan] {task}"),
            Event::Executed(name, description) => {
                println!("[ok] {name} — {description}")
            }
            Event::Gate(name) => {
                println!("[gate] awaiting approval: {name}")
            }
            Event::Done => {
                println!("[done] task delivered under supervision")
            }
        }
    }
}

enum Outcome {
    PausedAtGate(&'static str),
    Done { events: usize },
}

struct Agent {
    tools: Vec<Tool>,
    approvals: HashSet<&'static str>,
}

impl Agent {
    fn new(approvals: &[&'static str]) -> Self {
        Self {
            tools: vec![
                Tool {
                    name: "read_file",
                    permission: Permission::Read,
                    description: "reads the target file",
                },
                Tool {
                    name: "search_context",
                    permission: Permission::Read,
                    description: "looks up related uses and tests",
                },
                Tool {
                    name: "run_tests",
                    permission: Permission::Read,
                    description: "checks the state before touching anything",
                },
                Tool {
                    name: "edit_file",
                    permission: Permission::Write,
                    description: "applies the proposed fix",
                },
                Tool {
                    name: "open_pull_request",
                    permission: Permission::Write,
                    description: "publishes the change for review",
                },
            ],
            approvals: approvals.iter().copied().collect(),
        }
    }

    fn run(&self, task: &str) -> Outcome {
        let mut events = Vec::new();
        let mut emit = |event: Event| {
            event.record();
            events.push(event);
        };

        emit(Event::Plan(task.to_string()));
        for tool in &self.tools {
            let needs_approval = tool.permission == Permission::Write
                && !self.approvals.contains(tool.name);
            if needs_approval {
                // Without approval, it stops and asks: it does
                // not invent permission or proceed in the dark.
                emit(Event::Gate(tool.name));
                return Outcome::PausedAtGate(tool.name);
            }
            emit(Event::Executed(tool.name, tool.description));
        }

        emit(Event::Done);
        Outcome::Done {
            events: events.len(),
        }
    }
}

fn main() {
    println!("{PRINCIPLE}");

    // First attempt: no writes approved yet.
    let agent = Agent::new(&[]);
    if let Outcome::PausedAtGate(tool) = agent.run("fix the hero") {
        println!("→ paused at the gate: {tool}");
    }

    // The human approved both writes: now it can finish.
    let agent = Agent::new(&["edit_file", "open_pull_request"]);
    if let Outcome::Done { events } = agent.run("fix the hero") {
        println!("→ done under supervision ({events} events)");
    }
}`,
    // Rust não roda no navegador: a saída é simulada como um
    // `cargo run` do exemplo, compilação inclusa.
    saida: `$ cargo run
   Compiling vectora v0.1.0 (~/brunosrz/playground)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/vectora\`
Tornar o que é poderoso útil, observável e sob controle humano.
[plano] corrigir o hero
[ok] ler_arquivo — lê o arquivo alvo
[ok] buscar_contexto — procura usos e testes relacionados
[ok] rodar_testes — confere o estado antes de mexer
[gate] aguardando aprovação: editar_arquivo
→ pausado no gate: editar_arquivo
[plano] corrigir o hero
[ok] ler_arquivo — lê o arquivo alvo
[ok] buscar_contexto — procura usos e testes relacionados
[ok] rodar_testes — confere o estado antes de mexer
[ok] editar_arquivo — aplica a correção proposta
[ok] abrir_pull_request — publica a mudança pra revisão
[concluído] tarefa entregue sob supervisão
→ concluído sob supervisão (7 eventos)`,
    saidaEn: `$ cargo run
   Compiling vectora v0.1.0 (~/brunosrz/playground)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/vectora\`
Make the powerful parts useful, observable, and under human control.
[plan] fix the hero
[ok] read_file — reads the target file
[ok] search_context — looks up related uses and tests
[ok] run_tests — checks the state before touching anything
[gate] awaiting approval: edit_file
→ paused at the gate: edit_file
[plan] fix the hero
[ok] read_file — reads the target file
[ok] search_context — looks up related uses and tests
[ok] run_tests — checks the state before touching anything
[ok] edit_file — applies the proposed fix
[ok] open_pull_request — publishes the change for review
[done] task delivered under supervision
→ done under supervision (7 events)`,
  },
  imagens: {
    linguagem: "python",
    codigo: `#!/usr/bin/env python3
"""otimizar_imagens.py — gera WebP ao lado dos originais.

Automação que eu uso nos sites: imagem pesada não vai pra
produção. Redimensiona pro teto, converte com qualidade
controlada e imprime quanto cada arquivo economizou.
Uso: uv run --with pillow otimizar_imagens.py [pasta]
"""

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

EXTENSOES = {".jpg", ".jpeg", ".png"}


@dataclass
class Resultado:
    origem: Path
    antes: int
    depois: int

    @property
    def economia(self) -> float:
        return 1 - self.depois / self.antes


def converter(origem: Path, max_lado: int, qualidade: int) -> Resultado:
    destino = origem.with_suffix(".webp")
    with Image.open(origem) as imagem:
        # Transparência preservada; o resto vira RGB enxuto.
        modo = "RGBA" if imagem.mode in ("RGBA", "LA", "P") else "RGB"
        imagem = imagem.convert(modo)
        if max(imagem.size) > max_lado:
            imagem.thumbnail((max_lado, max_lado), Image.LANCZOS)
        imagem.save(destino, "WEBP", quality=qualidade, method=6)
    return Resultado(origem, origem.stat().st_size, destino.stat().st_size)


def otimizar(pasta: Path, max_lado: int, qualidade: int) -> int:
    resultados = []
    for origem in sorted(pasta.rglob("*")):
        if origem.suffix.lower() not in EXTENSOES:
            continue
        resultado = converter(origem, max_lado, qualidade)
        resultados.append(resultado)
        print(
            f"[ok] {origem.relative_to(pasta)}: "
            f"{resultado.antes // 1024} KB -> {resultado.depois // 1024} KB"
        )
    if not resultados:
        print("nenhuma imagem encontrada", file=sys.stderr)
        return 1
    antes = sum(r.antes for r in resultados)
    depois = sum(r.depois for r in resultados)
    print(
        f"Total: {antes / 1e6:.1f} MB -> {depois / 1e6:.1f} MB "
        f"({1 - depois / antes:.0%} menor)"
    )
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pasta", nargs="?", default="public")
    parser.add_argument("--max-lado", type=int, default=1920)
    parser.add_argument("--qualidade", type=int, default=82)
    args = parser.parse_args()
    raise SystemExit(otimizar(Path(args.pasta), args.max_lado, args.qualidade))`,
    codigoEn: `#!/usr/bin/env python3
"""optimize_images.py — writes WebP next to the originals.

Automation I use on my sites: heavy images do not ship to
production. It caps the size, converts with controlled
quality and prints how much each file saved.
Usage: uv run --with pillow optimize_images.py [folder]
"""

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

from PIL import Image

EXTENSIONS = {".jpg", ".jpeg", ".png"}


@dataclass
class Result:
    source: Path
    before: int
    after: int

    @property
    def savings(self) -> float:
        return 1 - self.after / self.before


def convert(source: Path, max_side: int, quality: int) -> Result:
    target = source.with_suffix(".webp")
    with Image.open(source) as image:
        # Transparency preserved; everything else becomes lean RGB.
        mode = "RGBA" if image.mode in ("RGBA", "LA", "P") else "RGB"
        image = image.convert(mode)
        if max(image.size) > max_side:
            image.thumbnail((max_side, max_side), Image.LANCZOS)
        image.save(target, "WEBP", quality=quality, method=6)
    return Result(source, source.stat().st_size, target.stat().st_size)


def optimize(folder: Path, max_side: int, quality: int) -> int:
    results = []
    for source in sorted(folder.rglob("*")):
        if source.suffix.lower() not in EXTENSIONS:
            continue
        result = convert(source, max_side, quality)
        results.append(result)
        print(
            f"[ok] {source.relative_to(folder)}: "
            f"{result.before // 1024} KB -> {result.after // 1024} KB"
        )
    if not results:
        print("no images found", file=sys.stderr)
        return 1
    before = sum(r.before for r in results)
    after = sum(r.after for r in results)
    print(
        f"Total: {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB "
        f"({1 - after / before:.0%} smaller)"
    )
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", nargs="?", default="public")
    parser.add_argument("--max-side", type=int, default=1920)
    parser.add_argument("--quality", type=int, default=82)
    args = parser.parse_args()
    raise SystemExit(optimize(Path(args.folder), args.max_side, args.quality))`,
    // Python não roda no navegador: a saída é simulada como um
    // `python3 otimizar_imagens.py public` do exemplo.
    saida: `$ python3 otimizar_imagens.py public
[ok] hero.jpg: 1840 KB -> 212 KB
[ok] projetos/vectora.png: 960 KB -> 118 KB
[ok] projetos/briefingjs.png: 1210 KB -> 154 KB
[ok] social-card.png: 640 KB -> 96 KB
Total: 4.7 MB -> 0.6 MB (88% menor)`,
    saidaEn: `$ python3 optimize_images.py public
[ok] hero.jpg: 1840 KB -> 212 KB
[ok] projects/vectora.png: 960 KB -> 118 KB
[ok] projects/briefingjs.png: 1210 KB -> 154 KB
[ok] social-card.png: 640 KB -> 96 KB
Total: 4.7 MB -> 0.6 MB (88% smaller)`,
  },
  healthcheck: {
    linguagem: "go",
    codigo: `// healthcheck.go — confere se os sites estão no ar.
//
// Automação pequena em Go: goroutines checam todos os
// alvos ao mesmo tempo, com timeout por requisição, e o
// processo sai com código 1 se algo cair — dá pra plugar
// num cron ou no CI e ser avisado sem olhar painel.
package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"sort"
	"sync"
	"time"
)

type Alvo struct {
	Nome string
	URL  string
}

type Resultado struct {
	Alvo     Alvo
	Status   int
	Latencia time.Duration
	Erro     error
}

var alvos = []Alvo{
	{"site", "https://brunosrz.com"},
	{"briefingjs", "https://github.com/brunosrz/briefingjs"},
	{"github", "https://github.com/brunosrz"},
}

func checar(ctx context.Context, cliente *http.Client, alvo Alvo) Resultado {
	inicio := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, alvo.URL, nil)
	if err != nil {
		return Resultado{Alvo: alvo, Erro: err}
	}
	resp, err := cliente.Do(req)
	if err != nil {
		return Resultado{Alvo: alvo, Latencia: time.Since(inicio), Erro: err}
	}
	defer resp.Body.Close()
	return Resultado{
		Alvo:     alvo,
		Status:   resp.StatusCode,
		Latencia: time.Since(inicio),
	}
}

func main() {
	cliente := &http.Client{Timeout: 5 * time.Second}
	resultados := make(chan Resultado, len(alvos))
	var grupo sync.WaitGroup

	for _, alvo := range alvos {
		grupo.Add(1)
		go func(alvo Alvo) {
			defer grupo.Done()
			resultados <- checar(context.Background(), cliente, alvo)
		}(alvo)
	}
	grupo.Wait()
	close(resultados)

	lista := make([]Resultado, 0, len(alvos))
	for resultado := range resultados {
		lista = append(lista, resultado)
	}
	// Ordem estável na saída, mesmo com concorrência.
	sort.Slice(lista, func(i, j int) bool {
		return lista[i].Alvo.Nome < lista[j].Alvo.Nome
	})

	falhou := false
	for _, r := range lista {
		if r.Erro != nil || r.Status >= 400 {
			falhou = true
			fmt.Printf("[erro] %s: status %d (%v)\\n", r.Alvo.Nome, r.Status, r.Erro)
			continue
		}
		fmt.Printf("[ok] %s: %d em %dms\\n",
			r.Alvo.Nome, r.Status, r.Latencia.Milliseconds())
	}
	if falhou {
		os.Exit(1)
	}
	fmt.Println("tudo no ar")
}`,
    codigoEn: `// healthcheck.go — checks whether the sites are up.
//
// Small Go automation: goroutines check every target at
// once, with a per-request timeout, and the process exits
// with code 1 if anything is down — plug it into cron or
// CI and get told without watching a dashboard.
package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"sort"
	"sync"
	"time"
)

type Target struct {
	Name string
	URL  string
}

type Result struct {
	Target  Target
	Status  int
	Latency time.Duration
	Err     error
}

var targets = []Target{
	{"site", "https://brunosrz.com"},
	{"briefingjs", "https://github.com/brunosrz/briefingjs"},
	{"github", "https://github.com/brunosrz"},
}

func check(ctx context.Context, client *http.Client, target Target) Result {
	start := time.Now()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target.URL, nil)
	if err != nil {
		return Result{Target: target, Err: err}
	}
	resp, err := client.Do(req)
	if err != nil {
		return Result{Target: target, Latency: time.Since(start), Err: err}
	}
	defer resp.Body.Close()
	return Result{
		Target:  target,
		Status:  resp.StatusCode,
		Latency: time.Since(start),
	}
}

func main() {
	client := &http.Client{Timeout: 5 * time.Second}
	results := make(chan Result, len(targets))
	var group sync.WaitGroup

	for _, target := range targets {
		group.Add(1)
		go func(target Target) {
			defer group.Done()
			results <- check(context.Background(), client, target)
		}(target)
	}
	group.Wait()
	close(results)

	list := make([]Result, 0, len(targets))
	for result := range results {
		list = append(list, result)
	}
	// Stable output order, even with concurrency.
	sort.Slice(list, func(i, j int) bool {
		return list[i].Target.Name < list[j].Target.Name
	})

	failed := false
	for _, r := range list {
		if r.Err != nil || r.Status >= 400 {
			failed = true
			fmt.Printf("[error] %s: status %d (%v)\\n", r.Target.Name, r.Status, r.Err)
			continue
		}
		fmt.Printf("[ok] %s: %d in %dms\\n",
			r.Target.Name, r.Status, r.Latency.Milliseconds())
	}
	if failed {
		os.Exit(1)
	}
	fmt.Println("all up")
}`,
    // Go também não roda no navegador: saída simulada como um
    // `go run healthcheck.go` do exemplo.
    saida: `$ go run healthcheck.go
[ok] github: 200 em 231ms
[ok] briefingjs: 200 em 198ms
[ok] site: 200 em 164ms
tudo no ar`,
    saidaEn: `$ go run healthcheck.go
[ok] github: 200 in 231ms
[ok] briefingjs: 200 in 198ms
[ok] site: 200 in 164ms
all up`,
  },
  ability: {
    linguagem: "gdscript",
    codigo: `## player_fighter.gd — recorte da demo do AbilitySystem.
## Na cena, o CharacterBody2D tem um filho ASComponent com o
## container player_fighter.tres (atributos, habilidades e
## efeitos catalogados). Habilidade é resource .tres: o
## personagem só desbloqueia, pede ativação e reage aos sinais;
## custo, cooldown e tags exigidas moram no resource.
class_name PlayerFighter
extends CharacterBody2D

const WALK_SPEED := 228.0
const JUMP_SPEED := -870.0
const GRAVITY := 1320.0
const SPRINT_SPEED_MULTIPLIER := 1.5
const SPRINT_COST_INTERVAL := 0.12
const SPRINT_STAMINA_COST := 2.8
const SPRITE_BASELINE_FROM_CENTER := 16.0
const SPRINT_ABILITY := preload("res://resources/abilities/movement/sprint.tres")
const JUMP_ABILITY := preload("res://resources/abilities/movement/jump.tres")
const STAMINA_REGENERATION := preload("res://resources/effects/stamina_regeneration.tres")
const MOVEMENT_GROUNDED_TAG := &"State.Movement.Grounded"
const MOVEMENT_JUMPING_TAG := &"State.Movement.Jumping"
const MOVEMENT_FALLING_TAG := &"State.Movement.Falling"
const MOVEMENT_AIRBORNE_TAG := &"State.Movement.Airborne"

@onready var sprite: AnimatedSprite2D = $CharacterSprite
@onready var body_collision: CollisionShape2D = $CollisionShape2D
@onready var ability_component: ASComponent = $ASComponent

var _sprint_cost_remaining := 0.0
var _stamina_regeneration_active := false


func _ready() -> void:
	# Cues de animação acham o sprite pelo nome registrado.
	align_sprite_to_floor()
	ability_component.register_node(&"CharacterSprite", sprite)
	ability_component.unlock_ability_by_resource(SPRINT_ABILITY)
	ability_component.unlock_ability_by_resource(JUMP_ABILITY)
	ability_component.ability_activated.connect(_on_ability_activated)
	ability_component.ability_failed.connect(_on_ability_failed)
	_set_movement_state(MOVEMENT_GROUNDED_TAG)
	print("PlayerFighter pronto: sprint e jump desbloqueados")

func align_sprite_to_floor() -> void:
	# Sheets de 48px e 64px põem a linha do pé 16px abaixo
	# do centro; cues trocam de sheet sem passar por aqui.
	var feet_y := body_collision.position.y + body_collision.shape.get_rect().end.y
	sprite.position.y = feet_y - SPRITE_BASELINE_FROM_CENTER * sprite.scale.y


func _physics_process(delta: float) -> void:
	var axis := Input.get_axis("move_left", "move_right")
	var sprint_requested := (
		Input.is_action_pressed("sprint") and absf(axis) > 0.01
	)
	var sprinting := _update_stamina(delta, sprint_requested)
	if Input.is_action_just_pressed("jump"):
		_activate_jump_ability()
	velocity.x = axis * WALK_SPEED
	if sprinting:
		velocity.x *= SPRINT_SPEED_MULTIPLIER
	if not is_on_floor():
		velocity.y += GRAVITY * delta
	move_and_slide()
	if is_on_floor():
		_set_movement_state(MOVEMENT_GROUNDED_TAG)
	elif velocity.y < 0.0:
		_set_movement_state(MOVEMENT_JUMPING_TAG)
	else:
		_set_movement_state(MOVEMENT_FALLING_TAG)


func _activate_jump_ability() -> bool:
	if not is_on_floor():
		return false
	# O jump.tres exige State.Movement.Grounded e bloqueia
	# atacando/nocauteado: quem decide é o AbilitySystem.
	return ability_component.try_activate_ability_by_resource(
		JUMP_ABILITY, self
	)


## Chamado pela cue do jump (jump_ability_cue.gd, via
## has_method/call) quando a habilidade ativa: a física
## continua sendo do personagem.
func begin_jump_ability() -> void:
	if not is_on_floor():
		return
	velocity.y = JUMP_SPEED
	_set_movement_state(MOVEMENT_JUMPING_TAG)
	print("Jump ativado: velocity.y = -870")


func _update_stamina(delta: float, sprint_requested: bool) -> bool:
	var stamina := ability_component.get_attribute_value_by_tag(&"Stamina")
	_sprint_cost_remaining = maxf(0.0, _sprint_cost_remaining - delta)
	if sprint_requested and stamina >= SPRINT_STAMINA_COST:
		# O custo de 2.8 de stamina está no sprint.tres; aqui
		# só reativamos no intervalo, como na demo.
		if _sprint_cost_remaining <= 0.0:
			if not ability_component.try_activate_ability_by_resource(
				SPRINT_ABILITY, self
			):
				return false
			_sprint_cost_remaining = SPRINT_COST_INTERVAL
		_stop_stamina_regeneration()
		return true
	if stamina < 100.0 and not _stamina_regeneration_active:
		ability_component.apply_effect_by_resource(
			STAMINA_REGENERATION, 1.0, self
		)
		_stamina_regeneration_active = true
	return false


func _stop_stamina_regeneration() -> void:
	if not _stamina_regeneration_active:
		return
	ability_component.remove_effect_by_resource(STAMINA_REGENERATION)
	_stamina_regeneration_active = false


func _set_movement_state(state_tag: StringName) -> void:
	for movement_tag: StringName in [
		MOVEMENT_GROUNDED_TAG,
		MOVEMENT_AIRBORNE_TAG,
		MOVEMENT_JUMPING_TAG,
		MOVEMENT_FALLING_TAG,
	]:
		if movement_tag != state_tag and ability_component.has_tag(movement_tag):
			ability_component.remove_tag(movement_tag)
	if state_tag in [MOVEMENT_JUMPING_TAG, MOVEMENT_FALLING_TAG]:
		if not ability_component.has_tag(MOVEMENT_AIRBORNE_TAG):
			ability_component.add_tag(MOVEMENT_AIRBORNE_TAG)
	if not ability_component.has_tag(state_tag):
		ability_component.add_tag(state_tag)


func _on_ability_activated(spec: Object) -> void:
	print("habilidade ativada: ", spec)


func _on_ability_failed(ability_name: StringName, reason: String) -> void:
	print("habilidade bloqueada: ", ability_name, " (", reason, ")")`,
    codigoEn: `## player_fighter.gd — trimmed from the AbilitySystem demo.
## In the scene, the CharacterBody2D has an ASComponent child
## holding the player_fighter.tres container (attributes,
## abilities and effects catalogued). An ability is a .tres
## resource: the character only unlocks it, asks to activate
## and reacts to signals; cost, cooldown and required tags
## live in the resource.
class_name PlayerFighter
extends CharacterBody2D

const WALK_SPEED := 228.0
const JUMP_SPEED := -870.0
const GRAVITY := 1320.0
const SPRINT_SPEED_MULTIPLIER := 1.5
const SPRINT_COST_INTERVAL := 0.12
const SPRINT_STAMINA_COST := 2.8
const SPRITE_BASELINE_FROM_CENTER := 16.0
const SPRINT_ABILITY := preload("res://resources/abilities/movement/sprint.tres")
const JUMP_ABILITY := preload("res://resources/abilities/movement/jump.tres")
const STAMINA_REGENERATION := preload("res://resources/effects/stamina_regeneration.tres")
const MOVEMENT_GROUNDED_TAG := &"State.Movement.Grounded"
const MOVEMENT_JUMPING_TAG := &"State.Movement.Jumping"
const MOVEMENT_FALLING_TAG := &"State.Movement.Falling"
const MOVEMENT_AIRBORNE_TAG := &"State.Movement.Airborne"

@onready var sprite: AnimatedSprite2D = $CharacterSprite
@onready var body_collision: CollisionShape2D = $CollisionShape2D
@onready var ability_component: ASComponent = $ASComponent

var _sprint_cost_remaining := 0.0
var _stamina_regeneration_active := false


func _ready() -> void:
	# Animation cues find the sprite by its registered name.
	align_sprite_to_floor()
	ability_component.register_node(&"CharacterSprite", sprite)
	ability_component.unlock_ability_by_resource(SPRINT_ABILITY)
	ability_component.unlock_ability_by_resource(JUMP_ABILITY)
	ability_component.ability_activated.connect(_on_ability_activated)
	ability_component.ability_failed.connect(_on_ability_failed)
	_set_movement_state(MOVEMENT_GROUNDED_TAG)
	print("PlayerFighter ready: sprint and jump unlocked")

func align_sprite_to_floor() -> void:
	# Both 48px and 64px sheets place the grounded baseline
	# 16px below their center; cues can switch sheets freely.
	var feet_y := body_collision.position.y + body_collision.shape.get_rect().end.y
	sprite.position.y = feet_y - SPRITE_BASELINE_FROM_CENTER * sprite.scale.y


func _physics_process(delta: float) -> void:
	var axis := Input.get_axis("move_left", "move_right")
	var sprint_requested := (
		Input.is_action_pressed("sprint") and absf(axis) > 0.01
	)
	var sprinting := _update_stamina(delta, sprint_requested)
	if Input.is_action_just_pressed("jump"):
		_activate_jump_ability()
	velocity.x = axis * WALK_SPEED
	if sprinting:
		velocity.x *= SPRINT_SPEED_MULTIPLIER
	if not is_on_floor():
		velocity.y += GRAVITY * delta
	move_and_slide()
	if is_on_floor():
		_set_movement_state(MOVEMENT_GROUNDED_TAG)
	elif velocity.y < 0.0:
		_set_movement_state(MOVEMENT_JUMPING_TAG)
	else:
		_set_movement_state(MOVEMENT_FALLING_TAG)


func _activate_jump_ability() -> bool:
	if not is_on_floor():
		return false
	# jump.tres requires State.Movement.Grounded and blocks
	# while attacking/knocked down: AbilitySystem decides.
	return ability_component.try_activate_ability_by_resource(
		JUMP_ABILITY, self
	)


## Called by the jump cue (jump_ability_cue.gd, via
## has_method/call) when the ability activates: physics
## stays with the character.
func begin_jump_ability() -> void:
	if not is_on_floor():
		return
	velocity.y = JUMP_SPEED
	_set_movement_state(MOVEMENT_JUMPING_TAG)
	print("Jump activated: velocity.y = -870")


func _update_stamina(delta: float, sprint_requested: bool) -> bool:
	var stamina := ability_component.get_attribute_value_by_tag(&"Stamina")
	_sprint_cost_remaining = maxf(0.0, _sprint_cost_remaining - delta)
	if sprint_requested and stamina >= SPRINT_STAMINA_COST:
		# The 2.8 stamina cost lives in sprint.tres; here we
		# only reactivate on the interval, as in the demo.
		if _sprint_cost_remaining <= 0.0:
			if not ability_component.try_activate_ability_by_resource(
				SPRINT_ABILITY, self
			):
				return false
			_sprint_cost_remaining = SPRINT_COST_INTERVAL
		_stop_stamina_regeneration()
		return true
	if stamina < 100.0 and not _stamina_regeneration_active:
		ability_component.apply_effect_by_resource(
			STAMINA_REGENERATION, 1.0, self
		)
		_stamina_regeneration_active = true
	return false


func _stop_stamina_regeneration() -> void:
	if not _stamina_regeneration_active:
		return
	ability_component.remove_effect_by_resource(STAMINA_REGENERATION)
	_stamina_regeneration_active = false


func _set_movement_state(state_tag: StringName) -> void:
	for movement_tag: StringName in [
		MOVEMENT_GROUNDED_TAG,
		MOVEMENT_AIRBORNE_TAG,
		MOVEMENT_JUMPING_TAG,
		MOVEMENT_FALLING_TAG,
	]:
		if movement_tag != state_tag and ability_component.has_tag(movement_tag):
			ability_component.remove_tag(movement_tag)
	if state_tag in [MOVEMENT_JUMPING_TAG, MOVEMENT_FALLING_TAG]:
		if not ability_component.has_tag(MOVEMENT_AIRBORNE_TAG):
			ability_component.add_tag(MOVEMENT_AIRBORNE_TAG)
	if not ability_component.has_tag(state_tag):
		ability_component.add_tag(state_tag)


func _on_ability_activated(spec: Object) -> void:
	print("ability activated: ", spec)


func _on_ability_failed(ability_name: StringName, reason: String) -> void:
	print("ability blocked: ", ability_name, " (", reason, ")")`,
    // GDScript não roda no navegador: saída simulada como o
    // console da demo ao desbloquear e ativar o jump.
    saida: `$ godot --headless --script player_fighter.gd
[ok] ASComponent: container player_fighter.tres carregado
[ok] Ability.Movement.Sprint desbloqueada
[ok] Ability.Movement.Jump desbloqueada
State.Movement.Grounded
PlayerFighter pronto: sprint e jump desbloqueados
[ok] Ability.Movement.Jump ativada — cue chama begin_jump_ability()
Jump ativado: velocity.y = -870
State.Movement.Jumping + State.Movement.Airborne`,
    saidaEn: `$ godot --headless --script player_fighter.gd
[ok] ASComponent: player_fighter.tres container loaded
[ok] Ability.Movement.Sprint unlocked
[ok] Ability.Movement.Jump unlocked
State.Movement.Grounded
PlayerFighter ready: sprint and jump unlocked
[ok] Ability.Movement.Jump activated — cue calls begin_jump_ability()
Jump activated: velocity.y = -870
State.Movement.Jumping + State.Movement.Airborne`,
  },
};

// Código editado vence o exemplo; por arquivo e por idioma, pra
// trocar PT/EN não apagar o que foi mexido em nenhum dos dois.
// A escrita na store é debounced (serializar o estado inteiro a
// cada tecla é o que o salvarEstadoAgendado do lab/html evita);
// o pendente é por arquivo+idioma e o flush roda ao desmontar,
// rodar e resetar, pra permanência não depender do timer.
const codigosPendentes = new Map<string, string>();
let timerGuardar: ReturnType<typeof setTimeout> | null = null;

function codigoAtual(): string {
  const idioma = useLab.getState().idioma;
  const pendente = codigosPendentes.get(`${arquivoAtual()}:${idioma}`);
  if (typeof pendente === "string") return pendente;
  const salvo = useLab.getState().codigos[arquivoAtual()]?.[idioma];
  if (typeof salvo === "string") return salvo;
  const arquivo = arquivos[arquivoAtual()];
  return en() ? arquivo.codigoEn : arquivo.codigo;
}

function guardarCodigosPendentes() {
  if (timerGuardar) {
    clearTimeout(timerGuardar);
    timerGuardar = null;
  }
  if (!codigosPendentes.size) return;
  const codigos = { ...useLab.getState().codigos };
  for (const [chave, valor] of codigosPendentes) {
    const [arquivo, idioma] = chave.split(":") as [string, Idioma];
    codigos[arquivo] = { ...codigos[arquivo], [idioma]: valor };
  }
  codigosPendentes.clear();
  useLab.getState().set({ codigos });
}

function guardarCodigo(valor: string) {
  const idioma = useLab.getState().idioma;
  codigosPendentes.set(`${arquivoAtual()}:${idioma}`, valor);
  if (timerGuardar) clearTimeout(timerGuardar);
  timerGuardar = setTimeout(guardarCodigosPendentes, 400);
}

function registrarGdscript(monaco: Monaco) {
  if (monaco.languages.getLanguages().some((l) => l.id === "gdscript")) return;
  monaco.languages.register({
    id: "gdscript",
    extensions: [".gd"],
    aliases: ["GDScript", "gdscript"],
  });
  monaco.languages.setLanguageConfiguration("gdscript", {
    comments: { lineComment: "#" },
    brackets: [
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
    ] as [string, string][],
    autoClosingPairs: [
      { open: "{", close: "}" },
      { open: "[", close: "]" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
    ],
  });
  monaco.languages.setMonarchTokensProvider("gdscript", {
    keywords: [
      "extends",
      "class_name",
      "signal",
      "enum",
      "const",
      "var",
      "func",
      "return",
      "if",
      "elif",
      "else",
      "for",
      "while",
      "match",
      "when",
      "pass",
      "break",
      "continue",
      "and",
      "or",
      "not",
      "in",
      "is",
      "as",
      "await",
      "static",
      "self",
      "super",
      "true",
      "false",
      "null",
      "void",
    ],
    types: [
      "int",
      "float",
      "bool",
      "String",
      "StringName",
      "Array",
      "Dictionary",
      "Vector2",
      "Vector3",
      "Node",
      "Node2D",
      "Node3D",
      "Resource",
      "PackedScene",
    ],
    tokenizer: {
      root: [
        [/#.*$/, "comment"],
        [/@\w+/, "annotation"],
        [/&"[^"]*"/, "string"],
        [/"([^"\\]|\\.)*"/, "string"],
        [/'([^'\\]|\\.)*'/, "string"],
        [/\b\d+(\.\d+)?\b/, "number"],
        [
          /[A-Za-z_]\w*/,
          {
            cases: {
              "@keywords": "keyword",
              "@types": "type",
              "@default": "identifier",
            },
          },
        ],
        [/[{}()[\]]/, "@brackets"],
        [/[+\-*/%=<>!&|]+/, "operator"],
      ],
    },
  });
}

// ---------- playground: saída do editor (xterm só leitura) ----------
// A saída usa o mesmo simulador de terminal da aba Terminal
// (xterm.js), no mesmo padrão visual: JetBrains Mono, line-height
// 1.5, cores ANSI e scroll próprio — conteúdo longo rola dentro
// do painel, na altura casada com o editor, sem esticar a janela.
function colorirSaida(texto: string): string {
  // ANSI no espírito de cargo/terminal: comando em azul, ok verde,
  // gate âmbar, plano azul, erro vermelho.
  return texto
    .split("\n")
    .map((linha) => {
      if (linha.startsWith("$ ")) {
        return `\x1b[38;2;112;186;255m$\x1b[0m ${linha.slice(2)}`;
      }
      if (/^\s*(Compiling|Finished|Running)\b/.test(linha)) {
        return linha.replace(
          /^(\s*)(Compiling|Finished|Running)/,
          "$1\x1b[1;38;2;119;214;162m$2\x1b[0m",
        );
      }
      return linha
        .replace("[ok]", "\x1b[38;2;119;214;162m[ok]\x1b[0m")
        .replace("[erro]", "\x1b[38;2;248;113;113m[erro]\x1b[0m")
        .replace("[error]", "\x1b[38;2;248;113;113m[error]\x1b[0m")
        .replace("[gate]", "\x1b[38;2;251;191;36m[gate]\x1b[0m")
        .replace("[plano]", "\x1b[38;2;112;186;255m[plano]\x1b[0m")
        .replace("[plan]", "\x1b[38;2;112;186;255m[plan]\x1b[0m")
        .replace("[concluído]", "\x1b[1;38;2;119;214;162m[concluído]\x1b[0m")
        .replace("[done]", "\x1b[1;38;2;119;214;162m[done]\x1b[0m");
    })
    .join("\r\n");
}

// ---------- playground: validação antes de rodar ----------
// Rust, Python, Go e GDScript não rodam no navegador, mas saída
// simulada não pode fingir sucesso: apagar o código ou trocar por
// texto aleatório tem que voltar erro no formato da linguagem,
// em vermelho, como o compilador/interpretador devolveria. Quem
// decide é parser de verdade, carregado preguiçoso no
// primeiro clique em Rodar dos pacotes do lab (sem CDN):
// tree-sitter WASM (web-tree-sitter + gramáticas do
// tree-sitter-wasms) pra TypeScript, Rust, Go e Python, e o
// analisador GDScript em WASM (@gdscript-analyzer/wasm,
// diagnósticos de verdade do Godot 4) pra GDScript, que não
// tem gramática no tree-sitter-wasms. Por cima do parse, a
// validação estrutural abaixo confere o ponto de entrada de
// cada exemplo (fn main, package main, extends/func,
// def/import) — "aa" sozinho parseia como expressão em Python e
// GDScript, mas não é o programa do exemplo. Se o parser
// falhar ao carregar, a estrutural vira reserva e a saída
// avisa, sem fingir parse.
function nomeArquivoEditor(): string {
  if (arquivoAtual() === "imagens") {
    return en() ? "optimize_images.py" : "otimizar_imagens.py";
  }
  const nomes: Partial<Record<ArquivoId, string>> = {
    briefingjs: "briefingjs.ts",
    vectora: "vectora.rs",
    healthcheck: "healthcheck.go",
    ability: "player_fighter.gd",
  };
  return nomes[arquivoAtual()] ?? "briefingjs.ts";
}
function comandoEditor(): string {
  const arquivo = nomeArquivoEditor();
  if (arquivoAtual() === "briefingjs") return `$ tsc --noEmit ${arquivo}`;
  if (arquivoAtual() === "vectora") return "$ cargo run";
  if (arquivoAtual() === "imagens") return `$ python3 ${arquivo} public`;
  if (arquivoAtual() === "healthcheck") return `$ go run ${arquivo}`;
  return `$ godot --headless --script ${arquivo}`;
}
// Apaga comentários e strings preservando linha/coluna, pra
// validação estrutural não tropeçar em chave dentro de texto.
function mascararCodigo(
  codigo: string,
  linguagem: Linguagem,
): { texto: string; erro: { indice: number; tipo: string } | null } {
  const resultado = codigo.split("");
  const comentarioLinha = ["python", "gdscript"].includes(linguagem)
    ? "#"
    : "//";
  const aspas =
    linguagem === "python" || linguagem === "gdscript"
      ? ["'''", '"""', "'", '"']
      : linguagem === "typescript"
        ? ['"', "'", "`"]
        : linguagem === "go"
          ? ['"', "`"]
          : ['"'];
  const apagar = (inicio: number, fim: number) => {
    for (let i = inicio; i < fim; i++) {
      if (codigo[i] !== "\n") resultado[i] = " ";
    }
  };
  let indice = 0;
  let erro: { indice: number; tipo: string } | null = null;
  while (indice < codigo.length) {
    if (codigo.startsWith(comentarioLinha, indice)) {
      let fim = codigo.indexOf("\n", indice);
      if (fim === -1) fim = codigo.length;
      apagar(indice, fim);
      indice = fim;
      continue;
    }
    if (
      ["typescript", "rust", "go"].includes(linguagem) &&
      codigo.startsWith("/*", indice)
    ) {
      const fecha = codigo.indexOf("*/", indice + 2);
      if (fecha === -1) {
        erro = { indice, tipo: "comentario" };
        apagar(indice, codigo.length);
        break;
      }
      apagar(indice, fecha + 2);
      indice = fecha + 2;
      continue;
    }
    // Char literal de Rust/Go ('x', '\n'); lifetime ('static) não casa.
    if (["rust", "go"].includes(linguagem) && codigo[indice] === "'") {
      const charLiteral = codigo.slice(indice).match(/^'(?:\\.|[^'\\\n])'/);
      if (charLiteral) {
        apagar(indice, indice + charLiteral[0].length);
        indice += charLiteral[0].length;
        continue;
      }
    }
    const delimitador = aspas.find((a) => codigo.startsWith(a, indice));
    if (delimitador) {
      let fim = indice + delimitador.length;
      let fechou = false;
      while (fim < codigo.length) {
        if (delimitador !== "`" && codigo[fim] === "\\") {
          fim += 2;
          continue;
        }
        if (codigo.startsWith(delimitador, fim)) {
          fechou = true;
          break;
        }
        if (delimitador.length === 1 && codigo[fim] === "\n") break;
        fim++;
      }
      if (!fechou) erro = { indice, tipo: "string" };
      apagar(indice, fechou ? fim + delimitador.length : fim);
      indice = fechou ? fim + delimitador.length : fim;
      continue;
    }
    indice++;
  }
  return { texto: resultado.join(""), erro };
}
function posicaoNoCodigo(
  codigo: string,
  indice: number,
): { linha: number; coluna: number } {
  const linhas = codigo.slice(0, indice).split("\n");
  return { linha: linhas.length, coluna: (linhas.at(-1) ?? "").length + 1 };
}
function primeiroTrechoSignificativo(
  codigo: string,
  mascarado: string,
): { indice: number; token: string; linha: number; coluna: number } | null {
  const achado = mascarado.match(/\S/);
  if (!achado) return null;
  const indice = achado.index ?? 0;
  const token =
    codigo.slice(indice).match(/^[A-Za-z_À-ÖØ-öø-ÿ][\wÀ-ÖØ-öø-ÿ]*|^\S/)?.[0] ??
    "EOF";
  return { indice, token, ...posicaoNoCodigo(codigo, indice) };
}
function verificarDelimitadores(
  codigo: string,
  mascarado: string,
): {
  esperado: string | null;
  encontrado: string;
  linha: number;
  coluna: number;
} | null {
  const fechamentoDe: Record<string, string> = {
    "(": ")",
    "[": "]",
    "{": "}",
  };
  const aberturaDe: Record<string, string> = {
    ")": "(",
    "]": "[",
    "}": "{",
  };
  const pilha: { char: string; linha: number; coluna: number }[] = [];
  for (let i = 0; i < mascarado.length; i++) {
    const char = mascarado[i] ?? "";
    if (fechamentoDe[char]) {
      pilha.push({ char, ...posicaoNoCodigo(codigo, i) });
    } else if (aberturaDe[char]) {
      const topo = pilha.at(-1);
      if (!topo || topo.char !== aberturaDe[char]) {
        return {
          esperado: topo ? fechamentoDe[topo.char] : null,
          encontrado: char,
          ...posicaoNoCodigo(codigo, i),
        };
      }
      pilha.pop();
    }
  }
  const topo = pilha.at(-1);
  if (topo) {
    return {
      esperado: fechamentoDe[topo.char],
      encontrado: "EOF",
      linha: topo.linha,
      coluna: topo.coluna,
    };
  }
  return null;
}
// Linha só de palavras soltas ("hello world", "Ahh") não é código
// em nenhuma das linguagens do editor — fora os começos legítimos
// (import, extends, package...) e expressões com operador-palavra
// (x is None, x instanceof Foo). Em Go, campo de struct/interface
// ("Nome string") é legítimo e fica fora da checagem.
function linhaDeTextoSolto(
  mascarado: string,
  linguagem: Linguagem,
): {
  linha: number;
  coluna: number;
  token: string;
  colunaSegunda: number;
  tokenSegunda: string;
} | null {
  const permitidas: Set<string> = (
    {
      typescript: new Set(
        "const let var function class interface type enum import export return if else for while do switch case default try catch finally throw new await async static public private protected readonly abstract declare namespace module extends implements break continue debugger typeof void delete yield".split(
          " ",
        ),
      ),
      rust: new Set(
        "use fn struct enum impl trait const static mod pub type macro_rules extern async unsafe crate return if else for while loop match break continue let mut ref move dyn where true false".split(
          " ",
        ),
      ),
      python: new Set(
        "import from def class return if elif else for while with try except finally raise assert pass break continue global nonlocal del yield await async lambda not True False None match case".split(
          " ",
        ),
      ),
      gdscript: new Set(
        "extends class_name signal enum const var func return if elif else for while match when pass break continue static await yield assert true false null".split(
          " ",
        ),
      ),
      go: new Set(
        "package import type var const func return if else for switch select case default defer go break continue goto fallthrough".split(
          " ",
        ),
      ),
    } as Record<Linguagem, Set<string>>
  )[linguagem];
  const operadores: Set<string> = (
    {
      typescript: new Set(["instanceof", "in", "of"]),
      rust: new Set(["as", "in"]),
      python: new Set(["and", "or", "not", "is", "in"]),
      gdscript: new Set(["and", "or", "not", "is", "in", "as"]),
      go: new Set(),
    } as Record<Linguagem, Set<string>>
  )[linguagem];
  const identificador = "[A-Za-z_$À-ÖØ-öø-ÿ][\\w$À-ÖØ-öø-ÿ]*";
  const variasPalavras = new RegExp(
    `^${identificador}(?:\\s+${identificador})+$`,
  );
  const palavraSozinha = new RegExp(`^${identificador}$`);
  let profundidadeParenteses = 0;
  let profundidadeChaves = 0;
  let profundidadeTipo: number | null = null;
  const linhas = mascarado.split("\n");
  for (let i = 0; i < linhas.length; i++) {
    const conteudo = (linhas[i] ?? "").trim();
    if (!conteudo) continue;
    const solta =
      variasPalavras.test(conteudo) ||
      (["python", "gdscript"].includes(linguagem) &&
        palavraSozinha.test(conteudo));
    if (solta && profundidadeParenteses === 0 && profundidadeTipo === null) {
      const palavras = conteudo.split(/\s+/);
      const temOperador = palavras.some((p) => operadores.has(p));
      if (!permitidas.has(palavras[0] ?? "") && !temOperador) {
        const coluna = (linhas[i] ?? "").search(/\S/) + 1;
        return {
          linha: i + 1,
          coluna,
          token: palavras[0] ?? "",
          colunaSegunda:
            palavras.length > 1
              ? coluna +
                conteudo.indexOf(palavras[1] ?? "", (palavras[0] ?? "").length)
              : coluna,
          tokenSegunda: palavras[1] ?? palavras[0] ?? "",
        };
      }
    }
    for (const char of conteudo) {
      if (char === "(" || char === "[") profundidadeParenteses++;
      if (char === ")" || char === "]") {
        profundidadeParenteses = Math.max(0, profundidadeParenteses - 1);
      }
    }
    if (linguagem === "go") {
      const deltaChaves =
        (conteudo.match(/\{/g)?.length ?? 0) -
        (conteudo.match(/\}/g)?.length ?? 0);
      if (/(?:^|\s)(?:struct|interface)\s*\{$/.test(conteudo)) {
        profundidadeTipo = profundidadeChaves + deltaChaves;
      }
      profundidadeChaves += deltaChaves;
      if (profundidadeTipo !== null && profundidadeChaves < profundidadeTipo) {
        profundidadeTipo = null;
      }
    }
  }
  return null;
}
// Indentação de Python/GDScript: bloco depois de dois-pontos,
// dedent casando com nível conhecido, sem misturar tab e espaço.
type TipoErroIndentacao =
  "mistura" | "bloco" | "inesperado" | "desrecuo" | "dois-pontos";

interface EstadoAnterior {
  linha: number;
  recuo: number;
  bloco: boolean;
  continuacao: boolean;
}

function erroDeIndentacao(
  codigo: string,
  mascarado: string,
  linguagem: Linguagem,
): { tipo: TipoErroIndentacao; linha: number; coluna: number } | null {
  const cabecalhos =
    linguagem === "python"
      ? /^(?:async\s+def|def|class|if|elif|else|for|while|with|try|except|finally|match|case)\b/
      : /^(?:func|if|elif|else|for|while|match)\b/;
  const linhasOriginais = codigo.split("\n");
  const linhas = mascarado.split("\n");
  const niveis = [0];
  let anterior: EstadoAnterior | null = null;
  let profundidade = 0;
  for (let i = 0; i < linhas.length; i++) {
    const conteudo = (linhas[i] ?? "").trim();
    if (!conteudo) continue;
    const delta =
      (conteudo.match(/[[({]/g)?.length ?? 0) -
      (conteudo.match(/[\])}]/g)?.length ?? 0);
    const anteriorAtual: EstadoAnterior | null = anterior;
    const recuoAnterior: number = anteriorAtual?.recuo ?? 0;
    if (profundidade > 0 || anteriorAtual?.continuacao) {
      profundidade = Math.max(0, profundidade + delta);
      anterior = {
        linha: i + 1,
        recuo: recuoAnterior,
        // Condição quebrada em várias linhas fecha com "):" —
        // é essa linha que abre o bloco, no recuo da abertura.
        bloco: profundidade === 0 && /:\s*$/.test(conteudo),
        continuacao: conteudo.endsWith("\\"),
      };
      continue;
    }
    const prefixo = (linhasOriginais[i] ?? "").match(/^[\t ]*/)?.[0] ?? "";
    if (prefixo.includes("\t") && prefixo.includes(" ")) {
      return { tipo: "mistura", linha: i + 1, coluna: 1 };
    }
    const recuo = [...prefixo].reduce(
      (total, char) => total + (char === " " ? 1 : 4),
      0,
    );
    if (anterior?.bloco && recuo <= anterior.recuo) {
      return { tipo: "bloco", linha: i + 1, coluna: recuo + 1 };
    }
    if (recuo > (niveis.at(-1) ?? 0)) {
      if (!anterior?.bloco) {
        return { tipo: "inesperado", linha: i + 1, coluna: recuo + 1 };
      }
      niveis.push(recuo);
    } else if (recuo < (niveis.at(-1) ?? 0)) {
      while (niveis.length > 1 && recuo < (niveis.at(-1) ?? 0)) niveis.pop();
      if (recuo !== (niveis.at(-1) ?? 0)) {
        return { tipo: "desrecuo", linha: i + 1, coluna: recuo + 1 };
      }
    }
    if (
      cabecalhos.test(conteudo) &&
      profundidade + delta === 0 &&
      !/:\s*$/.test(conteudo) &&
      !/:\s+\S/.test(conteudo)
    ) {
      return { tipo: "dois-pontos", linha: i + 1, coluna: recuo + 1 };
    }
    profundidade = Math.max(0, profundidade + delta);
    anterior = {
      linha: i + 1,
      recuo,
      // Linha terminando em dois-pontos abre bloco (inclui braço
      // de match do GDScript e case do Python).
      bloco: /:\s*$/.test(conteudo),
      continuacao: conteudo.endsWith("\\"),
    };
  }
  if (anterior?.bloco) {
    return {
      tipo: "bloco",
      linha: anterior.linha + 1,
      coluna: anterior.recuo + 1,
    };
  }
  return null;
}
function trechoDoErro(
  codigo: string,
  linha: number,
  coluna = 1,
  tamanho = 1,
): string {
  const texto = codigo.split("\n")[linha - 1] ?? "";
  const numero = String(linha);
  return `${numero} | ${texto}\n${" ".repeat(numero.length)} | ${" ".repeat(Math.max(0, coluna - 1))}${"^".repeat(Math.max(1, tamanho))}`;
}
function validarCodigoEditor(codigo: string): string | null {
  const linguagem = arquivos[arquivoAtual()].linguagem;
  const arquivo = nomeArquivoEditor();
  const comando = comandoEditor();
  const mascarado = mascararCodigo(codigo, linguagem);
  const primeiro = primeiroTrechoSignificativo(codigo, mascarado.texto);
  const erro = (detalhe: string) => `${comando}\n${detalhe}`;
  const vazio = en()
    ? "empty code; nothing to run"
    : "código vazio; nada para executar";

  if (!primeiro) {
    if (linguagem === "typescript") {
      return erro(`${arquivo}:1:1 - error: ${vazio}.`);
    }
    if (linguagem === "rust") {
      return erro(
        "error[E0601]: `main` function not found in crate `vectora`\n" +
          "  = help: consider adding a `main` function to `vectora.rs`\n" +
          "error: could not compile `vectora` due to 1 previous error",
      );
    }
    if (linguagem === "python") {
      return erro(`  File "${arquivo}", line 1\nSyntaxError: ${vazio}`);
    }
    if (linguagem === "go") {
      return erro(`./${arquivo}:1:1: expected 'package', found 'EOF'`);
    }
    return erro(
      `Parse Error: Unexpected end of file (${vazio}).\n` +
        `   at: GDScript::reload (res://${arquivo}:1)`,
    );
  }

  if (mascarado.erro) {
    const { linha, coluna } = posicaoNoCodigo(codigo, mascarado.erro.indice);
    const string = mascarado.erro.tipo === "string";
    if (linguagem === "typescript") {
      return erro(
        `${arquivo}:${linha}:${coluna} - error ${string ? "TS1002: Unterminated string literal" : "TS1010: '*/' expected"}.`,
      );
    }
    if (linguagem === "rust") {
      return erro(
        `error: unterminated ${string ? "string literal" : "block comment"}\n` +
          ` --> ${arquivo}:${linha}:${coluna}\n${trechoDoErro(codigo, linha, coluna)}\n` +
          "error: could not compile `vectora` due to 1 previous error",
      );
    }
    if (linguagem === "python") {
      return erro(
        `  File "${arquivo}", line ${linha}\n` +
          `    ${(codigo.split("\n")[linha - 1] ?? "").trim()}\n` +
          `SyntaxError: unterminated string literal (detected at line ${linha})`,
      );
    }
    if (linguagem === "go") {
      return erro(
        `./${arquivo}:${linha}:${coluna}: ${string ? "string literal not terminated" : "comment not terminated"}`,
      );
    }
    return erro(
      `Parse Error: Unterminated string.\n   at: GDScript::reload (res://${arquivo}:${linha})`,
    );
  }

  // Primeiro token já denuncia texto aleatório nas linguagens com
  // ponto de entrada rígido.
  if (linguagem === "go" && primeiro.token !== "package") {
    const encontrado = /^[A-Za-z_]/.test(primeiro.token)
      ? primeiro.token
      : `'${primeiro.token}'`;
    return erro(
      `./${arquivo}:${primeiro.linha}:${primeiro.coluna}: expected 'package', found ${encontrado}`,
    );
  }
  if (linguagem === "rust") {
    const itens = new Set(
      "# use fn struct enum impl trait const static mod pub type macro_rules extern async unsafe crate".split(
        " ",
      ),
    );
    if (!itens.has(primeiro.token)) {
      return erro(
        `error: expected item, found \`${primeiro.token}\`\n` +
          ` --> ${arquivo}:${primeiro.linha}:${primeiro.coluna}\n` +
          `${trechoDoErro(codigo, primeiro.linha, primeiro.coluna, primeiro.token.length)}\n` +
          "error: could not compile `vectora` due to 1 previous error",
      );
    }
  }
  if (linguagem === "gdscript") {
    const comecos = new Set(
      "@ extends class_name signal enum const var func static".split(" "),
    );
    if (!comecos.has(primeiro.token)) {
      const detalhe = /^[A-Za-z_]/.test(primeiro.token)
        ? `Unexpected identifier "${primeiro.token}" in class body`
        : `Unexpected token "${primeiro.token}"`;
      return erro(
        `Parse Error: ${detalhe}.\n` +
          `${trechoDoErro(codigo, primeiro.linha, primeiro.coluna, primeiro.token.length)}\n` +
          `   at: GDScript::reload (res://${arquivo}:${primeiro.linha})`,
      );
    }
  }

  const solta = linhaDeTextoSolto(mascarado.texto, linguagem);
  if (solta) {
    if (linguagem === "typescript") {
      return erro(
        `${arquivo}:${solta.linha}:${solta.coluna} - error TS2304: Cannot find name '${solta.token}'.`,
      );
    }
    if (linguagem === "rust") {
      return erro(
        `error: expected item, found \`${solta.token}\`\n` +
          ` --> ${arquivo}:${solta.linha}:${solta.coluna}\n` +
          `${trechoDoErro(codigo, solta.linha, solta.coluna, solta.token.length)}\n` +
          "error: could not compile `vectora` due to 1 previous error",
      );
    }
    if (linguagem === "python") {
      const texto = (codigo.split("\n")[solta.linha - 1] ?? "").trim();
      return erro(
        `  File "${arquivo}", line ${solta.linha}\n    ${texto}\n` +
          `    ${" ".repeat(Math.max(0, solta.colunaSegunda - solta.coluna))}${"^".repeat(solta.tokenSegunda.length)}\n` +
          "SyntaxError: invalid syntax",
      );
    }
    if (linguagem === "go") {
      return erro(
        `./${arquivo}:${solta.linha}:${solta.coluna}: syntax error: unexpected ${solta.token}`,
      );
    }
    return erro(
      `Parse Error: Unexpected identifier "${solta.token}" in class body.\n` +
        `${trechoDoErro(codigo, solta.linha, solta.coluna, solta.token.length)}\n` +
        `   at: GDScript::reload (res://${arquivo}:${solta.linha})`,
    );
  }

  const delimitador = verificarDelimitadores(codigo, mascarado.texto);
  if (delimitador) {
    const { linha, coluna, esperado, encontrado } = delimitador;
    if (linguagem === "typescript") {
      return erro(
        `${arquivo}:${linha}:${coluna} - error TS1005: '${esperado ?? encontrado}' expected.`,
      );
    }
    if (linguagem === "rust") {
      return erro(
        `error: mismatched closing delimiter: \`${encontrado}\`${esperado ? `, expected \`${esperado}\`` : ""}\n` +
          ` --> ${arquivo}:${linha}:${coluna}\n${trechoDoErro(codigo, linha, coluna)}\n` +
          "error: could not compile `vectora` due to 1 previous error",
      );
    }
    if (linguagem === "python") {
      const detalhe =
        encontrado === "EOF"
          ? `SyntaxError: '${esperado}' was never closed`
          : `SyntaxError: closing parenthesis '${encontrado}' does not match opening parenthesis '${esperado === ")" ? "(" : esperado === "]" ? "[" : "{"}'`;
      return erro(`  File "${arquivo}", line ${linha}\n${detalhe}`);
    }
    if (linguagem === "go") {
      return erro(
        `./${arquivo}:${linha}:${coluna}: syntax error: unexpected ${encontrado === "EOF" ? "EOF" : encontrado}${esperado ? `, expected ${esperado}` : ""}`,
      );
    }
    return erro(
      `Parse Error: Expected closing "${esperado ?? encontrado}".\n` +
        `   at: GDScript::reload (res://${arquivo}:${linha})`,
    );
  }

  if (["python", "gdscript"].includes(linguagem)) {
    const indentacao = erroDeIndentacao(codigo, mascarado.texto, linguagem);
    if (indentacao) {
      const mensagensPython: Record<TipoErroIndentacao, string> = {
        mistura: "TabError: inconsistent use of tabs and spaces in indentation",
        bloco: "IndentationError: expected an indented block",
        inesperado: "IndentationError: unexpected indent",
        desrecuo:
          "IndentationError: unindent does not match any outer indentation level",
        "dois-pontos": "SyntaxError: expected ':'",
      };
      const mensagensGd: Record<TipoErroIndentacao, string> = {
        mistura: "Parse Error: Mixed tabs and spaces in indentation",
        bloco: "Parse Error: Expected indented block",
        inesperado: "Parse Error: Unexpected indent",
        desrecuo: "Parse Error: Unindent does not match any outer level",
        "dois-pontos": 'Parse Error: Expected ":"',
      };
      if (linguagem === "python") {
        return erro(
          `  File "${arquivo}", line ${indentacao.linha}\n${mensagensPython[indentacao.tipo]}`,
        );
      }
      return erro(
        `${mensagensGd[indentacao.tipo]}.\n` +
          `   at: GDScript::reload (res://${arquivo}:${indentacao.linha})`,
      );
    }
  }

  // Ponto de entrada / estrutura mínima de cada exemplo.
  if (linguagem === "typescript") {
    const temPalavraChave =
      /\b(?:const|let|var|function|class|interface|type|enum|import|export|return|if|for|while|switch|try|throw|new|await|async|console)\b/.test(
        mascarado.texto,
      );
    if (!temPalavraChave) {
      const detalhe = /^[A-Za-z_$]/.test(primeiro.token)
        ? `error TS2304: Cannot find name '${primeiro.token}'`
        : "error TS1005: ';' expected";
      return erro(
        `${arquivo}:${primeiro.linha}:${primeiro.coluna} - ${detalhe}.`,
      );
    }
  }
  if (linguagem === "rust" && !/\bfn\s+main\s*\(/.test(mascarado.texto)) {
    return erro(
      "error[E0601]: `main` function not found in crate `vectora`\n" +
        ` --> ${arquivo}:${primeiro.linha}:${primeiro.coluna}\n` +
        `${trechoDoErro(codigo, primeiro.linha, primeiro.coluna, primeiro.token.length)}\n` +
        "  = help: consider adding a `main` function to `vectora.rs`\n" +
        "error: could not compile `vectora` due to 1 previous error",
    );
  }
  if (linguagem === "python") {
    const temEstrutura =
      /^\s*(?:async\s+def|def|import|from\s+\S+\s+import)\b/m.test(
        mascarado.texto,
      );
    if (!temEstrutura) {
      const esperado = en()
        ? "expected 'def' or 'import'"
        : "esperado 'def' ou 'import'";
      return erro(
        `  File "${arquivo}", line ${primeiro.linha}\nSyntaxError: ${esperado}`,
      );
    }
  }
  if (linguagem === "go") {
    const pacote = mascarado.texto.match(/^\s*package\s+([A-Za-z_]\w*)/m);
    if (!pacote) {
      return erro(
        `./${arquivo}:${primeiro.linha}:${primeiro.coluna}: expected 'IDENT', found '${primeiro.token}'`,
      );
    }
    if (pacote[1] !== "main") {
      return erro(`package ${pacote[1]} is not a main package`);
    }
    if (!/\bfunc\s+main\s*\(/.test(mascarado.texto)) {
      return erro(
        `./${arquivo}:${primeiro.linha}:${primeiro.coluna}: function main is undeclared in the main package`,
      );
    }
  }
  if (
    linguagem === "gdscript" &&
    !/^\s*(?:extends|func)\b/m.test(mascarado.texto)
  ) {
    const esperado = en()
      ? 'Expected "extends" or "func"'
      : 'Esperado "extends" ou "func"';
    return erro(
      `Parse Error: ${esperado}.\n` +
        `   at: GDScript::reload (res://${arquivo}:${primeiro.linha})`,
    );
  }
  return null;
}

// ---------- playground: parsers reais (pacotes, sem CDN) ----------
// Carregamento por linguagem: a gramática da aba aberta é
// pré-carregada em tempo ocioso depois que o editor monta, pra
// primeira saída do Rodar não pagar download e compilação do
// WASM. Nada disso pesa na abertura da página e nenhuma outra
// linguagem é baixada antes da hora. Gramática WASM fica em
// cache na memória; trocar de arquivo pré-carrega a nova. Os
// assets saem dos pacotes instalados via `?url` do Vite e são
// servidos com cache imutável (vercel.json na raiz).
let treeSitterPromessa: Promise<typeof import("web-tree-sitter")> | null = null;
const gramaticasCarregadas: Partial<
  Record<Linguagem, import("web-tree-sitter").Language>
> = {};
let analisadorGdscript: InstanceType<
  typeof import("@gdscript-analyzer/wasm").Analyzer
> | null = null;

const urlGramatica = async (linguagem: Linguagem): Promise<string> => {
  switch (linguagem) {
    case "typescript":
      return (
        await import("tree-sitter-wasms/out/tree-sitter-typescript.wasm?url")
      ).default;
    case "rust":
      return (await import("tree-sitter-wasms/out/tree-sitter-rust.wasm?url"))
        .default;
    case "python":
      return (await import("tree-sitter-wasms/out/tree-sitter-python.wasm?url"))
        .default;
    case "go":
      return (await import("tree-sitter-wasms/out/tree-sitter-go.wasm?url"))
        .default;
    default:
      throw new Error(`sem gramática tree-sitter para ${linguagem}`);
  }
};

async function carregarAnalisadorGdscript() {
  if (!analisadorGdscript) {
    const modulo = await import("@gdscript-analyzer/wasm");
    const wasm = (
      await import("@gdscript-analyzer/wasm/gdscript_wasm_bg.wasm?url")
    ).default;
    await modulo.default({ module_or_path: wasm });
    analisadorGdscript = new modulo.Analyzer();
  }
  return analisadorGdscript;
}

async function carregarParserTreeSitter(linguagem: Linguagem) {
  if (!treeSitterPromessa) {
    treeSitterPromessa = (async () => {
      const modulo = await import("web-tree-sitter");
      const wasm = (await import("web-tree-sitter/tree-sitter.wasm?url"))
        .default;
      await modulo.Parser.init({ locateFile: () => wasm });
      return modulo;
    })();
    // Falha de carregamento não fica cacheada: próximo clique
    // tenta de novo.
    treeSitterPromessa.catch(() => {
      treeSitterPromessa = null;
    });
  }
  const modulo = await treeSitterPromessa;
  if (!gramaticasCarregadas[linguagem]) {
    gramaticasCarregadas[linguagem] = await modulo.Language.load(
      await urlGramatica(linguagem),
    );
  }
  const gramatica = gramaticasCarregadas[linguagem];
  if (!gramatica) throw new Error(`gramática não carregou: ${linguagem}`);
  const parser = new modulo.Parser();
  parser.setLanguage(gramatica);
  return parser;
}

// Pré-carga ociosa do parser da linguagem aberta: agenda em
// requestIdleCallback (fallback: setTimeout) e engole falha —
// se não carregar aqui, o Rodar tenta de novo pelo caminho
// normal, com o fallback honesto de sempre.
const preloadScheduled = new Set<Linguagem>();
function scheduleParserPreload(language: Linguagem) {
  if (preloadScheduled.has(language)) return;
  preloadScheduled.add(language);
  const load = () => {
    const loading =
      language === "gdscript"
        ? carregarAnalisadorGdscript()
        : carregarParserTreeSitter(language);
    loading.catch(() => preloadScheduled.delete(language));
  };
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(load, { timeout: 3000 });
  } else {
    globalThis.setTimeout(load, 200);
  }
}

interface DiagnosticoGdscript {
  severity: string;
  message: string;
  range: { start: number; end: number };
}

// Parse de verdade: devolve o erro formatado na linguagem, ou
// null se parseou. Lança se o parser não carregar — quem chama
// decide o fallback honesto.
async function erroDeParse(codigo: string): Promise<string | null> {
  const linguagem = arquivos[arquivoAtual()].linguagem;
  const arquivo = nomeArquivoEditor();
  const comando = comandoEditor();
  let linha = 1;
  let coluna = 1;
  let tamanho = 1;
  let faltando: string | null = null;
  if (linguagem === "gdscript") {
    const parser = await carregarAnalisadorGdscript();
    // Diagnóstico real do analisador: só severidade de erro
    // barra a execução; aviso (divisão inteira etc.) não.
    const uri = "inmemory://player_fighter.gd";
    parser.openDocument(uri, codigo, null);
    const diagnosticos = parser.diagnostics(uri) as DiagnosticoGdscript[];
    const diagnostico = diagnosticos.find((d) => d.severity === "error");
    if (!diagnostico) return null;
    // Range vem em offset de bytes UTF-8; converte pra índice
    // da string antes de tirar linha/coluna.
    const bytes = new TextEncoder().encode(codigo);
    const indice = new TextDecoder().decode(
      bytes.slice(0, diagnostico.range.start),
    ).length;
    ({ linha, coluna } = posicaoNoCodigo(codigo, indice));
    tamanho = Math.max(1, diagnostico.range.end - diagnostico.range.start);
    return (
      `${comando}\nParse Error: ${diagnostico.message}\n` +
      `${trechoDoErro(codigo, linha, coluna, tamanho)}\n` +
      `   at: GDScript::reload (res://${arquivo}:${linha})`
    );
  }
  const parser = await carregarParserTreeSitter(linguagem);
  const arvore = parser.parse(codigo);
  if (!arvore || !arvore.rootNode.hasError) return null;
  const erro = primeiroErroTreeSitter(arvore.rootNode);
  if (!erro) return null;
  ({ linha, coluna, tamanho, faltando } = erro);
  const token =
    codigo
      .split("\n")
      [linha - 1]?.slice(coluna - 1)
      .match(/^[A-Za-z_À-ÖØ-öø-ÿ][\wÀ-ÖØ-öø-ÿ]*|^\S/)?.[0] ?? "EOF";
  const trecho = trechoDoErro(codigo, linha, coluna, tamanho);
  if (linguagem === "typescript") {
    return (
      `${comando}\n${arquivo}:${linha}:${coluna} - error ` +
      `${faltando ? `TS1005: '${faltando}' expected` : `TS1005: ';' expected, found '${token}'`}.`
    );
  }
  if (linguagem === "rust") {
    return (
      `${comando}\nerror: expected item, found \`${token}\`\n` +
      ` --> ${arquivo}:${linha}:${coluna}\n${trecho}\n` +
      "error: could not compile `vectora` due to 1 previous error"
    );
  }
  if (linguagem === "python") {
    const texto = (codigo.split("\n")[linha - 1] ?? "").trim();
    return (
      `${comando}\n  File "${arquivo}", line ${linha}\n    ${texto}\n` +
      "SyntaxError: invalid syntax"
    );
  }
  if (linguagem === "go") {
    return (
      `${comando}\n./${arquivo}:${linha}:${coluna}: syntax error: ` +
      `unexpected ${token}${faltando ? `, expected ${faltando}` : ""}`
    );
  }
  return (
    `${comando}\nParse Error: Unexpected token "${token}".\n${trecho}\n` +
    `   at: GDScript::reload (res://${arquivo}:${linha})`
  );
}

function primeiroErroTreeSitter(no: TreeSitterNode): {
  linha: number;
  coluna: number;
  tamanho: number;
  faltando: string | null;
} | null {
  if (no.isError || no.isMissing || no.type === "ERROR") {
    return {
      linha: no.startPosition.row + 1,
      coluna: no.startPosition.column + 1,
      tamanho: Math.max(1, no.endIndex - no.startIndex),
      faltando: no.isMissing ? no.type : null,
    };
  }
  for (const filho of no.children) {
    if (!filho) continue;
    const erro = primeiroErroTreeSitter(filho);
    if (erro) return erro;
  }
  return null;
}

// ---------- componente ----------
// A aba só monta quando ativa (Radix desmonta as outras), então
// Monaco e xterm nascem no useEffect e são descartados no
// cleanup; o que precisa sobreviver (código editado, saída,
// arquivo) mora na store, igual ao estado do lab/html.
const ABAS_ARQUIVO: { id: ArquivoId; rotulo: string }[] = [
  { id: "briefingjs", rotulo: "briefingjs.ts" },
  { id: "vectora", rotulo: "vectora.rs" },
  { id: "imagens", rotulo: "otimizar_imagens.py" },
  { id: "healthcheck", rotulo: "healthcheck.go" },
  { id: "ability", rotulo: "player_fighter.gd" },
];

// Workers do Monaco saem dos pacotes via `?worker` do Vite; o
// de TypeScript é o que dá hover/diagnóstico no briefingjs.ts.
async function workerMonaco(rotulo: string): Promise<Worker> {
  switch (rotulo) {
    case "typescript":
    case "javascript": {
      const { default: TsWorker } =
        await import("monaco-editor/language/typescript/ts.worker?worker");
      return new TsWorker();
    }
    case "css":
    case "scss":
    case "less": {
      const { default: CssWorker } =
        await import("monaco-editor/language/css/css.worker?worker");
      return new CssWorker();
    }
    case "html":
    case "handlebars":
    case "razor": {
      const { default: HtmlWorker } =
        await import("monaco-editor/language/html/html.worker?worker");
      return new HtmlWorker();
    }
    case "json": {
      const { default: JsonWorker } =
        await import("monaco-editor/language/json/json.worker?worker");
      return new JsonWorker();
    }
    default: {
      const { default: EditorWorker } =
        await import("monaco-editor/editor/editor.worker?worker");
      return new EditorWorker();
    }
  }
}

export function Editor() {
  const idioma = useLab((s) => s.idioma);
  const tema = useLab((s) => s.tema);
  const arquivo = useLab((s) => s.arquivo);
  const set = useLab((s) => s.set);
  const [rodando, setRodando] = useState(false);

  const caixaMonacoRef = useRef<HTMLDivElement>(null);
  const caixaSaidaRef = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<EditorMonaco | null>(null);
  const fallbackRef = useRef<HTMLTextAreaElement | null>(null);
  const saidaTermRef = useRef<TerminalSaida | null>(null);
  const saidaFitRef = useRef<FitSaida | null>(null);
  const saidaPromessaRef = useRef<Promise<void> | null>(null);
  const saidaObserverRef = useRef<ResizeObserver | null>(null);
  const saidaPlaceholderRef = useRef(!useLab.getState().saida);
  const montadoRef = useRef(false);
  // Geração da montagem: inicialização assíncrona de uma
  // montagem anterior (StrictMode/desmonte) não cria editor
  // nem terminal na montagem seguinte.
  const geracaoRef = useRef(0);
  const idiomaAnteriorRef = useRef(idioma);

  const monacoFallback = useCallback(() => {
    // Sem Monaco (pacote falhou ao carregar), o editor vira
    // textarea editável — a feature continua funcionando em vez
    // de mostrar área vazia.
    const caixa = caixaMonacoRef.current;
    if (!caixa || caixa.querySelector("textarea")) return;
    const area = document.createElement("textarea");
    area.className = "editor-fallback";
    area.setAttribute("aria-label", en() ? "Code editor" : "Editor de código");
    area.spellcheck = false;
    area.wrap = "soft";
    area.value = codigoAtual();
    area.addEventListener("input", () => guardarCodigo(area.value));
    caixa.append(area);
    fallbackRef.current = area;
  }, []);

  const iniciarMonaco = useCallback(async () => {
    if (editorRef.current) {
      editorRef.current.layout();
      return;
    }
    const geracao = geracaoRef.current;
    try {
      globalThis.MonacoEnvironment = {
        getWorker: (_workerId, rotulo) => workerMonaco(rotulo),
      };
      const monaco = await import("monaco-editor");
      if (geracaoRef.current !== geracao || !caixaMonacoRef.current) return;
      monacoRef.current = monaco;
      registrarGdscript(monaco);
      const arquivo = arquivos[arquivoAtual()];
      const codigoInicial = codigoAtual();
      // Tema do Monaco na paleta do site, pra não parecer uma caixa
      // cinza colada dentro da janela zinc/azul.
      monaco.editor.defineTheme("brunosrz", {
        base: "vs-dark",
        inherit: true,
        rules: [
          { token: "comment", foreground: "6f7a6a", fontStyle: "italic" },
          { token: "keyword", foreground: "8fc7ff" },
          { token: "string", foreground: "d8a97e" },
          { token: "number", foreground: "fbbf24" },
        ],
        colors: {
          "editor.background": "#101013",
          "editor.foreground": "#d4d4d8",
          "editorLineNumber.foreground": "#55555f",
          "editorLineNumber.activeForeground": "#a1a1aa",
          "editorCursor.foreground": "#3399ff",
          "editor.selectionBackground": "#3399ff33",
          "editor.lineHighlightBackground": "#ffffff08",
          "editorIndentGuide.background1": "#26262c",
          "editorIndentGuide.activeBackground1": "#3a3a42",
          "editorWidget.background": "#1d1d20",
          "editorWidget.border": "#2b2b31",
        },
      });
      const editor = monaco.editor.create(caixaMonacoRef.current, {
        value: codigoInicial,
        language: arquivo.linguagem,
        theme: useLab.getState().tema === "claro" ? "vs" : "brunosrz",
        automaticLayout: true,
        // Hover/suggest como fixed: sem isso o overflow:hidden da
        // janela do playground corta a dica na borda do editor.
        fixedOverflowWidgets: true,
        // Quebra de linha ligada em todos os arquivos: nada de
        // scroll horizontal escondendo o fim da linha.
        wordWrap: "on",
        wrappingIndent: "indent",
        scrollbar: { horizontal: "hidden" },
        minimap: { enabled: false },
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontSize: 13,
        lineHeight: 21,
        padding: { top: 14, bottom: 14 },
        renderLineHighlight: "line",
        scrollBeyondLastLine: false,
      });
      editorRef.current = editor;
      editor.onDidChangeModelContent(() => {
        guardarCodigo(editor.getValue());
      });
    } catch {
      if (montadoRef.current) monacoFallback();
    }
  }, [monacoFallback]);

  const iniciarSaida = useCallback((): Promise<void> => {
    if (saidaTermRef.current) {
      saidaFitRef.current?.fit();
      return Promise.resolve();
    }
    if (saidaPromessaRef.current) return saidaPromessaRef.current;
    const caixa = caixaSaidaRef.current;
    if (!caixa) return Promise.resolve();
    const geracao = geracaoRef.current;
    saidaPromessaRef.current = (async () => {
      try {
        const [{ Terminal }, { FitAddon }] = await Promise.all([
          import("@xterm/xterm"),
          import("@xterm/addon-fit"),
        ]);
        // Mesma espera da fonte do terminal interativo: sem ela o
        // xterm mede a célula errado e as letras grudam.
        try {
          await document.fonts.load('13.5px "JetBrains Mono"');
        } catch {
          /* segue com a stack de reserva */
        }
        if (geracaoRef.current !== geracao) return;
        const term = new Terminal({
          convertEol: true,
          allowTransparency: true,
          disableStdin: true,
          fontFamily:
            '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 13.5,
          fontWeight: 400,
          fontWeightBold: 700,
          lineHeight: 1.5,
          letterSpacing: 0,
          cursorBlink: false,
          cursorStyle: "bar",
          cursorInactiveStyle: "none",
          scrollback: 1000,
          theme: temaTerminal,
        });
        const fit = new FitAddon();
        term.loadAddon(fit);
        saidaTermRef.current = term;
        saidaFitRef.current = fit;
        term.open(caixa);
        fit.fit();
        if (window.ResizeObserver) {
          saidaObserverRef.current = new ResizeObserver(() => fit.fit());
          saidaObserverRef.current.observe(caixa);
        }
        const saida = useLab.getState().saida;
        if (saida) {
          // Última execução restaurada, colorida do mesmo jeito.
          term.write(
            saida.erro
              ? `\x1b[38;2;248;113;113m${saida.texto}\x1b[0m`
              : colorirSaida(saida.texto),
          );
          term.scrollToBottom();
        } else {
          term.writeln(
            `\x1b[38;2;113;113;122m${en() ? "Output shows up here." : "Saída aparece aqui."}\x1b[0m`,
          );
        }
      } catch {
        // Sem xterm, cai num <pre> com scroll interno bem feito.
        if (
          geracaoRef.current !== geracao ||
          caixa.querySelector(".saida-fallback")
        ) {
          return;
        }
        const saida = useLab.getState().saida;
        const pre = document.createElement("pre");
        pre.className = "saida-fallback";
        pre.style.color = saida?.erro ? "#f87171" : "";
        pre.textContent = saida
          ? saida.texto
          : en()
            ? "Output shows up here."
            : "Saída aparece aqui.";
        caixa.append(pre);
        pre.scrollTop = pre.scrollHeight;
      }
    })();
    return saidaPromessaRef.current;
  }, []);

  const mostrarPlaceholderSaida = useCallback(() => {
    saidaPlaceholderRef.current = true;
    const texto = en() ? "Output shows up here." : "Saída aparece aqui.";
    if (saidaTermRef.current) {
      saidaTermRef.current.reset();
      saidaTermRef.current.writeln(`\x1b[38;2;113;113;122m${texto}\x1b[0m`);
    } else {
      const pre =
        caixaSaidaRef.current?.querySelector<HTMLElement>(".saida-fallback");
      if (pre) {
        pre.textContent = texto;
        pre.style.color = "";
      }
    }
  }, []);

  const escreverSaida = useCallback(
    async (texto: string, erro = false) => {
      saidaPlaceholderRef.current = false;
      useLab.getState().set({ saida: { texto, erro } });
      await iniciarSaida();
      if (saidaTermRef.current) {
        saidaTermRef.current.reset();
        saidaTermRef.current.write(
          erro ? `\x1b[38;2;248;113;113m${texto}\x1b[0m` : colorirSaida(texto),
        );
        saidaTermRef.current.scrollToBottom();
        return;
      }
      const pre =
        caixaSaidaRef.current?.querySelector<HTMLElement>(".saida-fallback");
      if (pre) {
        pre.textContent = texto;
        pre.style.color = erro ? "#f87171" : "";
        pre.scrollTop = pre.scrollHeight;
      }
    },
    [iniciarSaida],
  );

  const mostrarArquivo = useCallback(() => {
    const arquivo = arquivos[arquivoAtual()];
    if (editorRef.current && monacoRef.current) {
      const modelo = editorRef.current.getModel();
      if (modelo) {
        monacoRef.current.editor.setModelLanguage(modelo, arquivo.linguagem);
      }
      editorRef.current.setValue(codigoAtual());
    } else if (fallbackRef.current) {
      fallbackRef.current.value = codigoAtual();
    }
  }, []);

  // Nascimento e morte do Monaco/xterm junto com a aba.
  useEffect(() => {
    geracaoRef.current++;
    montadoRef.current = true;
    void iniciarMonaco();
    void iniciarSaida();
    return () => {
      geracaoRef.current++;
      montadoRef.current = false;
      guardarCodigosPendentes();
      const modelo = editorRef.current?.getModel();
      editorRef.current?.dispose();
      modelo?.dispose();
      editorRef.current = null;
      monacoRef.current = null;
      fallbackRef.current?.remove();
      fallbackRef.current = null;
      saidaObserverRef.current?.disconnect();
      saidaObserverRef.current = null;
      saidaTermRef.current?.dispose();
      saidaTermRef.current = null;
      saidaFitRef.current = null;
      saidaPromessaRef.current = null;
    };
  }, [iniciarMonaco, iniciarSaida]);

  // Troca de arquivo/idioma reflete no editor já montado; o
  // placeholder da saída acompanha o idioma, como no lab/html.
  useEffect(() => {
    mostrarArquivo();
    if (idiomaAnteriorRef.current !== idioma) {
      idiomaAnteriorRef.current = idioma;
      if (saidaPlaceholderRef.current) mostrarPlaceholderSaida();
    }
  }, [arquivo, idioma, mostrarArquivo, mostrarPlaceholderSaida]);

  useEffect(() => {
    monacoRef.current?.editor.setTheme(tema === "claro" ? "vs" : "brunosrz");
  }, [tema]);

  // Aba aberta (inclusive a inicial) pré-carrega o parser da
  // linguagem em tempo ocioso; trocar de arquivo agenda a nova.
  useEffect(() => {
    scheduleParserPreload(arquivos[arquivoAtual()].linguagem);
  }, [arquivo]);

  const resetar = () => {
    guardarCodigosPendentes();
    const atual = arquivoAtual();
    const codigos = { ...useLab.getState().codigos };
    if (codigos[atual]) {
      const porIdioma = { ...codigos[atual] };
      delete porIdioma[idioma];
      if (!Object.keys(porIdioma).length) {
        delete codigos[atual];
      } else {
        codigos[atual] = porIdioma;
      }
    }
    set({ codigos, saida: null });
    mostrarArquivo();
    mostrarPlaceholderSaida();
  };

  const rodar = async () => {
    const codigo = editorRef.current
      ? editorRef.current.getValue()
      : fallbackRef.current
        ? fallbackRef.current.value
        : codigoAtual();
    guardarCodigosPendentes();
    const linguagem = arquivos[arquivoAtual()].linguagem;
    // Estrutural primeiro: vazio/texto solto/sem ponto de entrada
    // nem precisa baixar parser pra saber que está errado.
    const erroValidacao = validarCodigoEditor(codigo);
    if (erroValidacao) {
      void escreverSaida(erroValidacao, true);
      return;
    }
    // Parser de verdade decide o resto da sintaxe. Botão ocupado
    // enquanto baixa gramática, pra clique repetido não empilhar.
    setRodando(true);
    let avisoReserva = "";
    try {
      const erroParse = await erroDeParse(codigo);
      if (erroParse) {
        void escreverSaida(erroParse, true);
        return;
      }
    } catch {
      // Parser indisponível: não finge parse. A estrutural já
      // passou; a saída sai com o aviso de que foi reserva, não
      // parser real.
      avisoReserva = en()
        ? "(parser unavailable — structural check only)\n"
        : "(parser indisponível — só validação estrutural)\n";
    } finally {
      if (montadoRef.current) setRodando(false);
    }
    if (["rust", "python", "go", "gdscript"].includes(linguagem)) {
      // Rust, Python, Go e GDScript não rodam no navegador: a
      // saída é simulada como o comando real do exemplo (cargo
      // run, python3, go run, godot), guardada junto do arquivo.
      const arquivo = arquivos[arquivoAtual()];
      void escreverSaida(
        avisoReserva + ((en() ? arquivo.saidaEn : arquivo.saida) ?? ""),
      );
      return;
    }
    const linhas: string[] = [];
    const consoleFalso = {
      log: (...args: unknown[]) => linhas.push(args.join(" ")),
    };
    try {
      const executavel = codigo.replace(/export function/g, "function");
      new Function("console", executavel)(consoleFalso);
      void escreverSaida(
        avisoReserva +
          (linhas.join("\n") ||
            (en()
              ? "(no output — add a console.log)"
              : "(sem saída — defina um console.log)")),
      );
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message : String(erro);
      void escreverSaida(`${en() ? "Error" : "Erro"}: ${mensagem}`, true);
    }
  };

  return (
    <div className="tab-painel pg-janela" data-painel="editor">
      <div className="pg-topo">
        <span className="pg-titulo">~/brunosrz/playground/editor</span>
        <span className="pg-acoes">
          <button
            type="button"
            className="pg-acao secundaria"
            id="resetar-codigo"
            onClick={resetar}
          >
            {t(idioma, "Resetar")}
          </button>
          <button
            type="button"
            className="pg-acao"
            id="rodar-codigo"
            disabled={rodando}
            onClick={() => void rodar()}
          >
            {rodando ? (en() ? "Parsing…" : "Parseando…") : t(idioma, "Rodar")}
          </button>
        </span>
      </div>
      <div
        className="editor-abas"
        role="tablist"
        aria-label={t(idioma, "Arquivos")}
      >
        {ABAS_ARQUIVO.map((aba) => (
          <button
            key={aba.id}
            type="button"
            data-arquivo={aba.id}
            aria-selected={arquivo === aba.id}
            onClick={() => set({ arquivo: aba.id })}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>
      <div className="editor-grade">
        <div
          id="monaco"
          ref={caixaMonacoRef}
          aria-label={t(idioma, "Editor de código Monaco")}
        />
        <div className="editor-saida">
          <p className="pg-rotulo">{t(idioma, "Saída")}</p>
          <div
            id="saida-xterm"
            ref={caixaSaidaRef}
            aria-label={t(idioma, "Saída do código (terminal)")}
          />
        </div>
      </div>
    </div>
  );
}
