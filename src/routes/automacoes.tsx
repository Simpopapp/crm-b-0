// Automações — fluxo visual com prévia, anti-loop e dead-letter (Etapa 2 — F14).
// Camada 3 da pilha de precedência: só roda sobre registro já validado pelo kernel.
import { useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CircleDot,
  GitBranch,
  Play,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  EmptyState,
  Field,
  PageHeader,
  SectionTitle,
  StatCard,
  inputClasse,
} from "@/components/crm/ui-bits";
import {
  MAX_PROFUNDIDADE,
  ROTULO_ACAO,
  ROTULO_CAMPO,
  ROTULO_GATILHO,
  previaAutomacao,
} from "@/lib/crm/automacoes";
import { dataHora, moeda } from "@/lib/crm/format";
import {
  alternarAutomacao,
  criarAutomacao,
  executarAutomacao,
  limparExecucoes,
  useCrm,
} from "@/lib/crm/store";
import type {
  AcaoAutomacao,
  Automacao,
  CampoCondicao,
  GatilhoAutomacao,
  TipoAcaoAutomacao,
} from "@/lib/crm/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/automacoes")({
  head: () => ({
    meta: [
      { title: "Automações visuais · gatilho, condições e ações | Receita CRM" },
      {
        name: "description",
        content:
          "Construa fluxos quando X, faça Y com prévia de impacto, proteção anti-loop e dead-letter de execuções que falharam no gate.",
      },
      { property: "og:title", content: "Automações visuais do funil" },
      {
        property: "og:description",
        content:
          "Prévia antes de ligar, anti-loop de 3 encadeamentos e dead-letter para o que falhou.",
      },
    ],
  }),
  component: Automacoes,
});

const GATILHOS = Object.keys(ROTULO_GATILHO) as GatilhoAutomacao[];
const CAMPOS = Object.keys(ROTULO_CAMPO) as CampoCondicao[];
const ACOES = Object.keys(ROTULO_ACAO) as TipoAcaoAutomacao[];

function NoFluxo({
  children,
  tom = "neutral",
  titulo,
}: {
  children: ReactNode;
  tom?: "neutral" | "primary" | "warning";
  titulo: string;
}) {
  const tons = {
    neutral: "border-border bg-secondary/50 text-secondary-foreground",
    primary: "border-primary/40 bg-primary/10 text-primary",
    warning: "border-warning/40 bg-warning/10 text-warning",
  } as const;
  return (
    <div className={cn("min-w-0 rounded-md border px-2 py-1", tons[tom])}>
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] opacity-70">{titulo}</p>
      <p className="truncate text-[11.5px] font-medium">{children}</p>
    </div>
  );
}

