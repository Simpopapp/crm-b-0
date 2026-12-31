import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarClock,
  Flame,
  MessageSquare,
  Target,
  Timer,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Badge,
  BarraProgresso,
  EmptyState,
  HealthMeter,
  MoneyText,
  PageHeader,
  SectionTitle,
  StatCard,
} from "@/components/crm/ui-bits";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dataCurta, moeda, moedaCompacta, percentual } from "@/lib/crm/format";
import {
  diasParado,
  franquia,
  metricas,
  proximaAtividade,
  saudeNegocio,
} from "@/lib/crm/selectors";
import { useCrm } from "@/lib/crm/store";

export const Route = createFileRoute("/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios · Receita CRM" },
      {
        name: "description",
        content:
          "Painel comercial do funil: pipeline aberto, ganhos, perdas, conversão por etapa e saúde da operação.",
      },
      { property: "og:title", content: "Relatórios · Receita CRM" },
      {
        property: "og:description",
        content:
          "Veja onde o funil trava: valor por etapa, motivos de perda, ciclo médio e negócios esfriando.",
      },
    ],
  }),
  component: RelatoriosPage,
});

const eixo = { fill: "var(--muted-foreground)", fontSize: 11 } as const;

const estiloTooltip = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 6,
  color: "var(--foreground)",
  fontSize: 12,
  padding: "6px 8px",
  boxShadow: "none",
} as const;

function corDaFatia(indice: number): string {
  return `var(--chart-${(indice % 5) + 1})`;
}

