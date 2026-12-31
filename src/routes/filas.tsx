import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, ListFilter, Play, Power, Workflow } from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  EmptyState,
  EntityAvatar,
  MoneyText,
  PageHeader,
  SectionTitle,
} from "@/components/crm/ui-bits";
import { relativo } from "@/lib/crm/format";
import { conversasDaFila, negocioPorId, pessoaPorId } from "@/lib/crm/selectors";
import {
  adiarConversa,
  alternarRegra,
  executarRegra,
  resolverConversa,
  useCrm,
} from "@/lib/crm/store";

export const Route = createFileRoute("/filas")({
  head: () => ({
    meta: [
      { title: "Filas inteligentes · Receita CRM" },
      {
        name: "description",
        content:
          "Filas dinâmicas por critério (janela grátis, sem resposta, esfriando) e regras simples quando X, faça Y.",
      },
      { property: "og:title", content: "Filas inteligentes · Receita CRM" },
      {
        property: "og:description",
        content: "Listas que se atualizam sozinhas e regras determinísticas de operação.",
      },
    ],
  }),
  component: Filas,
});

const DESCRICAO_CRITERIO: Record<string, string> = {
  janela_ctwa: "Conversas vindas de anúncio com janela gratuita perto de fechar.",
  sem_resposta_2h: "Cliente esperando resposta há 2 horas ou mais.",
  esfriando: "Conversas ligadas a negócios parados há 7 dias ou mais.",
  sem_proxima_atividade: "Negócios sem próximo passo agendado.",
  aguardando_cliente: "Aguardando retorno do cliente.",
};

const ROTULO_GATILHO: Record<string, string> = {
  negocio_criado: "Quando um negócio é criado",
  conversa_sem_resposta: "Quando uma conversa fica sem resposta",
  atividade_vencida: "Quando uma atividade vence",
};

const ROTULO_ACAO: Record<string, string> = {
  criar_tarefa: "criar tarefa de follow-up",
  marcar_aguardando: "marcar a conversa como aguardando",
  notificar: "notificar o responsável",
};

