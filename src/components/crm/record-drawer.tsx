// Ficha 360 em gaveta lateral (PRD §7.3): dados, vínculos navegáveis,
// saúde explicável e timeline unificada com filtros e itens fixáveis.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  FileText,
  History,
  MessageSquare,
  Mic,
  Pin,
  PinOff,
  Plus,
  ShieldCheck,
  StickyNote,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  EntityAvatar,
  Field,
  HealthMeter,
  MoneyText,
  SectionTitle,
  inputClasse,
} from "@/components/crm/ui-bits";
import { cn } from "@/lib/utils";
import { chaveDia, dataHora, dataLonga, horaCurta, relativo, somarHoras } from "@/lib/crm/format";
import {
  formatarCnpj,
  formatarTelefone,
  normalizarEmail,
  normalizarTelefone,
} from "@/lib/crm/hygiene";
import {
  diasParado,
  empresaPorId,
  negocioPorId,
  pessoaPorId,
  saudeNegocio,
  timeline,
  usuarioAtual,
  type ItemTimeline,
} from "@/lib/crm/selectors";
import {
  anonimizarPessoa,
  atualizarPessoa,
  concluirAtividade,
  criarAtividade,
  podeFazer,
  registrarNota,
  useCrm,
} from "@/lib/crm/store";
import type { Atividade, PapelComite } from "@/lib/crm/types";

export type AlvoFicha = { tipo: "pessoa" | "empresa" | "negocio"; id: string };

const FILTROS_TIMELINE = [
  { id: "tudo", rotulo: "Tudo" },
  { id: "conversas", rotulo: "Conversas" },
  { id: "audios", rotulo: "Áudios" },
  { id: "notas", rotulo: "Notas" },
  { id: "atividades", rotulo: "Atividades" },
  { id: "alteracoes", rotulo: "Alterações" },
] as const;

type FiltroTimeline = (typeof FILTROS_TIMELINE)[number]["id"];

const ICONE_TIMELINE: Record<ItemTimeline["tipo"], typeof MessageSquare> = {
  conversa: MessageSquare,
  audio: Mic,
  nota: StickyNote,
  atividade: CalendarClock,
  campo: History,
  proposta: FileText,
  sistema: Activity,
};

const ROTULO_PAPEL: Record<PapelComite, string> = {
  decisor: "Decisor",
  financeiro: "Financeiro",
  tecnico: "Técnico",
  influenciador: "Influenciador",
  champion: "Champion",
  bloqueador: "Bloqueador",
};

const ROTULO_ATIVIDADE: Record<Atividade["tipo"], string> = {
  ligacao: "Ligação",
  reuniao: "Reunião",
  tarefa: "Tarefa",
  email: "E-mail",
};

const HORAS_TAREFA = [4, 24, 48, 72, 168] as const;

function itemPassaFiltro(item: ItemTimeline, filtro: FiltroTimeline): boolean {
  switch (filtro) {
    case "tudo":
      return true;
    case "conversas":
      return item.tipo === "conversa";
    case "audios":
      return item.tipo === "audio";
    case "notas":
      return item.tipo === "nota";
    case "atividades":
      return item.tipo === "atividade";
    case "alteracoes":
      return item.tipo === "campo" || item.tipo === "sistema" || item.tipo === "proposta";
  }
}

function LinhaDado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/50 py-1 last:border-0">
      <span className="shrink-0 text-[10.5px] uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </span>
      <span className="num min-w-0 truncate text-right text-[12.5px] text-foreground">
        {children}
      </span>
    </div>
  );
}

function Vinculo({ children, aoClicar }: { children: ReactNode; aoClicar: () => void }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      className="inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5 text-left text-[12px] font-medium text-primary hover:bg-primary/10"
    >
      <span className="truncate">{children}</span>
      <ChevronRight className="size-3 shrink-0 opacity-70" aria-hidden />
    </button>
  );
}

function LinhaTimeline({
  item,
  fixado,
  aoFixar,
}: {
  item: ItemTimeline;
  fixado: boolean;
  aoFixar: () => void;
}) {
  const Icone = ICONE_TIMELINE[item.tipo];
  const nota = item.tipo === "nota";
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded border border-border/70 px-2 py-1.5",
        nota ? "bg-internal/20" : "bg-background/40",
      )}
    >
      <Icone
        className={cn(
          "mt-0.5 size-3.5 shrink-0",
          nota ? "text-internal-foreground" : "text-muted-foreground",
        )}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] leading-snug text-foreground">{item.titulo}</p>
        {item.detalhe ? (
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
            {item.detalhe}
          </p>
        ) : null}
      </div>
      <span className="num shrink-0 text-[10.5px] text-muted-foreground" title={dataHora(item.em)}>
        {horaCurta(item.em)}
      </span>
      <button
        type="button"
        onClick={aoFixar}
        aria-label={fixado ? "Desafixar item da ficha" : "Fixar item no topo da ficha"}
        aria-pressed={fixado}
        className={cn(
          "shrink-0 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground",
          fixado && "text-primary",
        )}
      >
        {fixado ? <PinOff className="size-3" /> : <Pin className="size-3" />}
      </button>
    </div>
  );
}