function RelatoriosPage() {
  const estado = useCrm();
  const agora = new Date().toISOString();
  const m = metricas(estado, agora);
  const f = franquia(estado);

  const abertos = estado.negocios.filter((n) => n.status === "aberto" && !n.excluidoEm);
  const fechados = m.ganhosQtd + m.perdidosQtd;
  const ticketCentavos =
    m.ganhosQtd > 0
      ? Math.round(m.ganhosCentavos / m.ganhosQtd)
      : abertos.length > 0
        ? Math.round(m.pipelineCentavos / abertos.length)
        : 0;

  const esfriando = abertos
    .map((negocio) => ({
      negocio,
      dias: diasParado(estado, negocio, agora),
      saude: saudeNegocio(estado, negocio, agora).valor,
    }))
    .filter((item) => item.dias >= 7)
    .sort((a, b) => b.dias - a.dias);

  const semProxima = abertos.filter((negocio) => !proximaAtividade(estado, negocio.id));

  const dadosEtapas = m.porEtapa.map((etapa) => ({
    nome: etapa.nome,
    valor: etapa.centavos / 100,
    quantidade: etapa.quantidade,
  }));

  const totalMotivos = m.motivos.reduce((acc, motivo) => acc + motivo.quantidade, 0);
  const dadosMotivos = m.motivos.map((motivo, indice) => ({
    ...motivo,
    cor: corDaFatia(indice),
  }));

  const totalAtividades = m.atividadesAbertas + m.atividadesConcluidas;
  const pctConcluidas = percentual(m.atividadesConcluidas, totalAtividades);
  const tomFranquia = f.pct >= 100 ? "danger" : f.pct >= 80 ? "warning" : "primary";
  const semDados = abertos.length === 0 && fechados === 0;

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Relatórios"
        descricao="Painel comercial da operação: pipeline, conversão por etapa, motivos de perda e saúde do funil. Todos os números vêm dos registros do workspace."
        contador={`${abertos.length} em aberto`}
        acoes={
          <>
            <Badge tom="neutral">Dados de {dataCurta(agora)}</Badge>
            <Link
              to="/pipeline"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[12px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <Target className="size-3.5" /> Abrir pipeline
            </Link>
          </>
        }
      />

      {semDados && (
        <EmptyState
          titulo="Nenhum negócio registrado"
          descricao="Cadastre o primeiro negócio no pipeline ou importe contatos para começar a medir conversão, ciclo e ticket médio."
          icone={<TrendingUp className="size-6" />}
          acao={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/pipeline"
                className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
              >
                Criar negócio
              </Link>
              <Link
                to="/configuracoes"
                hash="importacao"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-3 text-[12.5px] font-medium text-muted-foreground hover:bg-accent"
              >
                Importar CSV
              </Link>
            </div>
          }
        />
      )}

      <section className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        <StatCard
          rotulo="Pipeline aberto"
          valor={<MoneyText centavos={m.pipelineCentavos} compacto />}
          detalhe={`${abertos.length} negócios em aberto`}
          destaque
        />
        <StatCard
          rotulo="Ganhos"
          valor={<MoneyText centavos={m.ganhosCentavos} compacto />}
          detalhe={`${m.ganhosQtd} ${m.ganhosQtd === 1 ? "negócio ganho" : "negócios ganhos"}`}
        />
        <StatCard
          rotulo="Perdidos"
          valor={<MoneyText centavos={m.perdidosCentavos} compacto />}
          detalhe={`${m.perdidosQtd} ${
            m.perdidosQtd === 1 ? "negócio perdido" : "negócios perdidos"
          }`}
        />
        <StatCard
          rotulo="Ticket médio"
          valor={<MoneyText centavos={ticketCentavos} compacto />}
          detalhe={m.ganhosQtd > 0 ? "média dos ganhos" : "média do pipeline"}
        />
        <StatCard
          rotulo="Ciclo médio"
          valor={m.cicloMedioDias > 0 ? `${m.cicloMedioDias} dias` : "—"}
          detalhe="criação até o ganho"
        />
        <StatCard
          rotulo="Conversão"
          valor={`${m.conversao}%`}
          detalhe={
            fechados > 0 ? `${m.ganhosQtd} de ${fechados} fechados` : "sem negócios fechados"
          }
        />
      </section>

      <div className="grid gap-3 lg:grid-cols-[1.45fr_1fr]">
        <section className="rounded-lg border border-border bg-card p-3">
          <SectionTitle
            acao={
              <span className="num text-[11px] text-muted-foreground">
                {moeda(m.pipelineCentavos)}
              </span>
            }
          >
            Valor por etapa
          </SectionTitle>
          {m.pipelineCentavos > 0 ? (
            <div className="mt-3 h-[196px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosEtapas} margin={{ top: 4, right: 4, left: -14, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="nome"
                    tick={eixo}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                    interval={0}
                    height={30}
                  />
                  <YAxis
                    tick={eixo}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                    tickFormatter={(valor: number) => moedaCompacta(Number(valor) * 100)}
                  />
                  <Tooltip
                    contentStyle={estiloTooltip}
                    cursor={{ fill: "var(--secondary)" }}
                    formatter={(valor) => [moeda(Number(valor) * 100), "Valor em aberto"]}
                    labelStyle={{ color: "var(--foreground)", fontSize: 11 }}
                  />
                  <Bar dataKey="valor" name="Valor" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-3">
              <EmptyState
                titulo="Nada em aberto no funil"
                descricao="Assim que houver negócios abertos, a distribuição de valor por etapa aparece aqui."
                icone={<Target className="size-6" />}
                acao={
                  <Link
                    to="/pipeline"
                    className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Abrir pipeline
                  </Link>
                }
              />
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-card p-3">
          <SectionTitle
            acao={
              <span className="num text-[11px] text-muted-foreground">
                {totalMotivos} {totalMotivos === 1 ? "perda" : "perdas"}
              </span>
            }
          >
            Motivos de perda
          </SectionTitle>
          {dadosMotivos.length > 0 ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-[136px_1fr] sm:items-center">
              <div className="h-[136px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dadosMotivos}
                      dataKey="quantidade"
                      nameKey="nome"
                      innerRadius={38}
                      outerRadius={62}
                      paddingAngle={2}
                      stroke="var(--card)"
                      strokeWidth={2}
                    >
                      {dadosMotivos.map((motivo) => (
                        <Cell key={motivo.nome} fill={motivo.cor} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={estiloTooltip}
                      formatter={(valor) => [`${Number(valor)} negócios`, "Perdidos"]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1">
                {dadosMotivos.map((motivo) => (
                  <li key={motivo.nome} className="flex items-center gap-2 text-[12px]">
                    <span
                      className="size-2 shrink-0 rounded-sm"
                      style={{ backgroundColor: motivo.cor }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {motivo.nome}
                    </span>
                    <span className="num font-medium">{motivo.quantidade}</span>
                    <span className="num w-9 text-right text-[11px] text-muted-foreground">
                      {percentual(motivo.quantidade, totalMotivos)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="mt-3">
              <EmptyState
                titulo="Nenhuma perda registrada"
                descricao="Marque o motivo ao fechar um negócio como perdido para descobrir onde o funil está vazando."
                icone={<TrendingDown className="size-6" />}
              />
            </div>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-border px-3 py-2.5">
          <SectionTitle
            acao={
              <span className="num text-[11px] text-muted-foreground">
                {abertos.length} em {m.porEtapa.length} etapas
              </span>
            }
          >
            Conversão por etapa
          </SectionTitle>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-8 text-[11px] uppercase tracking-wider">Etapa</TableHead>
              <TableHead className="h-8 text-right text-[11px] uppercase tracking-wider">
                Negócios
              </TableHead>
              <TableHead className="h-8 text-right text-[11px] uppercase tracking-wider">
                Valor
              </TableHead>
              <TableHead className="h-8 w-[38%] text-[11px] uppercase tracking-wider">
                % do pipeline
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {m.porEtapa.map((etapa) => {
              const pct = percentual(etapa.centavos, m.pipelineCentavos);
              const acimaWip = etapa.wip !== undefined && etapa.quantidade > etapa.wip;
              return (
                <TableRow key={etapa.etapaId}>
                  <TableCell className="py-1.5 text-[12.5px]">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{etapa.nome}</span>
                      {etapa.wip !== undefined && (
                        <span className="num text-[10.5px] text-muted-foreground">
                          WIP {etapa.wip}
                        </span>
                      )}
                      {acimaWip && <Badge tom="warning">acima do WIP</Badge>}
                    </span>
                  </TableCell>
                  <TableCell className="num py-1.5 text-right text-[12.5px]">
                    {etapa.quantidade}
                  </TableCell>
                  <TableCell className="py-1.5 text-right text-[12.5px]">
                    <MoneyText centavos={etapa.centavos} compacto />
                  </TableCell>
                  <TableCell className="py-1.5">
                    <div className="flex items-center gap-2">
                      <BarraProgresso pct={pct} tom={acimaWip ? "warning" : "primary"} />
                      <span className="num w-9 text-right text-[11px] text-muted-foreground">
                        {pct}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {m.porEtapa.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="py-6 text-center text-[12.5px] text-muted-foreground"
                >
                  Nenhuma etapa configurada no funil.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-border bg-card p-3">
          <SectionTitle
            acao={
              <Badge tom={m.atividadesAbertas > 0 ? "primary" : "neutral"}>
                {m.atividadesAbertas} abertas
              </Badge>
            }
          >
            Atividades
          </SectionTitle>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-md border border-border px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Abertas
              </p>
              <p className="num text-base font-semibold">{m.atividadesAbertas}</p>
            </div>
            <div className="rounded-md border border-border px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Concluídas
              </p>
              <p className="num text-base font-semibold">{m.atividadesConcluidas}</p>
            </div>
            <div className="rounded-md border border-border px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
                Conversas
              </p>
              <p className="num text-base font-semibold">{m.conversasAbertas}</p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CalendarClock className="size-3" /> Execução da agenda
              </span>
              <span className="num">
                {m.atividadesConcluidas}/{totalAtividades}
              </span>
            </div>
            <BarraProgresso pct={pctConcluidas} tom="success" />
            <p className="text-[11px] text-muted-foreground">
              {totalAtividades > 0
                ? `${pctConcluidas}% das atividades criadas já foram concluídas.`
                : "Nenhuma atividade criada ainda: agende o próximo passo dos negócios."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2 text-[11.5px] text-muted-foreground">
            <MessageSquare className="size-3.5" />
            {m.conversasAbertas > 0
              ? `${m.conversasAbertas} conversas em aberto aguardando tratativa.`
              : "Inbox zerado: nenhuma conversa em aberto."}
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-border bg-card p-3">
          <SectionTitle
            acao={
              <Badge tom={esfriando.length > 0 ? "danger" : "success"}>
                {esfriando.length > 0 ? `${esfriando.length} esfriando` : "funil aquecido"}
              </Badge>
            }
          >
            Saúde da operação
          </SectionTitle>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Flame className="size-3" /> Negócios esfriando (≥ 7 dias parados)
              </span>
              <span className="num font-medium">{esfriando.length}</span>
            </div>
            {esfriando.length > 0 ? (
              <ul className="space-y-1">
                {esfriando.slice(0, 4).map((item) => (
                  <li
                    key={item.negocio.id}
                    className="flex items-center gap-2 rounded border border-border px-2 py-1"
                  >
                    <span className="min-w-0 flex-1 truncate text-[12px]">
                      {item.negocio.titulo}
                    </span>
                    <span className="num shrink-0 text-[10.5px] text-muted-foreground">
                      {item.dias} d
                    </span>
                    <div className="w-14 shrink-0">
                      <HealthMeter valor={item.saude} compacto />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Nenhum negócio parado há 7 dias ou mais. Continue registrando interações.
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-border pt-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Timer className="size-3" /> Sem próxima atividade
              </span>
              <span className="num font-medium">{semProxima.length}</span>
            </div>
            {semProxima.length > 0 ? (
              <ul className="space-y-1">
                {semProxima.slice(0, 4).map((negocio) => (
                  <li
                    key={negocio.id}
                    className="flex items-center gap-2 rounded border border-border px-2 py-1"
                  >
                    <span className="min-w-0 flex-1 truncate text-[12px]">{negocio.titulo}</span>
                    <MoneyText
                      centavos={negocio.valorCentavos}
                      compacto
                      className="shrink-0 text-[10.5px] text-muted-foreground"
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Todos os negócios abertos têm um próximo passo agendado.
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-border pt-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-muted-foreground">Franquia de mensagens do mês</span>
              <span className="num font-medium">
                {f.usadas}/{f.limite}
              </span>
            </div>
            <BarraProgresso pct={f.pct} tom={tomFranquia} />
            <div className="flex items-center justify-between gap-2">
              <span className="num text-[11px] text-muted-foreground">{f.pct}% consumido</span>
              {f.pct >= 80 && (
                <Badge tom={f.pct >= 100 ? "danger" : "warning"}>
                  {f.pct >= 100 ? "limite atingido" : "atenção: acima de 80%"}
                </Badge>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
