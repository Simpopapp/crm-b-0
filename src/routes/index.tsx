import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  MessageSquare,
  PhoneCall,
  Target,
  Timer,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  BarraProgresso,
  EmptyState,
  EntityAvatar,
  MoneyText,
  PageHeader,
  SectionTitle,
  SemaphoreDot,
  StatCard,
  inputClasse,
} from "@/components/crm/ui-bits";
import {
  dataLonga,
  diferencaEmHoras,
  diasUteisRestantes,
  ehHoje,
  horaCurta,
  relativo,
} from "@/lib/crm/format";
import {
  contadores,
  diasParado,
  franquia,
  metricas,
  negocioPorId,
  pessoaPorId,
  proximaAtividade,
  semaforoNegocio,
  usuarioAtual,
} from "@/lib/crm/selectors";
import { concluirAtividade, useCrm } from "@/lib/crm/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meu Dia · Receita CRM" },
      {
        name: "description",
        content:
          "Mesa de execução do dia: alertas críticos, conversas aguardando, negócios esfriando e agenda — com ação direta em cada bloco.",
      },
      { property: "og:title", content: "Meu Dia · Receita CRM" },
      {
        property: "og:description",
        content: "Comece o dia pelo que gera receita: alertas, retornos e negócios esfriando.",
      },
    ],
  }),
  component: MeuDia,
});

const META_MES_CENTAVOS = 25_000_000;

