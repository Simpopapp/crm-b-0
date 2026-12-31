import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CheckCircle2, Mic, Plus } from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  EmptyState,
  Field,
  PageHeader,
  SectionTitle,
  inputClasse,
} from "@/components/crm/ui-bits";
import { chaveDia, gradeDoMes, horaCurta, mesReferencia, somarHoras } from "@/lib/crm/format";
import { negocioPorId, pessoaPorId } from "@/lib/crm/selectors";
import { concluirAtividade, criarAtividade, reabrirAtividade, useCrm } from "@/lib/crm/store";
import type { TipoAtividade } from "@/lib/crm/types";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda e tarefas · Receita CRM" },
      {
        name: "description",
        content:
          "Calendário próprio com reuniões, ligações e tarefas vinculadas a negócios e pessoas, com conclusão em um clique.",
      },
      { property: "og:title", content: "Agenda e tarefas · Receita CRM" },
      {
        property: "og:description",
        content: "Compromissos e próximos passos no mesmo calendário da operação comercial.",
      },
    ],
  }),
  component: Agenda,
});

const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function Agenda() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const [diaSelecionado, setDiaSelecionado] = useState(chaveDia(agora));
  const [tipo, setTipo] = useState<TipoAtividade>("tarefa");
  const [titulo, setTitulo] = useState("");
  const [horas, setHoras] = useState(2);
  const [negocioId, setNegocioId] = useState(estado.negocios[0]?.id ?? "");
  const [erro, setErro] = useState<string | null>(null);

  const grade = gradeDoMes(agora);
  const atividades = estado.atividades.filter((a) => !a.excluidoEm);

  const doDia = atividades
    .filter((a) => chaveDia(a.vencimento) === diaSelecionado)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  function criar() {
    const negocio = negocioPorId(estado, negocioId);
    if (!negocio) {
      setErro("Selecione um negócio para vincular a atividade.");
      return;
    }
    const resultado = criarAtividade({
      tipo,
      titulo,
      entidade: "negocio",
      entidadeId: negocio.id,
      vencimento: somarHoras(agora, horas),
    });
    if (!resultado.ok) {
      setErro(resultado.erro);
      return;
    }
    setErro(null);
    setTitulo("");
    toast.success("Atividade criada · aparece no Meu Dia");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Agenda e tarefas"
        descricao="Reuniões, ligações e tarefas vinculadas ao negócio. Toda atividade criada aqui aparece no Meu Dia e no semáforo do funil."
        contador={atividades.filter((a) => !a.concluidaEm).length}
        acoes={
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[12px] text-muted-foreground">
            <Mic className="size-3.5" /> Ditado pós-visita (demonstração)
          </span>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-primary" />
              <SectionTitle>{mesReferencia(agora)}</SectionTitle>
            </div>
            <Badge tom="neutral">{atividades.filter((a) => !a.concluidaEm).length} abertas</Badge>
          </div>
          <div className="grid grid-cols-7 gap-px bg-border p-px">
            {DIAS.map((dia) => (
              <div
                key={dia}
                className="bg-card px-1 py-1 text-center text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {dia}
              </div>
            ))}
            {grade.map((iso) => {
              const chave = chaveDia(iso);
              const doDiaGrade = atividades.filter((a) => chaveDia(a.vencimento) === chave);
              const abertas = doDiaGrade.filter((a) => !a.concluidaEm).length;
              const selecionado = chave === diaSelecionado;
              const hoje = chave === chaveDia(agora);
              const mesAtual = iso.slice(0, 7) === agora.slice(0, 7);
              return (
                <button
                  key={chave}
                  type="button"
                  onClick={() => setDiaSelecionado(chave)}
                  aria-label={`Selecionar ${chave}`}
                  className={`min-h-[54px] bg-card px-1 py-1 text-left transition-colors hover:bg-accent/50 ${
                    selecionado ? "ring-1 ring-inset ring-primary" : ""
                  } ${mesAtual ? "" : "opacity-45"}`}
                >
                  <span
                    className={`num inline-flex size-5 items-center justify-center rounded text-[11px] ${
                      hoje ? "bg-primary font-bold text-primary-foreground" : "text-foreground"
                    }`}
                  >
                    {Number(chave.slice(-2))}
                  </span>
                  {abertas > 0 && (
                    <span className="mt-0.5 flex flex-wrap gap-0.5">
                      {doDiaGrade.slice(0, 3).map((a) => (
                        <span
                          key={a.id}
                          className={`block h-1 w-3 rounded-full ${
                            a.concluidaEm ? "bg-success" : "bg-warning"
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="border-b border-border px-3 py-2">
              <SectionTitle>Novo próximo passo</SectionTitle>
            </div>
            <div className="space-y-2 p-3">
              <Field rotulo="Tipo">
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoAtividade)}
                  className={inputClasse}
                >
                  <option value="tarefa">Tarefa</option>
                  <option value="ligacao">Ligação</option>
                  <option value="reuniao">Reunião</option>
                  <option value="email">E-mail</option>
                </select>
              </Field>
              <Field rotulo="Título" erro={erro ?? undefined}>
                <input
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: ligar para validar condição de pagamento"
                  className={inputClasse}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field rotulo="Daqui a (horas)">
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={horas}
                    onChange={(e) => setHoras(Number(e.target.value))}
                    className={`${inputClasse} num`}
                  />
                </Field>
                <Field rotulo="Negócio">
                  <select
                    value={negocioId}
                    onChange={(e) => setNegocioId(e.target.value)}
                    className={inputClasse}
                  >
                    {estado.negocios
                      .filter((n) => !n.excluidoEm)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.titulo.slice(0, 28)}
                        </option>
                      ))}
                  </select>
                </Field>
              </div>
              <button
                type="button"
                onClick={criar}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-primary text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
              >
                <Plus className="size-3.5" /> Criar atividade
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <SectionTitle>Dia selecionado</SectionTitle>
              <Badge tom="neutral">{doDia.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {doDia.length === 0 && (
                <div className="p-3">
                  <EmptyState
                    titulo="Nada agendado neste dia"
                    descricao="Use o formulário ao lado para criar o próximo passo de um negócio em aberto."
                  />
                </div>
              )}
              {doDia.map((atividade) => {
                const negocio = negocioPorId(estado, atividade.entidadeId);
                const pessoa = pessoaPorId(estado, negocio?.pessoaId);
                return (
                  <div key={atividade.id} className="flex items-center gap-2 px-3 py-2">
                    <button
                      type="button"
                      aria-label={
                        atividade.concluidaEm ? "Reabrir atividade" : "Concluir atividade"
                      }
                      onClick={() => {
                        const resultado = atividade.concluidaEm
                          ? reabrirAtividade(atividade.id)
                          : concluirAtividade(atividade.id);
                        if (resultado.ok)
                          toast.success(
                            atividade.concluidaEm ? "Atividade reaberta" : "Atividade concluída",
                          );
                        else toast.error(resultado.erro);
                      }}
                      className={
                        atividade.concluidaEm
                          ? "text-success"
                          : "text-muted-foreground hover:text-primary"
                      }
                    >
                      <CheckCircle2 className="size-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[12.5px] font-medium ${
                          atividade.concluidaEm ? "text-muted-foreground line-through" : ""
                        }`}
                      >
                        {atividade.titulo}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {horaCurta(atividade.vencimento)} · {atividade.tipo}
                        {negocio ? ` · ${negocio.titulo}` : ""}
                        {pessoa ? ` · ${pessoa.nome}` : ""}
                      </p>
                    </div>
                    <Badge tom={atividade.concluidaEm ? "success" : "warning"}>
                      {atividade.concluidaEm ? "feita" : "aberta"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