function Filas() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const [filaAtiva, setFilaAtiva] = useState(estado.filas[0]?.id ?? "");

  const fila = estado.filas.find((f) => f.id === filaAtiva) ?? estado.filas[0];
  const conversas = fila ? conversasDaFila(estado, fila, agora) : [];

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Filas inteligentes"
        descricao="Listas dinâmicas que se atualizam sozinhas: ao concluir a ação, o registro sai da fila. As regras simples executam uma ação determinística a partir de um gatilho."
        contador={estado.filas.length}
        acoes={
          <Link
            to="/conversas"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[12.5px] font-medium text-muted-foreground hover:bg-accent"
          >
            Abrir inbox <ArrowRight className="size-3.5" />
          </Link>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[260px_1fr]">
        <div className="space-y-2">
          <SectionTitle>Filas</SectionTitle>
          {estado.filas.map((item) => {
            const total = conversasDaFila(estado, item, agora).length;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilaAtiva(item.id)}
                className={`w-full rounded-md border px-2.5 py-2 text-left transition-colors ${
                  item.id === fila?.id
                    ? "border-primary/50 bg-primary/10"
                    : "border-border bg-card hover:bg-accent/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
                    <ListFilter className="size-3.5 text-muted-foreground" />
                    {item.nome}
                  </span>
                  <Badge tom={total > 0 ? "warning" : "neutral"}>{total}</Badge>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  {DESCRICAO_CRITERIO[item.criterio] ?? ""}
                </p>
              </button>
            );
          })}
        </div>

        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-warning" />
                <SectionTitle>{fila?.nome ?? "Fila"}</SectionTitle>
              </div>
              <Badge tom="neutral">{conversas.length} registros</Badge>
            </div>

            <div className="divide-y divide-border">
              {conversas.length === 0 && (
                <div className="p-3">
                  <EmptyState
                    titulo="Fila vazia"
                    descricao="Nenhum registro atende a este critério agora — é exatamente o que se espera quando a operação está em dia."
                    acao={
                      <Link
                        to="/pipeline"
                        className="text-[12px] font-medium text-primary hover:underline"
                      >
                        Revisar o funil
                      </Link>
                    }
                  />
                </div>
              )}
              {conversas.map((conversa) => {
                const pessoa = pessoaPorId(estado, conversa.pessoaId);
                const negocio = negocioPorId(estado, conversa.negocioId);
                return (
                  <div key={conversa.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <EntityAvatar nome={pessoa?.nome ?? "Contato"} tamanho="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{pessoa?.nome}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {negocio?.titulo ?? "Sem negócio"} · último contato{" "}
                        {relativo(conversa.ultimaMensagemEm, agora)}
                      </p>
                    </div>
                    {negocio && (
                      <MoneyText
                        centavos={negocio.valorCentavos}
                        compacto
                        className="text-[11.5px] text-muted-foreground"
                      />
                    )}
                    <Link
                      to="/conversas"
                      className="inline-flex h-7 items-center rounded-md bg-primary px-2 text-[11.5px] font-semibold text-primary-foreground"
                    >
                      Responder
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        const resultado = adiarConversa(conversa.id, 4);
                        if (resultado.ok) toast.success("Conversa adiada por 4h");
                        else toast.error(resultado.erro);
                      }}
                      className="inline-flex h-7 items-center rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
                    >
                      Adiar 4h
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const resultado = resolverConversa(conversa.id);
                        if (resultado.ok)
                          toast.success("Conversa resolvida · Ctrl+Z para desfazer");
                        else toast.error(resultado.erro);
                      }}
                      className="inline-flex h-7 items-center rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
                    >
                      Resolver
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Workflow className="size-3.5 text-primary" />
                <SectionTitle>Regras simples · quando X, faça Y</SectionTitle>
              </div>
              <Badge tom="neutral">{estado.regras.filter((r) => r.ativa).length} ativas</Badge>
            </div>
            <div className="divide-y divide-border">
              {estado.regras.map((regra) => (
                <div key={regra.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{regra.nome}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {ROTULO_GATILHO[regra.quando]} → {ROTULO_ACAO[regra.faca]} · {regra.execucoes}{" "}
                      execuções
                    </p>
                  </div>
                  <Badge tom={regra.ativa ? "success" : "neutral"}>
                    {regra.ativa ? "ativa" : "inativa"}
                  </Badge>
                  <button
                    type="button"
                    aria-label={regra.ativa ? "Desativar regra" : "Ativar regra"}
                    onClick={() => {
                      const resultado = alternarRegra(regra.id);
                      if (resultado.ok)
                        toast.success(regra.ativa ? "Regra desativada" : "Regra ativada");
                      else toast.error(resultado.erro);
                    }}
                    className="inline-flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent"
                  >
                    <Power className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const resultado = executarRegra(regra.id);
                      if (resultado.ok) toast.success("Regra executada e registrada no log");
                      else toast.error(resultado.erro);
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
                  >
                    <Play className="size-3" /> Executar
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2">
              <SectionTitle>Log de execuções</SectionTitle>
            </div>
            <ul className="divide-y divide-border">
              {estado.eventos
                .filter((evento) => evento.tipo === "regra_executada")
                .slice(-6)
                .reverse()
                .map((evento) => (
                  <li key={evento.id} className="flex items-center gap-2 px-3 py-1.5">
                    <span className="num w-16 shrink-0 text-[10.5px] text-muted-foreground">
                      {relativo(evento.em, agora)}
                    </span>
                    <span className="truncate text-[11.5px]">{evento.resumo}</span>
                  </li>
                ))}
              {estado.eventos.filter((e) => e.tipo === "regra_executada").length === 0 && (
                <li className="px-3 py-2 text-[11.5px] text-muted-foreground">
                  Nenhuma regra executada ainda.
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