export function RecordDrawer({ alvo, aoFechar }: { alvo: AlvoFicha | null; aoFechar: () => void }) {
  const estado = useCrm();
  const [alvoAtual, setAlvoAtual] = useState<AlvoFicha | null>(alvo);
  const [filtro, setFiltro] = useState<FiltroTimeline>("tudo");
  const [fixados, setFixados] = useState<string[]>([]);
  const [nota, setNota] = useState("");
  const [erroNota, setErroNota] = useState("");
  const [tarefaTitulo, setTarefaTitulo] = useState("");
  const [tarefaHoras, setTarefaHoras] = useState<number>(24);
  const [erroTarefa, setErroTarefa] = useState("");
  const [confirmandoAnonimizacao, setConfirmandoAnonimizacao] = useState(false);
  const [editando, setEditando] = useState(false);
  const [formEdicao, setFormEdicao] = useState({ email: "", telefone: "", cargo: "" });
  const [erroEdicao, setErroEdicao] = useState("");
  const painelRef = useRef<HTMLDivElement | null>(null);
  const fecharRef = useRef(aoFechar);

  // Sincroniza o alvo interno quando a gaveta é reaberta em outro registro.
  useEffect(() => {
    setAlvoAtual((atual) => {
      if (!alvo) return null;
      if (atual && atual.tipo === alvo.tipo && atual.id === alvo.id) return atual;
      return { tipo: alvo.tipo, id: alvo.id };
    });
  }, [alvo]);

  useEffect(() => {
    fecharRef.current = aoFechar;
  }, [aoFechar]);

  const aberto = alvo !== null;

  useEffect(() => {
    if (!aberto) return;
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.stopPropagation();
        fecharRef.current();
      }
    }
    window.addEventListener("keydown", aoTeclar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    painelRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aberto]);

  const pessoa = alvoAtual?.tipo === "pessoa" ? pessoaPorId(estado, alvoAtual.id) : undefined;
  const empresa = alvoAtual?.tipo === "empresa" ? empresaPorId(estado, alvoAtual.id) : undefined;
  const negocio = alvoAtual?.tipo === "negocio" ? negocioPorId(estado, alvoAtual.id) : undefined;
  const empresaDaPessoa = empresaPorId(estado, pessoa?.empresaId);
  const pessoaDoNegocio = pessoaPorId(estado, negocio?.pessoaId);
  const empresaDoNegocio = empresaPorId(estado, negocio?.empresaId);
  const matriz = empresaPorId(estado, empresa?.matrizId);
  const usuario = usuarioAtual(estado);
  const podeLgpd = podeFazer(usuario, "lgpd");
  const podeEditar = podeFazer(usuario, "editar");
  const agora = new Date().toISOString();

  const erroTelefoneEdicao = formEdicao.telefone.trim()
    ? normalizarTelefone(formEdicao.telefone)
      ? ""
      : "Telefone inválido: informe DDD + número."
    : "";
  const erroEmailEdicao = formEdicao.email.trim()
    ? normalizarEmail(formEdicao.email)
      ? ""
      : "E-mail inválido ou de domínio descartável."
    : "";

  const chaveAlvo = alvoAtual ? `${alvoAtual.tipo}:${alvoAtual.id}` : "";

  useEffect(() => {
    setNota("");
    setErroNota("");
    setTarefaTitulo("");
    setErroTarefa("");
    setConfirmandoAnonimizacao(false);
    setEditando(false);
    setErroEdicao("");
  }, [chaveAlvo]);

  const itensTimeline = useMemo(() => {
    if (!alvoAtual) return [];
    return timeline(estado, alvoAtual.tipo, alvoAtual.id);
  }, [estado, alvoAtual]);

  const itensFiltrados = useMemo(
    () => itensTimeline.filter((item) => itemPassaFiltro(item, filtro)),
    [itensTimeline, filtro],
  );

  const fixadosItens = useMemo(
    () => itensTimeline.filter((item) => fixados.includes(item.id)),
    [itensTimeline, fixados],
  );

  const grupos = useMemo(() => {
    const mapa = new Map<string, ItemTimeline[]>();
    for (const item of itensFiltrados) {
      if (fixados.includes(item.id)) continue;
      const chave = chaveDia(item.em);
      const lista = mapa.get(chave);
      if (lista) lista.push(item);
      else mapa.set(chave, [item]);
    }
    return [...mapa.entries()];
  }, [itensFiltrados, fixados]);

  const negociosDoAlvo = useMemo(() => {
    const abertos = estado.negocios.filter((n) => !n.excluidoEm && n.status === "aberto");
    if (negocio) return [negocio];
    if (empresa) return abertos.filter((n) => n.empresaId === empresa.id);
    if (pessoa) {
      const proprios = abertos.filter((n) => n.pessoaId === pessoa.id);
      if (proprios.length > 0 || !pessoa.empresaId) return proprios;
      return abertos.filter((n) => n.empresaId === pessoa.empresaId);
    }
    return [];
  }, [estado.negocios, negocio, empresa, pessoa]);

  const saudes = useMemo(
    () => negociosDoAlvo.map((n) => ({ negocio: n, ...saudeNegocio(estado, n, agora) })),
    [estado, negociosDoAlvo, agora],
  );

  const saudeAgregada = saudes.length
    ? Math.round(saudes.reduce((acc, s) => acc + s.valor, 0) / saudes.length)
    : null;
  const saudePrincipal = saudes[0];

  const atividadesAbertas = useMemo(() => {
    if (!alvoAtual) return [];
    return estado.atividades
      .filter(
        (a) =>
          a.entidade === alvoAtual.tipo &&
          a.entidadeId === alvoAtual.id &&
          !a.concluidaEm &&
          !a.excluidoEm,
      )
      .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  }, [estado.atividades, alvoAtual]);

  const colegas = useMemo(() => {
    if (!pessoa?.empresaId) return [];
    return estado.pessoas.filter(
      (p) => !p.excluidoEm && p.id !== pessoa.id && p.empresaId === pessoa.empresaId,
    );
  }, [estado.pessoas, pessoa]);

  const filiais = useMemo(() => {
    if (!empresa) return [];
    return estado.empresas.filter((e) => !e.excluidoEm && e.matrizId === empresa.id);
  }, [estado.empresas, empresa]);

  const pessoasDaEmpresa = useMemo(() => {
    if (!empresa) return [];
    return estado.pessoas.filter((p) => !p.excluidoEm && p.empresaId === empresa.id);
  }, [estado.pessoas, empresa]);

  const negociosDaEmpresa = useMemo(() => {
    if (!empresa) return [];
    return estado.negocios
      .filter((n) => !n.excluidoEm && n.empresaId === empresa.id)
      .sort((a, b) => Number(b.status === "aberto") - Number(a.status === "aberto"));
  }, [estado.negocios, empresa]);

  const negociosDaPessoa = useMemo(() => {
    if (!pessoa) return [];
    return estado.negocios
      .filter((n) => !n.excluidoEm && n.pessoaId === pessoa.id)
      .sort((a, b) => Number(b.status === "aberto") - Number(a.status === "aberto"));
  }, [estado.negocios, pessoa]);

  if (alvo === null) return null;

  const encontrado = Boolean(pessoa ?? empresa ?? negocio);
  const titulo = pessoa?.nome ?? empresa?.nome ?? negocio?.titulo ?? "Registro não encontrado";
  const subtitulo = pessoa
    ? [pessoa.cargo, empresaDaPessoa?.nome].filter(Boolean).join(" · ")
    : empresa
      ? [empresa.setor, [empresa.cidade, empresa.uf].filter(Boolean).join("/")]
          .filter(Boolean)
          .join(" · ")
      : negocio
        ? [empresaDoNegocio?.nome, estado.etapas.find((e) => e.id === negocio.etapaId)?.nome]
            .filter(Boolean)
            .join(" · ")
        : "Este registro saiu da base ou foi excluído.";
  const tipoRotulo = pessoa ? "Pessoa" : empresa ? "Empresa" : negocio ? "Negócio" : "Registro";

  function navegar(proximo: AlvoFicha) {
    setAlvoAtual(proximo);
  }

  function iniciarEdicao() {
    if (!pessoa) return;
    setFormEdicao({
      email: pessoa.email ?? "",
      telefone: pessoa.telefone ?? "",
      cargo: pessoa.cargo ?? "",
    });
    setErroEdicao("");
    setEditando(true);
  }

  function salvarEdicao() {
    if (!pessoa) return;
    if (erroTelefoneEdicao || erroEmailEdicao) return;
    const resultado = atualizarPessoa(pessoa.id, {
      email: formEdicao.email.trim(),
      telefone: formEdicao.telefone.trim(),
      cargo: formEdicao.cargo.trim(),
    });
    if (!resultado.ok) {
      setErroEdicao(resultado.erro);
      toast.error(resultado.erro);
      return;
    }
    setErroEdicao("");
    setEditando(false);
    toast.success("Contato atualizado");
  }

  function alternarFixo(id: string) {
    setFixados((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

  function salvarNota() {
    if (!alvoAtual) return;
    const resultado = registrarNota(alvoAtual.tipo, alvoAtual.id, nota);
    if (!resultado.ok) {
      setErroNota(resultado.erro);
      toast.error(resultado.erro);
      return;
    }
    setNota("");
    setErroNota("");
    toast.success("Nota interna registrada — visível somente à equipe");
  }

  function salvarTarefa() {
    if (!alvoAtual) return;
    const resultado = criarAtividade({
      tipo: "tarefa",
      titulo: tarefaTitulo,
      entidade: alvoAtual.tipo,
      entidadeId: alvoAtual.id,
      vencimento: somarHoras(agora, tarefaHoras),
    });
    if (!resultado.ok) {
      setErroTarefa(resultado.erro);
      toast.error(resultado.erro);
      return;
    }
    setTarefaTitulo("");
    setErroTarefa("");
    toast.success(`Tarefa criada para daqui a ${tarefaHoras}h`);
  }

  function concluir(id: string) {
    const resultado = concluirAtividade(id);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Atividade concluída");
  }

  function anonimizar(id: string) {
    const resultado = anonimizarPessoa(id);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    setConfirmandoAnonimizacao(false);
    toast.success("Titular anonimizado com comprovante na timeline");
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
        onClick={aoFechar}
        aria-hidden
      />
      <div
        ref={painelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Ficha 360 — ${titulo}`}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[420px] flex-col border-l border-border bg-card text-card-foreground shadow-2xl outline-none"
      >
        <header className="flex items-start gap-2 border-b border-border px-3 py-2.5">
          <EntityAvatar nome={titulo} tamanho="lg" tom="primary" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13.5px] font-semibold leading-tight">{titulo}</p>
              <Badge tom={negocio ? "primary" : "neutral"}>{tipoRotulo}</Badge>
            </div>
            <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
              {subtitulo || "—"}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {pessoa?.papeis.map((papel) => (
                <Badge key={papel} tom="primary">
                  {ROTULO_PAPEL[papel]}
                </Badge>
              ))}
              {negocio ? (
                <Badge
                  tom={
                    negocio.status === "ganho"
                      ? "success"
                      : negocio.status === "perdido"
                        ? "danger"
                        : negocio.status === "pausado"
                          ? "warning"
                          : "neutral"
                  }
                >
                  {negocio.status}
                </Badge>
              ) : null}
              {empresa?.matrizId ? <Badge tom="warning">Filial</Badge> : null}
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar ficha"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
          {!encontrado ? (
            <p className="rounded border border-dashed border-border bg-background/40 px-3 py-6 text-center text-[12.5px] text-muted-foreground">
              Este registro não está mais disponível. Feche a ficha e atualize a lista.
            </p>
          ) : (
            <>
              {/* ---------------------------------------------------------- Dados */}
              <section className="space-y-1">
                <SectionTitle
                  acao={
                    pessoa && podeEditar && !editando ? (
                      <button
                        type="button"
                        onClick={iniciarEdicao}
                        className="rounded border border-border px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        Editar contato
                      </button>
                    ) : null
                  }
                >
                  {pessoa ? "Contato" : empresa ? "Empresa" : "Negócio"}
                </SectionTitle>
                <div>
                  {pessoa ? (
                    editando ? (
                      <div className="space-y-1.5 py-1">
                        <Field rotulo="E-mail" erro={erroEmailEdicao}>
                          <input
                            value={formEdicao.email}
                            onChange={(evento) =>
                              setFormEdicao((atual) => ({ ...atual, email: evento.target.value }))
                            }
                            className={inputClasse}
                            autoComplete="off"
                            inputMode="email"
                          />
                        </Field>
                        <Field rotulo="Telefone" dica="DDD + número" erro={erroTelefoneEdicao}>
                          <input
                            value={formEdicao.telefone}
                            onChange={(evento) =>
                              setFormEdicao((atual) => ({
                                ...atual,
                                telefone: evento.target.value,
                              }))
                            }
                            className={cn(inputClasse, "num")}
                            autoComplete="off"
                            inputMode="tel"
                          />
                        </Field>
                        <Field rotulo="Cargo">
                          <input
                            value={formEdicao.cargo}
                            onChange={(evento) =>
                              setFormEdicao((atual) => ({ ...atual, cargo: evento.target.value }))
                            }
                            className={inputClasse}
                            autoComplete="off"
                          />
                        </Field>
                        {erroEdicao ? (
                          <p className="text-[11px] text-danger">{erroEdicao}</p>
                        ) : null}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={salvarEdicao}
                            className="rounded bg-primary px-2 py-1 text-[11.5px] font-semibold text-primary-foreground hover:opacity-90"
                          >
                            Salvar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditando(false);
                              setErroEdicao("");
                            }}
                            className="rounded border border-border px-2 py-1 text-[11.5px] text-muted-foreground hover:bg-accent"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <LinhaDado rotulo="E-mail">{pessoa.email ?? "—"}</LinhaDado>
                        <LinhaDado rotulo="Telefone">
                          {pessoa.telefone ? formatarTelefone(pessoa.telefone) : "—"}
                        </LinhaDado>
                        <LinhaDado rotulo="Cargo">{pessoa.cargo ?? "—"}</LinhaDado>
                        <LinhaDado rotulo="Empresa">
                          {empresaDaPessoa ? (
                            <Vinculo
                              aoClicar={() => navegar({ tipo: "empresa", id: empresaDaPessoa.id })}
                            >
                              {empresaDaPessoa.nome}
                            </Vinculo>
                          ) : (
                            "Sem empresa"
                          )}
                        </LinhaDado>
                        <LinhaDado rotulo="Criado em">{dataHora(pessoa.criadoEm)}</LinhaDado>
                        <LinhaDado rotulo="Atualizado">
                          {relativo(pessoa.atualizadoEm, agora)}
                        </LinhaDado>
                      </>
                    )
                  ) : null}

                  {empresa ? (
                    <>
                      <LinhaDado rotulo="CNPJ">
                        {empresa.cnpj ? formatarCnpj(empresa.cnpj) : "—"}
                      </LinhaDado>
                      <LinhaDado rotulo="Setor">{empresa.setor ?? "—"}</LinhaDado>
                      <LinhaDado rotulo="Porte">{empresa.porte ?? "—"}</LinhaDado>
                      <LinhaDado rotulo="Cidade/UF">
                        {[empresa.cidade, empresa.uf].filter(Boolean).join("/") || "—"}
                      </LinhaDado>
                      <LinhaDado rotulo="Domínio">{empresa.dominio ?? "—"}</LinhaDado>
                      <LinhaDado rotulo="Matriz">
                        {matriz ? (
                          <Vinculo aoClicar={() => navegar({ tipo: "empresa", id: matriz.id })}>
                            {matriz.nome}
                          </Vinculo>
                        ) : (
                          "Matriz própria"
                        )}
                      </LinhaDado>
                      <LinhaDado rotulo="Criado em">{dataHora(empresa.criadoEm)}</LinhaDado>
                    </>
                  ) : null}

                  {negocio ? (
                    <>
                      <LinhaDado rotulo="Valor">
                        <MoneyText centavos={negocio.valorCentavos} />
                      </LinhaDado>
                      <LinhaDado rotulo="Etapa">
                        {estado.etapas.find((e) => e.id === negocio.etapaId)?.nome ?? "—"}
                      </LinhaDado>
                      <LinhaDado rotulo="Status">{negocio.status}</LinhaDado>
                      <LinhaDado rotulo="Fechamento">
                        {dataLonga(negocio.fechamentoPrevisto)}
                      </LinhaDado>
                      <LinhaDado rotulo="Empurrões">{negocio.empurroes}</LinhaDado>
                      <LinhaDado rotulo="Dias parado">
                        {diasParado(estado, negocio, agora)}
                      </LinhaDado>
                      <LinhaDado rotulo="Origem">{negocio.origem}</LinhaDado>
                      <LinhaDado rotulo="Dono">
                        {estado.usuarios.find((u) => u.id === negocio.donoId)?.nome ?? "—"}
                      </LinhaDado>
                    </>
                  ) : null}
                </div>
              </section>

              {/* --------------------------------------------------------- Comitê */}
              {pessoa ? (
                <section className="space-y-1">
                  <SectionTitle>Comitê de compra</SectionTitle>
                  <div className="flex flex-wrap items-center gap-1">
                    {pessoa.papeis.length === 0 ? (
                      <span className="text-[11.5px] text-muted-foreground">
                        Nenhum papel atribuído — marque quem decide, paga e bloqueia.
                      </span>
                    ) : (
                      pessoa.papeis.map((papel) => (
                        <Badge key={papel} tom="primary">
                          {ROTULO_PAPEL[papel]}
                        </Badge>
                      ))
                    )}
                  </div>
                  {colegas.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <span className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
                        Também na empresa
                      </span>
                      {colegas.slice(0, 4).map((colega) => (
                        <Vinculo
                          key={colega.id}
                          aoClicar={() => navegar({ tipo: "pessoa", id: colega.id })}
                        >
                          {colega.nome}
                        </Vinculo>
                      ))}
                    </div>
                  ) : null}
                </section>
              ) : null}

              {/* -------------------------------------------------- Consentimento */}
              {pessoa ? (
                <section className="space-y-1">
                  <SectionTitle>Consentimento LGPD</SectionTitle>
                  <div>
                    {(["whatsapp", "email", "telefone"] as const).map((canal) => (
                      <LinhaDado key={canal} rotulo={canal}>
                        <Badge tom={pessoa.consentimento[canal] ? "success" : "danger"}>
                          {pessoa.consentimento[canal] ? "ativo" : "revogado"}
                        </Badge>
                      </LinhaDado>
                    ))}
                    <LinhaDado rotulo="Atualizado">
                      {relativo(pessoa.consentimento.atualizadoEm, agora)}
                    </LinhaDado>
                  </div>
                </section>
              ) : null}

              {/* ------------------------------------------------------- Vínculos */}
              <section className="space-y-1">
                <SectionTitle>Vínculos</SectionTitle>
                <div className="flex flex-wrap items-center gap-1">
                  {pessoa && empresaDaPessoa ? (
                    <Vinculo aoClicar={() => navegar({ tipo: "empresa", id: empresaDaPessoa.id })}>
                      <Building2 className="size-3" aria-hidden /> {empresaDaPessoa.nome}
                    </Vinculo>
                  ) : null}

                  {empresa && matriz ? (
                    <Vinculo aoClicar={() => navegar({ tipo: "empresa", id: matriz.id })}>
                      <Building2 className="size-3" aria-hidden /> Matriz: {matriz.nome}
                    </Vinculo>
                  ) : null}
                  {empresa
                    ? filiais.map((filial) => (
                        <Vinculo
                          key={filial.id}
                          aoClicar={() => navegar({ tipo: "empresa", id: filial.id })}
                        >
                          <Building2 className="size-3" aria-hidden /> Filial: {filial.nome}
                        </Vinculo>
                      ))
                    : null}
                  {empresa
                    ? pessoasDaEmpresa.slice(0, 5).map((contato) => (
                        <Vinculo
                          key={contato.id}
                          aoClicar={() => navegar({ tipo: "pessoa", id: contato.id })}
                        >
                          <UserRound className="size-3" aria-hidden /> {contato.nome}
                        </Vinculo>
                      ))
                    : null}

                  {negocio && empresaDoNegocio ? (
                    <Vinculo aoClicar={() => navegar({ tipo: "empresa", id: empresaDoNegocio.id })}>
                      <Building2 className="size-3" aria-hidden /> {empresaDoNegocio.nome}
                    </Vinculo>
                  ) : null}
                  {negocio && pessoaDoNegocio ? (
                    <Vinculo aoClicar={() => navegar({ tipo: "pessoa", id: pessoaDoNegocio.id })}>
                      <UserRound className="size-3" aria-hidden /> {pessoaDoNegocio.nome}
                    </Vinculo>
                  ) : null}
                  {pessoa
                    ? negociosDaPessoa.slice(0, 5).map((negocioDaPessoa) => (
                        <Vinculo
                          key={negocioDaPessoa.id}
                          aoClicar={() => navegar({ tipo: "negocio", id: negocioDaPessoa.id })}
                        >
                          <FileText className="size-3" aria-hidden /> {negocioDaPessoa.titulo}
                        </Vinculo>
                      ))
                    : null}
                  {empresa
                    ? negociosDaEmpresa.slice(0, 5).map((negocioDaEmpresa) => (
                        <Vinculo
                          key={negocioDaEmpresa.id}
                          aoClicar={() => navegar({ tipo: "negocio", id: negocioDaEmpresa.id })}
                        >
                          <FileText className="size-3" aria-hidden /> {negocioDaEmpresa.titulo}
                        </Vinculo>
                      ))
                    : null}
                  {!empresaDaPessoa &&
                  !matriz &&
                  filiais.length === 0 &&
                  pessoasDaEmpresa.length === 0 &&
                  negociosDaPessoa.length === 0 &&
                  negociosDaEmpresa.length === 0 &&
                  !empresaDoNegocio &&
                  !pessoaDoNegocio ? (
                    <span className="text-[11.5px] text-muted-foreground">
                      Nenhum vínculo registrado ainda.
                    </span>
                  ) : null}
                </div>
              </section>

              {/* ---------------------------------------------------------- Saúde */}
              <section className="space-y-1.5">
                <SectionTitle>Saúde</SectionTitle>
                {negocio && saudePrincipal ? (
                  <>
                    <HealthMeter valor={saudePrincipal.valor} />
                    <ul className="space-y-0.5">
                      {saudePrincipal.parcelas.map((parcela, indice) => (
                        <li
                          key={`${parcela.rotulo}-${indice}`}
                          className="flex items-center justify-between gap-2 text-[11.5px]"
                        >
                          <span className="truncate text-muted-foreground">{parcela.rotulo}</span>
                          <span
                            className={cn(
                              "num shrink-0 font-medium",
                              parcela.delta > 0
                                ? "text-success"
                                : parcela.delta < 0
                                  ? "text-danger"
                                  : "text-muted-foreground",
                            )}
                          >
                            {parcela.delta > 0 ? `+${parcela.delta}` : parcela.delta}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : saudeAgregada !== null ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Média de {saudes.length} negócio{saudes.length === 1 ? "" : "s"} aberto
                        {saudes.length === 1 ? "" : "s"}
                      </span>
                      <span className="num text-[11px] text-muted-foreground">{saudeAgregada}</span>
                    </div>
                    <HealthMeter valor={saudeAgregada} compacto />
                    <ul className="space-y-1">
                      {saudes.slice(0, 4).map((saude) => (
                        <li key={saude.negocio.id} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navegar({ tipo: "negocio", id: saude.negocio.id })}
                            className="min-w-0 flex-1 truncate text-left text-[11.5px] text-primary hover:underline"
                          >
                            {saude.negocio.titulo}
                          </button>
                          <MoneyText
                            centavos={saude.negocio.valorCentavos}
                            compacto
                            className="shrink-0 text-[11px] text-muted-foreground"
                          />
                          <div className="w-14 shrink-0">
                            <HealthMeter valor={saude.valor} compacto />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="rounded border border-dashed border-border bg-background/40 px-2.5 py-2 text-[11.5px] text-muted-foreground">
                    Sem negócios abertos. Abra uma oportunidade para a saúde começar a ser
                    calculada.
                  </p>
                )}
              </section>

              {/* ------------------------------------------------------ Atividades */}
              <section className="space-y-1.5">
                <SectionTitle
                  acao={
                    <span className="num text-[10.5px] text-muted-foreground">
                      {atividadesAbertas.length}
                    </span>
                  }
                >
                  Próximas atividades
                </SectionTitle>
                {atividadesAbertas.length === 0 ? (
                  <p className="rounded border border-dashed border-border bg-background/40 px-2.5 py-2 text-[11.5px] text-muted-foreground">
                    Nada agendado. Crie uma tarefa abaixo para não deixar o registro esfriar.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {atividadesAbertas.map((atividade) => (
                      <li
                        key={atividade.id}
                        className="flex items-center gap-2 rounded border border-border/70 bg-background/40 px-2 py-1"
                      >
                        <CalendarClock
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px]">{atividade.titulo}</p>
                          <p className="num text-[10.5px] text-muted-foreground">
                            {ROTULO_ATIVIDADE[atividade.tipo]} · {dataHora(atividade.vencimento)}
                          </p>
                        </div>
                        {podeEditar ? (
                          <button
                            type="button"
                            onClick={() => concluir(atividade.id)}
                            aria-label={`Concluir atividade ${atividade.titulo}`}
                            className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10.5px] text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Check className="size-3" /> Concluir
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* --------------------------------------------------------- Ações */}
              <section className="space-y-2">
                <SectionTitle>Ações rápidas</SectionTitle>

                <div className="space-y-1 rounded border border-border bg-background/40 p-2">
                  <div className="flex items-center gap-1.5">
                    <Plus className="size-3.5 text-muted-foreground" aria-hidden />
                    <span className="text-[11.5px] font-medium">Tarefa rápida</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      value={tarefaTitulo}
                      onChange={(evento) => {
                        setTarefaTitulo(evento.target.value);
                        setErroTarefa("");
                      }}
                      placeholder="Ex.: ligar para confirmar proposta"
                      className={inputClasse}
                      aria-label="Título da tarefa rápida"
                    />
                    <select
                      value={tarefaHoras}
                      onChange={(evento) => setTarefaHoras(Number(evento.target.value))}
                      aria-label="Vencimento da tarefa em horas"
                      className={cn(inputClasse, "num w-24 shrink-0")}
                    >
                      {HORAS_TAREFA.map((horas) => (
                        <option key={horas} value={horas}>
                          +{horas}h
                        </option>
                      ))}
                    </select>
                  </div>
                  {erroTarefa ? <p className="text-[11px] text-danger">{erroTarefa}</p> : null}
                  <button
                    type="button"
                    onClick={salvarTarefa}
                    disabled={!podeEditar}
                    className="inline-flex items-center gap-1 rounded bg-primary px-2 py-1 text-[11.5px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    <Plus className="size-3" /> Criar tarefa
                  </button>
                </div>

                <div className="space-y-1 rounded border border-internal/40 bg-internal/15 p-2">
                  <div className="flex items-center gap-1.5">
                    <StickyNote className="size-3.5 text-internal-foreground" aria-hidden />
                    <span className="text-[11.5px] font-medium text-internal-foreground">
                      Nota interna
                    </span>
                    <span className="ml-auto text-[10px] uppercase tracking-wide text-internal-foreground/80">
                      só a equipe vê
                    </span>
                  </div>
                  <textarea
                    value={nota}
                    onChange={(evento) => {
                      setNota(evento.target.value);
                      setErroNota("");
                    }}
                    rows={3}
                    placeholder="Contexto da negociação… use @ para mencionar alguém"
                    aria-label="Nota interna"
                    className={cn(inputClasse, "resize-none bg-background/70")}
                  />
                  {erroNota ? <p className="text-[11px] text-danger">{erroNota}</p> : null}
                  <button
                    type="button"
                    onClick={salvarNota}
                    disabled={!podeEditar}
                    className="inline-flex items-center gap-1 rounded bg-internal px-2 py-1 text-[11.5px] font-semibold text-internal-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    <StickyNote className="size-3" /> Salvar nota
                  </button>
                </div>

                {pessoa && podeLgpd ? (
                  <div className="space-y-1 rounded border border-border bg-background/40 p-2">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5 text-muted-foreground" aria-hidden />
                      <span className="text-[11.5px] font-medium">LGPD</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Anonimiza nome, e-mail, telefone e transcrições; a timeline permanece com o
                      comprovante.
                    </p>
                    {confirmandoAnonimizacao ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => anonimizar(pessoa.id)}
                          className="rounded bg-danger px-2 py-1 text-[11.5px] font-semibold text-danger-foreground hover:opacity-90"
                        >
                          Confirmar anonimização
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmandoAnonimizacao(false)}
                          className="rounded border border-border px-2 py-1 text-[11.5px] text-muted-foreground hover:bg-accent"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmandoAnonimizacao(true)}
                        className="rounded border border-border px-2 py-1 text-[11.5px] text-muted-foreground hover:bg-accent"
                      >
                        Anonimizar titular
                      </button>
                    )}
                  </div>
                ) : null}
              </section>

              {/* ------------------------------------------------------- Timeline */}
              <section className="space-y-1.5">
                <SectionTitle
                  acao={
                    <span className="num text-[10.5px] text-muted-foreground">
                      {itensTimeline.length}
                    </span>
                  }
                >
                  Linha do tempo
                </SectionTitle>

                <div
                  className="flex flex-wrap gap-1"
                  role="tablist"
                  aria-label="Filtros da timeline"
                >
                  {FILTROS_TIMELINE.map((opcao) => (
                    <button
                      key={opcao.id}
                      type="button"
                      role="tab"
                      aria-selected={filtro === opcao.id}
                      onClick={() => setFiltro(opcao.id)}
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                        filtro === opcao.id
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border text-muted-foreground hover:bg-accent",
                      )}
                    >
                      {opcao.rotulo}
                    </button>
                  ))}
                </div>

                {fixadosItens.length > 0 ? (
                  <div className="space-y-1">
                    <p className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      <Pin className="size-3" aria-hidden /> Fixados
                    </p>
                    {fixadosItens.map((item) => (
                      <LinhaTimeline
                        key={`fixo-${item.id}`}
                        item={item}
                        fixado
                        aoFixar={() => alternarFixo(item.id)}
                      />
                    ))}
                  </div>
                ) : null}

                {grupos.length === 0 && fixadosItens.length === 0 ? (
                  <p className="rounded border border-dashed border-border bg-background/40 px-2.5 py-2 text-[11.5px] text-muted-foreground">
                    Nenhum item neste filtro. Troque o filtro ou registre uma nota para começar o
                    histórico.
                  </p>
                ) : null}

                {grupos.map(([chave, itens]) => (
                  <div key={chave} className="space-y-1">
                    <p className="sticky top-0 z-10 bg-card/95 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {dataLonga(itens[0]!.em)}
                    </p>
                    {itens.map((item) => (
                      <LinhaTimeline
                        key={item.id}
                        item={item}
                        fixado={fixados.includes(item.id)}
                        aoFixar={() => alternarFixo(item.id)}
                      />
                    ))}
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