function MeuDia() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const usuario = usuarioAtual(estado);
  const m = metricas(estado, agora);
  const c = contadores(estado, agora);
  const f = franquia(estado);

  const conversasAbertas = estado.conversas.filter(
    (conv) => !conv.excluidoEm && conv.status !== "resolvida",
  );

  const criticas = conversasAbertas.filter(
    (conv) =>
      conv.status === "nova" ||
      (conv.janela === "ctwa" && diferencaEmHoras(agora, conv.janelaAte) < 48),
  );

  const aguardando = conversasAbertas
    .filter((conv) => conv.status === "aguardando")
    .sort((a, b) => a.ultimaMensagemEm.localeCompare(b.ultimaMensagemEm));

  const esfriando = estado.negocios
    .filter((neg) => neg.status === "aberto" && !neg.excluidoEm)
    .map((neg) => ({ neg, dias: diasParado(estado, neg, agora) }))
    .filter((item) => item.dias >= 7)
    .sort((a, b) => b.dias - a.dias);

  const atividadesHoje = estado.atividades
    .filter(
      (ativ) =>
        !ativ.excluidoEm &&
        !ativ.concluidaEm &&
        (ehHoje(ativ.vencimento, agora) || ativ.vencimento < agora),
    )
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));

  const proximasAtividades = estado.atividades
    .filter((ativ) => !ativ.excluidoEm && !ativ.concluidaEm && ativ.vencimento > agora)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
    .slice(0, 4);

  const ritmo = {
    comProximoPasso: estado.negocios.filter(
      (neg) => neg.status === "aberto" && !neg.excluidoEm && proximaAtividade(estado, neg.id),
    ).length,
    abertos: estado.negocios.filter((neg) => neg.status === "aberto" && !neg.excluidoEm).length,
  };

  const metaPct = Math.min(100, Math.round((m.ganhosCentavos / META_MES_CENTAVOS) * 100));
  const diasUteis = diasUteisRestantes(agora);

  return (
    <div className="space-y-4">
      <PageHeader
        titulo={`Bom dia, ${usuario.nome.split(" ")[0]}`}
        descricao={`${dataLonga(agora)} · ${diasUteis} ${diasUteis === 1 ? "dia útil restante" : "dias úteis restantes"} no mês. Priorize o que trava receita: janelas fechando, retornos pendentes e negócios sem próximo passo.`}
        contador={
          c.tarefas === 0
            ? "em dia"
            : `${c.tarefas} ${c.tarefas === 1 ? "tarefa vencida" : "tarefas vencidas"}`
        }
        acoes={
          <Link
            to="/conversas"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <MessageSquare className="size-3.5" /> Abrir inbox
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          rotulo="Pipeline aberto"
          valor={<MoneyText centavos={m.pipelineCentavos} compacto />}
          detalhe={`${ritmo.abertos} negócios em aberto`}
        />
        <StatCard
          rotulo="Ganho no mês"
          valor={<MoneyText centavos={m.ganhosCentavos} compacto />}
          detalhe={`${metaPct}% da meta de ${(META_MES_CENTAVOS / 100).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
            maximumFractionDigits: 0,
          })}`}
          destaque
        />
        <StatCard
          rotulo="Conversas abertas"
          valor={c.conversas}
          detalhe={`${criticas.length} exigem resposta agora`}
        />
        <StatCard
          rotulo="Franquia WhatsApp"
          valor={`${f.usadas}/${f.limite}`}
          detalhe={`${f.pct}% da franquia de mensagens de serviço`}
        />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Flame className="size-3.5 text-danger" />
                <SectionTitle>Crítico · agir agora</SectionTitle>
              </div>
              <Badge tom="danger">{criticas.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {criticas.length === 0 && (
                <div className="p-3">
                  <EmptyState
                    titulo="Nenhuma janela fechando"
                    descricao="Todas as conversas têm tempo hábil de resposta. Aproveite para puxar os negócios esfriando."
                    acao={
                      <Link
                        to="/filas"
                        className="text-[12px] font-medium text-primary hover:underline"
                      >
                        Abrir filas inteligentes
                      </Link>
                    }
                  />
                </div>
              )}
              {criticas.map((conv) => {
                const pessoa = pessoaPorId(estado, conv.pessoaId);
                const negocio = negocioPorId(estado, conv.negocioId);
                const horas = Math.max(0, Math.round(diferencaEmHoras(agora, conv.janelaAte)));
                return (
                  <div key={conv.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <EntityAvatar nome={pessoa?.nome ?? "Contato"} tamanho="sm" tom="primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{pessoa?.nome}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {conv.status === "nova" ? "Novo lead sem resposta" : "Janela grátis CTWA"} ·{" "}
                        {relativo(conv.ultimaMensagemEm, agora)}
                        {negocio ? ` · ${negocio.titulo}` : ""}
                      </p>
                    </div>
                    <Badge tom={horas < 24 ? "danger" : "success"}>
                      {horas >= 48
                        ? `${Math.floor(horas / 24)}d ${horas % 24}h de janela`
                        : `${horas}h de janela`}
                    </Badge>
                    <Link
                      to="/conversas"
                      className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-[11.5px] font-semibold text-primary-foreground"
                    >
                      Responder <ArrowRight className="size-3" />
                    </Link>
                    <Link
                      to="/conversas"
                      aria-label={`Ligar para ${pessoa?.nome ?? "contato"}`}
                      className="inline-flex size-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent"
                    >
                      <PhoneCall className="size-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Timer className="size-3.5 text-warning" />
                <SectionTitle>Aguardando retorno</SectionTitle>
              </div>
              <Badge tom="warning">{aguardando.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {aguardando.length === 0 && (
                <p className="px-3 py-3 text-[12px] text-muted-foreground">
                  Nada parado esperando cliente. Bom momento para cadências de retorno.
                </p>
              )}
              {aguardando.map((conv) => {
                const pessoa = pessoaPorId(estado, conv.pessoaId);
                const negocio = negocioPorId(estado, conv.negocioId);
                const ultima = estado.mensagens.filter((msg) => msg.conversaId === conv.id).at(-1);
                return (
                  <Link
                    key={conv.id}
                    to="/conversas"
                    className="flex items-center gap-2 px-3 py-2 hover:bg-accent/50"
                  >
                    <EntityAvatar nome={pessoa?.nome ?? "Contato"} tamanho="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{pessoa?.nome}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {ultima?.audio ? "Áudio transcrito" : (ultima?.corpo ?? "Sem mensagem")}
                      </p>
                    </div>
                    <span className="num text-[11px] text-muted-foreground">
                      {relativo(conv.ultimaMensagemEm, agora)}
                    </span>
                    {negocio && (
                      <MoneyText
                        centavos={negocio.valorCentavos}
                        compacto
                        className="text-[11px] text-muted-foreground"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Target className="size-3.5 text-danger" />
                <SectionTitle>Negócios esfriando</SectionTitle>
              </div>
              <Badge tom="danger">{esfriando.length}</Badge>
            </div>
            <div className="divide-y divide-border">
              {esfriando.length === 0 && (
                <p className="px-3 py-3 text-[12px] text-muted-foreground">
                  Nenhum negócio parado há mais de 7 dias. Mantenha o ritmo de próximo passo.
                </p>
              )}
              {esfriando.map(({ neg, dias }) => (
                <Link
                  key={neg.id}
                  to="/pipeline"
                  className="flex items-center gap-2 px-3 py-2 hover:bg-accent/50"
                >
                  <SemaphoreDot estado={semaforoNegocio(estado, neg, agora)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">{neg.titulo}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {dias} dias parado · {estado.etapas.find((e) => e.id === neg.etapaId)?.nome}
                      {neg.empurroes > 0 ? ` · empurrado ${neg.empurroes}x` : ""}
                    </p>
                  </div>
                  <MoneyText centavos={neg.valorCentavos} compacto className="text-[12px]" />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-3">
          <section className="rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <div className="flex items-center gap-1.5">
                <CalendarClock className="size-3.5 text-primary" />
                <SectionTitle>Agenda de hoje</SectionTitle>
              </div>
              <Link to="/agenda" className="text-[11px] font-medium text-primary hover:underline">
                Ver agenda
              </Link>
            </div>
            <div className="divide-y divide-border">
              {atividadesHoje.length === 0 && (
                <p className="px-3 py-3 text-[12px] text-muted-foreground">
                  Nenhuma tarefa para hoje. Crie um próximo passo para os negócios em aberto.
                </p>
              )}
              {atividadesHoje.map((ativ) => {
                const atrasada = ativ.vencimento < agora;
                return (
                  <div key={ativ.id} className="flex items-center gap-2 px-3 py-2">
                    <button
                      type="button"
                      aria-label={`Concluir ${ativ.titulo}`}
                      onClick={() => {
                        const resultado = concluirAtividade(ativ.id);
                        if (resultado.ok)
                          toast.success("Atividade concluída · Ctrl+Z para desfazer");
                        else toast.error(resultado.erro);
                      }}
                      className="text-muted-foreground hover:text-primary"
                    >
                      <CheckCircle2 className="size-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{ativ.titulo}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {ativ.tipo} ·{" "}
                        {atrasada
                          ? `venceu ${relativo(ativ.vencimento, agora)}`
                          : horaCurta(ativ.vencimento)}
                      </p>
                    </div>
                    {atrasada && <Badge tom="danger">atrasada</Badge>}
                  </div>
                );
              })}
            </div>
            <div className="border-t border-border px-3 py-2">
              <p className="pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Próximos dias
              </p>
              {proximasAtividades.length === 0 ? (
                <p className="text-[11.5px] text-muted-foreground">Sem compromissos futuros.</p>
              ) : (
                <ul className="space-y-1">
                  {proximasAtividades.map((ativ) => (
                    <li key={ativ.id} className="flex items-center gap-2 text-[11.5px]">
                      <span className="num w-10 shrink-0 text-muted-foreground">
                        {horaCurta(ativ.vencimento)}
                      </span>
                      <span className="truncate">{ativ.titulo}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-3">
            <SectionTitle>Ritmo do período</SectionTitle>
            <div className="mt-2 space-y-2.5">
              <div>
                <div className="flex items-baseline justify-between text-[11.5px]">
                  <span className="text-muted-foreground">Meta do mês</span>
                  <span className="num font-medium">{metaPct}%</span>
                </div>
                <div className="mt-1">
                  <BarraProgresso pct={metaPct} tom={metaPct >= 70 ? "success" : "primary"} />
                </div>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-[11.5px]">
                  <span className="text-muted-foreground">Negócios com próximo passo</span>
                  <span className="num font-medium">
                    {ritmo.abertos ? Math.round((ritmo.comProximoPasso / ritmo.abertos) * 100) : 0}%
                  </span>
                </div>
                <div className="mt-1">
                  <BarraProgresso
                    pct={
                      ritmo.abertos ? Math.round((ritmo.comProximoPasso / ritmo.abertos) * 100) : 0
                    }
                    tom="success"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-baseline justify-between text-[11.5px]">
                  <span className="text-muted-foreground">Franquia de mensagens</span>
                  <span className="num font-medium">{f.pct}%</span>
                </div>
                <div className="mt-1">
                  <BarraProgresso pct={f.pct} tom={f.pct >= 80 ? "warning" : "primary"} />
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded border border-border px-2 py-1.5">
                  <dt className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    Conversão
                  </dt>
                  <dd className="num text-sm font-semibold">{m.conversao}%</dd>
                </div>
                <div className="rounded border border-border px-2 py-1.5">
                  <dt className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                    Ciclo médio
                  </dt>
                  <dd className="num text-sm font-semibold">{m.cicloMedioDias} d</dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-3">
            <SectionTitle>Revisão rápida</SectionTitle>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Itens que o sistema preparou para você aprovar em um clique.
            </p>
            <ul className="mt-2 space-y-1.5 text-[12px]">
              {estado.notas.slice(-2).map((nota) => (
                <li
                  key={nota.id}
                  className="rounded border border-internal/40 bg-internal/15 px-2 py-1.5"
                >
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-internal-foreground">
                    Nota interna
                  </span>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] text-foreground">{nota.corpo}</p>
                </li>
              ))}
              <li className="flex items-center justify-between rounded border border-border px-2 py-1.5">
                <span className="text-[11.5px] text-muted-foreground">Atividades abertas</span>
                <span className="num text-[12px] font-semibold">{m.atividadesAbertas}</span>
              </li>
              <li className="flex items-center justify-between rounded border border-border px-2 py-1.5">
                <span className="text-[11.5px] text-muted-foreground">Atividades concluídas</span>
                <span className="num text-[12px] font-semibold">{m.atividadesConcluidas}</span>
              </li>
            </ul>
            <input
              readOnly
              value="Ditado pós-visita disponível na Agenda (demonstração)"
              aria-label="Ditado pós-visita"
              className={`${inputClasse} mt-2 cursor-default text-muted-foreground`}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
