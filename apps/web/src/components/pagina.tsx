import { useEffect, useState } from "react";
import { motion } from "motion/react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import useEmblaCarousel from "embla-carousel-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Globe,
  Lightbulb,
  Mail,
  Menu,
  MessageCircle,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { z } from "zod";
import { format } from "date-fns";
import { frentes, groupFrontsByYear, linguagens, projetos, t } from "../data";
import { useLab } from "../store";
import { Playground } from "./playground";

const Logo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 20V4h7a5 5 0 0 1 0 10H4m0 0h8a5 5 0 0 1 0 6H4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function Pagina() {
  const s = useLab();
  const { idioma, tema, set } = s;
  const [menu, setMenu] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, align: "start" });

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);
  useEffect(() => {
    document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
  }, [idioma]);

  const frente = frentes.find((f) => f.id === s.trajetoria) ?? frentes[0]!;
  const repos = [...projetos].sort((a, b) =>
    s.ordenacao === "nome"
      ? a.nome.localeCompare(b.nome)
      : s.ordenacao === "stack"
        ? a.stack.localeCompare(b.stack)
        : a.badges.join().localeCompare(b.badges.join()),
  );

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const schema = z.object({
      nome: z
        .string()
        .min(2, idioma === "en" ? "Tell me your name." : "Me diz seu nome."),
      email: z.email(idioma === "en" ? "Invalid email." : "E-mail inválido."),
      whatsapp: z.string().refine(
        (v) => {
          const d = v.replace(/\D/g, "");
          return d.length >= 10 && d.length <= 13;
        },
        idioma === "en"
          ? "Enter a valid WhatsApp number with area code."
          : "Informe um WhatsApp válido com DDD.",
      ),
      mensagem: z
        .string()
        .min(
          10,
          idioma === "en" ? "Write a bit more." : "Escreve um pouco mais.",
        ),
    });
    const r = schema.safeParse(s.formulario);
    if (!r.success) {
      const mapa: Record<string, string> = {};
      for (const issue of r.error.issues)
        mapa[String(issue.path[0])] = issue.message;
      setErros(mapa);
      setOk(false);
      return;
    }
    setErros({});
    setOk(true);
  };

  return (
    <>
      <header className="topo">
        <div className="topo-inner">
          <a
            className="logo"
            href="#inicio"
            aria-label={t(idioma, "brunosrz — início")}
          >
            <Logo />
            brunosrz
          </a>
          <nav
            id="navegacao"
            className={`topo-nav${menu ? " aberta" : ""}`}
            aria-label={t(idioma, "Navegação principal")}
          >
            <a href="#inicio">{t(idioma, "Sobre")}</a>
            <a href="#projetos">{t(idioma, "Projetos")}</a>
            <a href="#trajetoria">{t(idioma, "Trajetória")}</a>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button type="button" className="nav-labs-botao">
                  Labs <ChevronDown size={14} />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="labs-menu" sideOffset={8}>
                  {[
                    "TanStack",
                    "HTML",
                    "vinext",
                    "Remix",
                    "Vue + Nuxt",
                    "Svelte",
                    "Angular",
                    "Astro",
                    "Solid",
                    "Qwik",
                  ].map((lab) => (
                    <DropdownMenu.Item key={lab} asChild>
                      <a
                        className={`labs-item${lab === "TanStack" ? " atual" : ""}`}
                        href="#playground"
                      >
                        {lab}
                      </a>
                    </DropdownMenu.Item>
                  ))}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <a className="nav-contato" href="#contato">
              {t(idioma, "Contato")} <ArrowUpRight size={15} />
            </a>
          </nav>
          <div className="topo-acoes">
            <button
              className="seletor-idioma"
              type="button"
              aria-label="Tema"
              onClick={() =>
                set({ tema: tema === "escuro" ? "claro" : "escuro" })
              }
            >
              {tema === "escuro" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button
              className="seletor-idioma"
              type="button"
              aria-label={
                idioma === "pt"
                  ? "Switch language to English"
                  : "Mudar idioma para português"
              }
              onClick={() => set({ idioma: idioma === "pt" ? "en" : "pt" })}
            >
              <span className={idioma === "pt" ? "seletor-ativo" : ""}>PT</span>
              <span className="seletor-divisor" aria-hidden="true">
                /
              </span>
              <span className={idioma === "en" ? "seletor-ativo" : ""}>EN</span>
            </button>
            <button
              className="menu-botao"
              type="button"
              aria-label="Abrir menu"
              aria-expanded={menu}
              aria-controls="navegacao"
              onClick={() => setMenu(!menu)}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <main id="inicio">
        <section className="hero">
          <motion.div
            className="hero-copy"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="eyebrow">
              <span className="ponto" aria-hidden="true" />
              {t(idioma, "Engenheiro de software · IA aplicada · Produtos")}
            </p>
            <h1>
              {t(idioma, "Transformo ideias complexas em")}{" "}
              <span>{t(idioma, "software útil.")}</span>
            </h1>
            <p className="hero-texto">
              {t(
                idioma,
                "Sou Bruno Soares, engenheiro de software independente que desenvolve produtos com IA, sistemas backend e interfaces cuidadosas. Conecto decisões de produto a código que roda.",
              )}
            </p>
            <div className="hero-ctas">
              <a className="btn btn-primario" href="#projetos">
                {t(idioma, "Conheça meus projetos")} <ArrowRight size={17} />
              </a>
              <a className="btn btn-claro" href="#playground">
                {t(idioma, "Abrir o playground")} <ArrowUpRight size={17} />
              </a>
            </div>
            <p className="hero-status">
              <Globe size={15} />{" "}
              {t(idioma, "São João Batista do Glória, MG · Brasil")}
            </p>
          </motion.div>
          <motion.div
            className="hero-visual"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          >
            <div className="hero-monograma" aria-hidden="true">
              b
            </div>
            <div className="hero-terminal" aria-hidden="true">
              <div className="hero-terminal-topo">
                <small>~/brunosrz/portfolio</small>
              </div>
              <div className="hero-terminal-conteudo">
                <p>
                  <span className="prompt">$</span> whoami
                </p>
                <p className="saida">{t(idioma, "construindo em público")}</p>
                <p>
                  <span className="prompt">01</span>{" "}
                  {t(idioma, "visão de produto")}
                </p>
                <p>
                  <span className="prompt">02</span>{" "}
                  {t(idioma, "engenharia profunda")}
                </p>
                <p>
                  <span className="prompt">03</span>{" "}
                  {t(idioma, "IA com responsabilidade")}
                </p>
              </div>
            </div>
            <p className="hero-badge">
              <Sparkles size={14} /> {t(idioma, "Aberto a novos desafios")}
            </p>
          </motion.div>
        </section>

        <section id="projetos" className="secao">
          <p className="eyebrow">{t(idioma, "Projetos")}</p>
          <h2>{t(idioma, "O que eu construo")}</h2>
          <div className="grade" id="grade-projetos">
            {projetos.map((p) => (
              <article className="card" key={p.nome}>
                <div className="card-topo">
                  <span className="card-icone">
                    <img
                      src={p.img}
                      alt={t(idioma, p.alt)}
                      width={30}
                      height={30}
                    />
                  </span>
                  <span className="badges">
                    {p.badges.map((b) => (
                      <span className="badge" key={b}>
                        {b}
                      </span>
                    ))}
                  </span>
                </div>
                <h3>{p.nome}</h3>
                <p>{t(idioma, p.texto)}</p>
                <a href={p.href}>{t(idioma, "Ver projeto →")}</a>
              </article>
            ))}
          </div>
        </section>

        <section id="trajetoria" className="secao">
          <p className="eyebrow">{t(idioma, "Trajetória")}</p>
          <h2>{t(idioma, "Frentes em paralelo, desde 2020.")}</h2>
          <p className="leitura">
            {t(
              idioma,
              "Comecei em 2020 com Java, publiquei jogo no GameMaker, trabalhei com WordPress, aprendi Godot, passei por FlutterFlow, WeWeb e Figma e em 2024 passei a programar sites com Next.js e Hono; hoje meu foco é a interseção entre engenharia de engines e agentes de IA. As barras são proporcionais ao tempo, de 2020 até hoje, e as frentes seguem em paralelo. Clique numa frente — ela fica salva pra quando você voltar.",
            )}
          </p>
          <div className="trajetoria">
            <div
              className="trajetoria-anos"
              aria-label={t(idioma, "Frentes da trajetória")}
            >
              {groupFrontsByYear(frentes).map((group) => (
                <section
                  key={group.year}
                  aria-labelledby={`trajetoria-${group.year}`}
                >
                  <h3
                    id={`trajetoria-${group.year}`}
                    className="trajetoria-ano"
                  >
                    {group.year}
                  </h3>
                  <ol className="trajetoria-paradas">
                    {group.fronts.map((f) => (
                      <li key={f.id}>
                        <button
                          type="button"
                          data-parada={f.id}
                          aria-pressed={s.trajetoria === f.id}
                          onClick={() => set({ trajetoria: f.id })}
                        >
                          <span className="parada-topo">
                            <span className="parada-marco">
                              {idioma === "en" ? f.marcoEn : f.marco}
                            </span>
                            <span className="parada-titulo">
                              {idioma === "en" ? f.tituloEn : f.titulo}
                            </span>
                          </span>
                          <span
                            className="parada-trilha"
                            style={{ ["--inicio" as string]: `${f.inicio}%` }}
                          />
                        </button>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
            <article className="trajetoria-detalhe" aria-live="polite">
              <p className="detalhe-marco">
                {idioma === "en" ? frente.marcoEn : frente.marco}
              </p>
              <h3>{idioma === "en" ? frente.tituloEn : frente.titulo}</h3>
              <p>{idioma === "en" ? frente.textoEn : frente.texto}</p>
              <p className="badges">
                {frente.badges.map((b) => (
                  <span className="badge" key={b}>
                    {b}
                  </span>
                ))}
              </p>
              <a href={frente.href}>{t(idioma, "Ver projeto →")}</a>
            </article>
          </div>
        </section>

        <section id="dados" className="secao">
          <p className="eyebrow">{t(idioma, "Dados")}</p>
          <h2>{t(idioma, "Repos e tecnologias")}</h2>
          <div className="duas dados-grade">
            <figure className="grafico">
              <div
                style={{ width: "100%", height: 200 }}
                role="img"
                aria-label={t(
                  idioma,
                  "Gráfico de repos públicos por linguagem principal",
                )}
              >
                <ResponsiveContainer>
                  <BarChart
                    data={linguagens}
                    margin={{ top: 16, right: 8, bottom: 0, left: -24 }}
                  >
                    <XAxis
                      dataKey="nome"
                      tick={{ fill: "var(--muted)", fontSize: 10.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "var(--muted)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--blue-soft)" }}
                      contentStyle={{
                        background: "var(--surface-raised)",
                        border: "1px solid var(--line)",
                        borderRadius: 10,
                        color: "var(--text)",
                      }}
                      labelStyle={{ color: "var(--text)" }}
                      itemStyle={{ color: "var(--text)" }}
                    />
                    <Bar dataKey="repos" radius={[6, 6, 0, 0]}>
                      {linguagens.map((l, i) => (
                        <Cell
                          key={l.nome}
                          fill="var(--blue)"
                          fillOpacity={1 - i * 0.1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <figcaption>
                {t(
                  idioma,
                  "Repos públicos por linguagem principal · brunosrz + vectora-workspace-ai (27 repos)",
                )}
              </figcaption>
            </figure>
            <div className="tabela-wrap">
              <table id="tabela-repos">
                <thead>
                  <tr>
                    <th>
                      <button onClick={() => set({ ordenacao: "nome" })}>
                        Repo
                      </button>
                    </th>
                    <th>
                      <button onClick={() => set({ ordenacao: "stack" })}>
                        Stack
                      </button>
                    </th>
                    <th>
                      <button onClick={() => set({ ordenacao: "tipo" })}>
                        Topics
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {repos.map((p) => (
                    <tr key={p.nome}>
                      <td>{p.nome}</td>
                      <td>{p.stack}</td>
                      <td>{p.badges.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div
            className="carrossel"
            aria-label={t(idioma, "Projetos em destaque")}
          >
            <button
              className="carrossel-seta esq"
              aria-label={t(idioma, "Anterior")}
              onClick={() => embla?.scrollPrev()}
            >
              ‹
            </button>
            <div ref={emblaRef} style={{ overflow: "hidden" }}>
              <div
                className="carrossel-trilho"
                id="carrossel-trilho"
                style={{ overflow: "visible" }}
              >
                {projetos.map((p) => (
                  <article className="carrossel-item" key={p.nome}>
                    <span className="badges">
                      {p.badges.map((b) => (
                        <span className="badge" key={b}>
                          {b}
                        </span>
                      ))}
                    </span>
                    <h3>{p.nome}</h3>
                    <p>{t(idioma, p.texto)}</p>
                  </article>
                ))}
              </div>
            </div>
            <button
              className="carrossel-seta dir"
              aria-label={t(idioma, "Próximo")}
              onClick={() => embla?.scrollNext()}
            >
              ›
            </button>
          </div>
        </section>

        <section id="playground" className="secao playground">
          <p className="eyebrow">{t(idioma, "Laboratório")}</p>
          <h2>Playground</h2>
          <p className="leitura">
            {t(
              idioma,
              "Mexa, quebre, recarregue — cada aba é um pedaço do que eu construo, rodando de verdade nesta página, e o estado sobrevive ao reload.",
            )}
          </p>
          <Playground />
        </section>

        <section id="contato" className="secao contato">
          <div className="contato-info">
            <p className="eyebrow">{t(idioma, "Vamos conversar")}</p>
            <h2 className="contato-titulo">
              {t(idioma, "Tem um problema interessante")}{" "}
              <span>{t(idioma, "para resolver?")}</span>
            </h2>
            <p className="leitura">
              {t(
                idioma,
                "Estou aberto a conversas sobre engenharia de software, IA aplicada, ferramentas para devs e desenvolvimento de produtos. Conte o que você está criando.",
              )}
            </p>
            <div className="contato-itens">
              {[
                [
                  "01",
                  <MessageCircle key="i" size={18} />,
                  "Conversa direta",
                  "Sem intermediário: você fala com quem projeta, constrói e entrega.",
                ],
                [
                  "02",
                  <Lightbulb key="i" size={18} />,
                  "Problema antes da solução",
                  "Primeiro entender o que precisa existir; a stack vem depois, a serviço do produto.",
                ],
                [
                  "03",
                  <Sparkles key="i" size={18} />,
                  "Feature, não só código",
                  "Entrega com a qualidade e a agilidade que ela precisa: testes, CI e distribuição.",
                ],
              ].map(([marca, icone, titulo, texto]) => (
                <div className="contato-item" key={marca as string}>
                  <span className="contato-marca">{marca}</span>
                  <span className="contato-icone">{icone}</span>
                  <div>
                    <h3>{t(idioma, titulo as string)}</h3>
                    <p>{t(idioma, texto as string)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="contato-card">
            <div className="contato-card-topo">
              <span className="contato-card-rotulo">
                {t(idioma, "Mensagem")}
              </span>
              <Mail size={18} color="var(--blue)" />
            </div>
            <h3 className="contato-card-titulo">
              {t(idioma, "Conte o que você está criando")}
            </h3>
            <p className="contato-card-texto">
              {t(
                idioma,
                "Preencha e a mensagem sai pronta; respondo pelo e-mail que você deixar.",
              )}
            </p>
            <form id="form-contato" noValidate onSubmit={enviar}>
              <label>
                {t(idioma, "Nome")}
                <input
                  name="nome"
                  type="text"
                  autoComplete="name"
                  value={s.formulario.nome}
                  onChange={(e) =>
                    set({
                      formulario: { ...s.formulario, nome: e.target.value },
                    })
                  }
                />
                <span className="erro">{erros.nome ?? ""}</span>
              </label>
              <label>
                E-mail
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={s.formulario.email}
                  onChange={(e) =>
                    set({
                      formulario: { ...s.formulario, email: e.target.value },
                    })
                  }
                />
                <span className="erro">{erros.email ?? ""}</span>
              </label>
              <label>
                WhatsApp
                <input
                  name="whatsapp"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="(11) 99999-9999"
                  value={s.formulario.whatsapp}
                  onChange={(e) =>
                    set({
                      formulario: { ...s.formulario, whatsapp: e.target.value },
                    })
                  }
                />
                <span className="erro">{erros.whatsapp ?? ""}</span>
              </label>
              <label>
                {t(idioma, "Mensagem")}
                <textarea
                  name="mensagem"
                  rows={3}
                  value={s.formulario.mensagem}
                  onChange={(e) =>
                    set({
                      formulario: { ...s.formulario, mensagem: e.target.value },
                    })
                  }
                />
                <span className="erro">{erros.mensagem ?? ""}</span>
              </label>
              <button className="btn btn-primario contato-enviar" type="submit">
                {t(idioma, "Enviar")} <ArrowUpRight size={15} />
              </button>
              {ok && (
                <p className="form-ok">
                  {t(idioma, "Mensagem pronta pra enviar. Obrigado!")}
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="rodape-inner">
          <a
            className="logo rodape-logo"
            href="#inicio"
            aria-label={t(idioma, "brunosrz — início")}
          >
            <Logo />
            brunosrz
          </a>
          <span className="rodape-status">
            {t(idioma, "Engenheiro de software independente · IA aplicada")}
          </span>
          <a className="voltar-topo" href="#inicio">
            {t(idioma, "Voltar ao topo")} <ArrowUp size={15} />
          </a>
          <span className="rodape-copy">© {format(new Date(), "yyyy")}</span>
        </div>
      </footer>
    </>
  );
}