function FluxoAutomacao({ automacao, agora }: { automacao: Automacao; agora: string }) {
  const estado = useCrm();
  const [previaAberta, setPreviaAberta] = useState(false);
  const previa = previaAutomacao(estado, automacao, agora);

  function alternar() {
    const resultado = alternarAutomacao(automacao.id);
    if (!resultado.ok) toast.error(resultado.erro);
    else toast.info(automacao.ativa ? "Fluxo pausado" : "Fluxo ativado");
  }

  function executar() {
    const resultado = executarAutomacao(automacao.id);
    if (!resultado.ok) {
      toast.error(resultado.erro ?? "Não foi possível executar");
      return;
    }
    toast.success(
      `${resultado.aplicadas ?? 0} aplicada(s) · ${resultado.falhas ?? 0} na dead-letter`,
    );
  }

  return (
    <article className="rounded-lg border border-border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold">{automacao.nome}</p>
            <Badge tom={automacao.ativa ? "success" : "neutral"}>
              {automacao.ativa ? "Ativo" : "Pausado"}
            </Badge>
          </div>
          <p className="mt-0.5 max-w-2xl text-[11.5px] leading-relaxed text-muted-foreground">
            {automacao.descricao}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPreviaAberta((v) => !v)}
            className="rounded-md border border-border px-2 py-1 text-[11.5px] font-medium hover:bg-accent"
          >
            {previaAberta ? "Ocultar prévia" : `Prévia (${previa.total})`}
          </button>
          <button
            type="button"
            onClick={executar}
            disabled={!automacao.ativa}
            className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11.5px] font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40"
          >
            <Play className="size-3" /> Executar
          </button>
          <button
            type="button"
            onClick={alternar}
            className="rounded-md border border-border px-2 py-1 text-[11.5px] font-medium hover:bg-accent"
          >
            {automacao.ativa ? "Pausar" : "Ativar"}
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-stretch gap-1.5">
        <NoFluxo titulo="Gatilho" tom="primary">
          {ROTULO_GATILHO[automacao.gatilho]}
        </NoFluxo>
        {automacao.condicoes.map((condicao, indice) => (
          <div key={`${condicao.campo}-${indice}`} className="flex items-stretch gap-1.5">
            <ArrowRight className="mt-2 size-3 shrink-0 text-muted-foreground" />
            <NoFluxo titulo="Condição">
              {ROTULO_CAMPO[condicao.campo]} = {condicao.valor}
            </NoFluxo>
          </div>
        ))}
        {automacao.acoes.map((acao, indice) => (
          <div key={`${acao.tipo}-${indice}`} className="flex items-stretch gap-1.5">
            <ArrowRight className="mt-2 size-3 shrink-0 text-muted-foreground" />
            <NoFluxo titulo="Ação" tom="warning">
              {ROTULO_ACAO[acao.tipo]}
              {acao.alvo ? ` · ${acao.alvo}` : ""}
              {acao.horas ? ` · ${acao.horas}h` : ""}
            </NoFluxo>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10.5px] text-muted-foreground">
        <span className="num">{automacao.execucoes} execuções</span>
        <span className="num">{automacao.falhas} na dead-letter</span>
        {automacao.ultimaExecucaoEm && (
          <span className="num">última {dataHora(automacao.ultimaExecucaoEm)}</span>
        )}
      </div>

      {previaAberta && (
        <div className="mt-2 space-y-1.5 rounded-md border border-border bg-background/60 p-2">
          <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
            <span className="font-medium">
              {previa.total} negócio{previa.total === 1 ? "" : "s"} atendem hoje
            </span>
            <span className="num text-muted-foreground">{moeda(previa.valorCentavos)} em jogo</span>
          </div>
          {previa.avisos.map((aviso) => (
            <p key={aviso} className="flex items-start gap-1.5 text-[11px] text-warning">
              <AlertTriangle className="mt-0.5 size-3 shrink-0" /> {aviso}
            </p>
          ))}
          {previa.bloqueados.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Vão para a dead-letter
              </p>
              {previa.bloqueados.slice(0, 4).map((bloqueado) => {
                const negocio = estado.negocios.find((n) => n.id === bloqueado.negocioId);
                return (
                  <p key={bloqueado.negocioId} className="text-[11px] text-danger">
                    {negocio?.titulo ?? bloqueado.negocioId} · {bloqueado.motivo}
                  </p>
                );
              })}
              {previa.bloqueados.length > 4 && (
                <p className="text-[10.5px] text-muted-foreground">
                  +{previa.bloqueados.length - 4} outros registros bloqueados
                </p>
              )}
            </div>
          )}
          {previa.total === 0 && (
            <p className="text-[11px] text-muted-foreground">
              Nenhum negócio atende às condições agora. A prévia reage ao estado do funil.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

function Automacoes() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const [composerAberto, setComposerAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [gatilho, setGatilho] = useState<GatilhoAutomacao>("negocio_criado");
  const [campo, setCampo] = useState<CampoCondicao | "nenhuma">("nenhuma");
  const [valor, setValor] = useState("");
  const [acao, setAcao] = useState<TipoAcaoAutomacao>("criar_atividade");
  const [alvo, setAlvo] = useState("");
  const [horas, setHoras] = useState("24");

  const deadLetter = estado.execucoes.filter((e) => e.status === "falha");
  const aplicadas = estado.execucoes.filter((e) => e.status === "aplicada").length;

  function montarAcao(): AcaoAutomacao {
    if (acao === "mover_etapa") {
      return { tipo: acao, alvo: alvo || (estado.etapas[0]?.id ?? "et-novo") };
    }
    if (acao === "definir_prioridade") return { tipo: acao, alvo: alvo || "media" };
    if (acao === "criar_atividade") return { tipo: acao, horas: Number(horas) || 24 };
    return { tipo: acao };
  }

  function criar() {
    const resultado = criarAutomacao({
      nome,
      descricao: `Fluxo criado no construtor: ${ROTULO_GATILHO[gatilho]}.`,
      gatilho,
      condicoes: campo === "nenhuma" ? [] : [{ campo, valor }],
      acoes: [montarAcao()],
    });
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Fluxo criado pausado — revise a prévia e ative");
    setNome("");
    setValor("");
    setAlvo("");
    setComposerAberto(false);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Automações"
        contador={estado.automacoes.length}
        descricao={`Gatilho → condições → ações. Toda execução passa pelo gate da etapa, e nenhum encadeamento passa de ${MAX_PROFUNDIDADE} saltos.`}
        acoes={
          <button
            type="button"
            onClick={() => setComposerAberto((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="size-3.5" /> Novo fluxo
          </button>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          rotulo="Fluxos ativos"
          valor={estado.automacoes.filter((a) => a.ativa).length}
          detalhe={`${estado.automacoes.length} no total`}
        />
        <StatCard rotulo="Execuções aplicadas" valor={aplicadas} detalhe="Últimas no log abaixo" />
        <StatCard
          rotulo="Dead-letter"
          valor={deadLetter.length}
          detalhe="Falhas que precisam de olho"
          destaque={deadLetter.length > 0}
        />
        <StatCard
          rotulo="Anti-loop"
          valor={`${MAX_PROFUNDIDADE} saltos`}
          detalhe="Limite por encadeamento"
        />
      </div>

      {composerAberto && (
        <div className="rounded-lg border border-border bg-card p-3">
          <SectionTitle>Novo fluxo</SectionTitle>
          <div className="mt-2 grid gap-2 md:grid-cols-3">
            <Field rotulo="Nome do fluxo">
              <input
                className={inputClasse}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Lead do webchat pede retorno em 2h"
              />
            </Field>
            <Field rotulo="Gatilho">
              <select
                className={inputClasse}
                value={gatilho}
                onChange={(e) => setGatilho(e.target.value as GatilhoAutomacao)}
              >
                {GATILHOS.map((g) => (
                  <option key={g} value={g}>
                    {ROTULO_GATILHO[g]}
                  </option>
                ))}
              </select>
            </Field>
            <Field rotulo="Condição" dica="opcional">
              <select
                className={inputClasse}
                value={campo}
                onChange={(e) => setCampo(e.target.value as CampoCondicao | "nenhuma")}
              >
                <option value="nenhuma">Sem condição (todos)</option>
                {CAMPOS.map((c) => (
                  <option key={c} value={c}>
                    {ROTULO_CAMPO[c]}
                  </option>
                ))}
              </select>
            </Field>
            {campo !== "nenhuma" && (
              <Field rotulo="Valor da condição" dica="texto, número ou id da etapa">
                <input
                  className={inputClasse}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                />
              </Field>
            )}
            <Field rotulo="Ação">
              <select
                className={inputClasse}
                value={acao}
                onChange={(e) => setAcao(e.target.value as TipoAcaoAutomacao)}
              >
                {ACOES.map((a) => (
                  <option key={a} value={a}>
                    {ROTULO_ACAO[a]}
                  </option>
                ))}
              </select>
            </Field>
            {acao === "mover_etapa" && (
              <Field rotulo="Etapa de destino">
                <select
                  className={inputClasse}
                  value={alvo}
                  onChange={(e) => setAlvo(e.target.value)}
                >
                  <option value="">Selecione…</option>
                  {estado.etapas.map((etapa) => (
                    <option key={etapa.id} value={etapa.id}>
                      {estado.funis.find((f) => f.id === etapa.funilId)?.nome} · {etapa.nome}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            {acao === "definir_prioridade" && (
              <Field rotulo="Prioridade">
                <select
                  className={inputClasse}
                  value={alvo}
                  onChange={(e) => setAlvo(e.target.value)}
                >
                  <option value="alta">Alta</option>
                  <option value="media">Média</option>
                  <option value="baixa">Baixa</option>
                </select>
              </Field>
            )}
            {acao === "criar_atividade" && (
              <Field rotulo="Prazo da atividade" dica="em horas">
                <input
                  className={inputClasse}
                  value={horas}
                  onChange={(e) => setHoras(e.target.value)}
                  inputMode="numeric"
                />
              </Field>
            )}
          </div>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={criar}
              className="rounded-md bg-primary px-2.5 py-1 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
            >
              Criar fluxo
            </button>
          </div>
        </div>
      )}

      <section className="space-y-2">
        <SectionTitle>Fluxos</SectionTitle>
        {estado.automacoes.length === 0 ? (
          <EmptyState
            titulo="Nenhum fluxo criado"
            descricao="Comece com um gatilho simples — quando o negócio é criado — e uma ação de criar atividade. A prévia mostra quantos registros serão tocados."
            icone={<Zap className="size-5" />}
          />
        ) : (
          <div className="space-y-2">
            {estado.automacoes.map((automacao) => (
              <FluxoAutomacao key={automacao.id} automacao={automacao} agora={agora} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <SectionTitle
          acao={
            deadLetter.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  limparExecucoes();
                  toast.info("Dead-letter limpa: as execuções aplicadas continuam no log");
                }}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-[11px] font-medium hover:bg-accent"
              >
                <Trash2 className="size-3" /> Limpar dead-letter
              </button>
            ) : undefined
          }
        >
          Dead-letter
        </SectionTitle>
        {deadLetter.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-card/40 px-3 py-3 text-[12px] text-muted-foreground">
            Nenhuma falha registrada: todo fluxo executado passou pelo gate da etapa.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-[11.5px]">
              <thead className="bg-secondary/60 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-2.5 py-1.5 text-left font-medium">Fluxo</th>
                  <th className="px-2.5 py-1.5 text-left font-medium">Registro</th>
                  <th className="px-2.5 py-1.5 text-left font-medium">Motivo</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Salto</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Quando</th>
                </tr>
              </thead>
              <tbody>
                {deadLetter
                  .slice()
                  .reverse()
                  .map((execucao) => (
                    <tr key={execucao.id} className="border-t border-border">
                      <td className="px-2.5 py-1.5 font-medium">{execucao.automacaoNome}</td>
                      <td className="px-2.5 py-1.5 text-muted-foreground">{execucao.rotulo}</td>
                      <td className="px-2.5 py-1.5 text-danger">{execucao.detalhe}</td>
                      <td className="num px-2.5 py-1.5 text-right tabular-nums">
                        {execucao.profundidade}
                      </td>
                      <td className="num px-2.5 py-1.5 text-right tabular-nums text-muted-foreground">
                        {dataHora(execucao.em)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <SectionTitle>Log de execuções</SectionTitle>
        {estado.execucoes.length === 0 ? (
          <p className="text-[12px] text-muted-foreground">
            Nenhuma execução ainda. Use “Executar” em um fluxo ativo para ver o log aqui.
          </p>
        ) : (
          <ul className="space-y-1">
            {estado.execucoes
              .slice()
              .reverse()
              .slice(0, 8)
              .map((execucao) => (
                <li
                  key={execucao.id}
                  className="flex items-start gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-[11.5px]"
                >
                  {execucao.status === "aplicada" ? (
                    <CircleDot className="mt-0.5 size-3 shrink-0 text-success" />
                  ) : (
                    <AlertTriangle className="mt-0.5 size-3 shrink-0 text-danger" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {execucao.automacaoNome} · {execucao.rotulo}
                    </p>
                    <p className="truncate text-muted-foreground">{execucao.detalhe}</p>
                  </div>
                  <span className="num shrink-0 text-[10.5px] text-muted-foreground">
                    {dataHora(execucao.em)}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <GitBranch className="size-3.5" />
        Automação é a camada 3 da pilha: validação → estado → automação → agentes.
      </p>
    </div>
  );
}
