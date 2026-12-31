// Canais & SLA — omnichannel pleno com expediente real (Etapa 2 — F13).
// Toda regra de SLA é derivada em src/lib/crm/canais.ts; aqui só se opera e se lê.
import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarClock,
  Clock3,
  Globe2,
  Instagram,
  Mail,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  BarraProgresso,
  EmptyState,
  Field,
  PageHeader,
  SectionTitle,
  StatCard,
  inputClasse,
} from "@/components/crm/ui-bits";
import {
  ROTULO_CANAL_CONVERSA,
  dentroDoExpediente,
  formatarMinutos,
  franquiaDoNumero,
  nomeDoDia,
  proximaAbertura,
  resumoSlA,
  slaConversa,
} from "@/lib/crm/canais";
import { horaCurta, relativo } from "@/lib/crm/format";
import { pessoaPorId } from "@/lib/crm/selectors";
import {
  adicionarFeriado,
  alternarNumeroCanal,
  alternarTurno,
  atualizarOperacao,
  criarNumeroCanal,
  removerFeriado,
  useCrm,
} from "@/lib/crm/store";
import type { CanalConversa } from "@/lib/crm/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/canais")({
  head: () => ({
    meta: [
      { title: "Canais e SLA · WhatsApp, Instagram, webchat e e-mail | Receita CRM" },
      {
        name: "description",
        content:
          "Um cockpit para todos os canais: múltiplos números de WhatsApp, Instagram, webchat e e-mail com franquia, SLA de primeira resposta, turnos e feriados.",
      },
      { property: "og:title", content: "Canais e SLA do atendimento omnichannel" },
      {
        property: "og:description",
        content:
          "Franquia por número, relógio de SLA dentro do expediente e violações em tempo real em um só painel.",
      },
    ],
  }),
  component: Canais,
});

const ICONE_CANAL: Record<CanalConversa, typeof MessageSquare> = {
  whatsapp: MessageSquare,
  instagram: Instagram,
  webchat: Globe2,
  email: Mail,
};

const TOM_CANAL: Record<CanalConversa, "success" | "danger" | "primary" | "neutral"> = {
  whatsapp: "success",
  instagram: "danger",
  webchat: "primary",
  email: "neutral",
};

const TOM_SLA = { ok: "success", em_risco: "warning", violado: "danger" } as const;
const ROTULO_SLA = { ok: "Dentro do SLA", em_risco: "Em risco", violado: "Violado" } as const;

function Canais() {
  const estado = useCrm();
  const [agora, setAgora] = useState(() => new Date().toISOString());
  const [formAberto, setFormAberto] = useState(false);
  const [rotulo, setRotulo] = useState("");
  const [canal, setCanal] = useState<CanalConversa>("whatsapp");
  const [identidade, setIdentidade] = useState("");
  const [franquia, setFranquia] = useState("1000");
  const [slaPrimeira, setSlaPrimeira] = useState(String(estado.operacao.slaPrimeiraRespostaMin));
  const [slaProxima, setSlaProxima] = useState(String(estado.operacao.slaProximaRespostaMin));
  const [feriadoData, setFeriadoData] = useState("");
  const [feriadoNome, setFeriadoNome] = useState("");

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date().toISOString()), 30_000);
    return () => clearInterval(t);
  }, []);

  const resumo = resumoSlA(estado, agora);
  const abertoAgora = dentroDoExpediente(agora, estado.operacao);
  const abertura = proximaAbertura(agora, estado.operacao);

  const fila = estado.conversas
    .filter((c) => !c.excluidoEm && c.status !== "resolvida")
    .map((conversa) => ({ conversa, sla: slaConversa(estado, conversa, agora) }))
    .sort((a, b) => {
      const peso = { violado: 0, em_risco: 1, ok: 2 } as const;
      if (peso[a.sla.status] !== peso[b.sla.status]) return peso[a.sla.status] - peso[b.sla.status];
      return a.sla.restanteMin - b.sla.restanteMin;
    });

  function conectar() {
    const resultado = criarNumeroCanal({
      rotulo,
      canal,
      identidade,
      franquiaMensal: Number(franquia) || 0,
    });
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Canal conectado ao cockpit");
    setRotulo("");
    setIdentidade("");
    setFranquia("1000");
    setFormAberto(false);
  }

  function salvarSla() {
    const resultado = atualizarOperacao({
      slaPrimeiraRespostaMin: Number(slaPrimeira),
      slaProximaRespostaMin: Number(slaProxima),
    });
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("SLA atualizado para todos os canais");
  }

  function incluirFeriado() {
    const resultado = adicionarFeriado(feriadoData, feriadoNome);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Feriado adicionado: o relógio de SLA pausa nesta data");
    setFeriadoData("");
    setFeriadoNome("");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        titulo="Canais & SLA"
        contador={estado.numeros.length}
        descricao="Múltiplos números de WhatsApp, Instagram, webchat e e-mail no mesmo cockpit. O relógio de SLA corre só dentro do expediente e para em feriado."
        acoes={
          <button
            type="button"
            onClick={() => setFormAberto((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Plus className="size-3.5" /> Conectar canal
          </button>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          rotulo="1ª resposta"
          valor={formatarMinutos(estado.operacao.slaPrimeiraRespostaMin)}
          detalhe="Alvo para conversa nova"
        />
        <StatCard
          rotulo="Próxima resposta"
          valor={formatarMinutos(estado.operacao.slaProximaRespostaMin)}
          detalhe="Alvo depois da 1ª resposta"
        />
        <StatCard
          rotulo="Violações"
          valor={resumo.violadas}
          detalhe={`${resumo.emRisco} em risco agora`}
          destaque={resumo.violadas > 0}
        />
        <StatCard
          rotulo="Tempo médio de espera"
          valor={formatarMinutos(resumo.mediaMin)}
          detalhe={
            abertoAgora
              ? "Expediente aberto"
              : abertura
                ? `Expediente abre ${horaCurta(abertura)}`
                : "Sem expediente configurado"
          }
        />
      </div>

      {formAberto && (
        <div className="rounded-lg border border-border bg-card p-3">
          <SectionTitle>Novo canal</SectionTitle>
          <div className="mt-2 grid gap-2 md:grid-cols-4">
            <Field rotulo="Nome do canal">
              <input
                className={inputClasse}
                value={rotulo}
                onChange={(e) => setRotulo(e.target.value)}
                placeholder="WhatsApp · Filial Recife"
              />
            </Field>
            <Field rotulo="Tipo">
              <select
                className={inputClasse}
                value={canal}
                onChange={(e) => setCanal(e.target.value as CanalConversa)}
              >
                {(Object.keys(ROTULO_CANAL_CONVERSA) as CanalConversa[]).map((c) => (
                  <option key={c} value={c}>
                    {ROTULO_CANAL_CONVERSA[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field rotulo="Identidade" dica="número, @handle, URL ou e-mail">
              <input
                className={inputClasse}
                value={identidade}
                onChange={(e) => setIdentidade(e.target.value)}
                placeholder="+55 81 4002-0000"
              />
            </Field>
            <Field rotulo="Franquia mensal" dica="0 = sem limite">
              <div className="flex gap-1.5">
                <input
                  className={inputClasse}
                  value={franquia}
                  onChange={(e) => setFranquia(e.target.value)}
                  inputMode="numeric"
                />
                <button
                  type="button"
                  onClick={conectar}
                  className="shrink-0 rounded-md bg-primary px-2.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
                >
                  Conectar
                </button>
              </div>
            </Field>
          </div>
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-2">
          <SectionTitle>Números e identidades</SectionTitle>
          <div className="grid gap-2 sm:grid-cols-2">
            {estado.numeros.map((numero) => {
              const Icone = ICONE_CANAL[numero.canal];
              const pct = franquiaDoNumero(numero);
              return (
                <article
                  key={numero.id}
                  className={cn(
                    "rounded-lg border border-border bg-card p-3",
                    !numero.ativo && "opacity-60",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-md bg-secondary text-muted-foreground">
                        <Icone className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold">{numero.rotulo}</p>
                        <p className="num truncate text-[11px] text-muted-foreground">
                          {numero.identidade}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const resultado = alternarNumeroCanal(numero.id);
                        if (!resultado.ok) toast.error(resultado.erro);
                        else toast.info(numero.ativo ? "Canal pausado" : "Canal reativado");
                      }}
                      className={cn(
                        "shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-medium uppercase tracking-wide",
                        numero.ativo
                          ? "bg-success/15 text-success"
                          : "bg-secondary text-muted-foreground",
                      )}
                    >
                      {numero.ativo ? "Ativo" : "Pausado"}
                    </button>
                  </div>
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        {numero.franquiaMensal
                          ? `Franquia ${numero.mensagensUsadas}/${numero.franquiaMensal}`
                          : "Sem franquia"}
                      </span>
                      <Badge tom={TOM_CANAL[numero.canal]}>
                        {ROTULO_CANAL_CONVERSA[numero.canal]}
                      </Badge>
                    </div>
                    {numero.franquiaMensal > 0 && (
                      <BarraProgresso
                        pct={pct}
                        tom={pct >= 90 ? "danger" : pct >= 70 ? "warning" : "primary"}
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="rounded-lg border border-border bg-card p-3">
            <SectionTitle
              acao={
                <button
                  type="button"
                  onClick={salvarSla}
                  className="rounded-md border border-border px-2 py-1 text-[11.5px] font-medium hover:bg-accent"
                >
                  Salvar SLA
                </button>
              }
            >
              Alvos de SLA (minutos)
            </SectionTitle>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Field rotulo="Primeira resposta" dica="conversa nova">
                <input
                  className={inputClasse}
                  value={slaPrimeira}
                  onChange={(e) => setSlaPrimeira(e.target.value)}
                  inputMode="numeric"
                />
              </Field>
              <Field rotulo="Próxima resposta" dica="depois de responder">
                <input
                  className={inputClasse}
                  value={slaProxima}
                  onChange={(e) => setSlaProxima(e.target.value)}
                  inputMode="numeric"
                />
              </Field>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <SectionTitle>Expediente e feriados</SectionTitle>
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="text-[11px] text-muted-foreground">
              O relógio de SLA só corre dentro dos turnos abaixo, no fuso de São Paulo.
            </p>
            <div className="mt-2 space-y-1">
              {[1, 2, 3, 4, 5, 6, 0].map((dia) => {
                const turno = estado.operacao.turnos.find((t) => t.dia === dia);
                return (
                  <div key={dia} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const resultado = alternarTurno(dia);
                        if (!resultado.ok) toast.error(resultado.erro);
                      }}
                      className={cn(
                        "w-12 shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide",
                        turno ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground",
                      )}
                    >
                      {nomeDoDia(dia)}
                    </button>
                    <span className="num text-[11.5px] text-muted-foreground">
                      {turno ? `${turno.inicio} – ${turno.fim}` : "fechado"}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-border pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Feriados
              </p>
              {estado.operacao.feriados.length === 0 && (
                <p className="text-[11.5px] text-muted-foreground">
                  Nenhum feriado: o SLA corre em todos os dias úteis.
                </p>
              )}
              {estado.operacao.feriados.map((feriado) => (
                <div key={feriado.id} className="flex items-center gap-2 text-[11.5px]">
                  <CalendarClock className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="num text-muted-foreground">{feriado.data}</span>
                  <span className="min-w-0 flex-1 truncate">{feriado.nome}</span>
                  <button
                    type="button"
                    aria-label={`Remover feriado ${feriado.nome}`}
                    onClick={() => {
                      const resultado = removerFeriado(feriado.id);
                      if (!resultado.ok) toast.error(resultado.erro);
                      else toast.info("Feriado removido");
                    }}
                    className="text-muted-foreground hover:text-danger"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex gap-1.5 pt-1">
                <input
                  type="date"
                  aria-label="Data do feriado"
                  className={cn(inputClasse, "num w-36")}
                  value={feriadoData}
                  onChange={(e) => setFeriadoData(e.target.value)}
                />
                <input
                  className={inputClasse}
                  placeholder="Nome do feriado"
                  value={feriadoNome}
                  onChange={(e) => setFeriadoNome(e.target.value)}
                />
                <button
                  type="button"
                  onClick={incluirFeriado}
                  className="shrink-0 rounded-md border border-border px-2 text-[11.5px] font-medium hover:bg-accent"
                >
                  Incluir
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="space-y-2">
        <SectionTitle
          acao={
            <span className="text-[11px] text-muted-foreground">
              {fila.length} conversa{fila.length === 1 ? "" : "s"} em aberto
            </span>
          }
        >
          Relógio de SLA por conversa
        </SectionTitle>
        {fila.length === 0 ? (
          <EmptyState
            titulo="Nenhuma conversa em aberto"
            descricao="Quando um cliente escrever em qualquer canal, o relógio de SLA aparece aqui com o tempo restante dentro do expediente."
            icone={<Clock3 className="size-5" />}
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-[12px]">
              <thead className="bg-secondary/60 text-[10.5px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-2.5 py-1.5 text-left font-medium">Contato</th>
                  <th className="px-2.5 py-1.5 text-left font-medium">Canal</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Espera útil</th>
                  <th className="px-2.5 py-1.5 text-right font-medium">Restante</th>
                  <th className="px-2.5 py-1.5 text-left font-medium">SLA</th>
                </tr>
              </thead>
              <tbody>
                {fila.map(({ conversa, sla }) => {
                  const pessoa = pessoaPorId(estado, conversa.pessoaId);
                  const numero = estado.numeros.find((n) => n.id === conversa.canalId);
                  return (
                    <tr key={conversa.id} className="border-t border-border">
                      <td className="px-2.5 py-1.5">
                        <p className="truncate font-medium">{pessoa?.nome ?? "Sem contato"}</p>
                        <p className="truncate text-[10.5px] text-muted-foreground">
                          última mensagem {relativo(conversa.ultimaMensagemEm, agora)}
                        </p>
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Badge tom={TOM_CANAL[conversa.canal]}>
                          {ROTULO_CANAL_CONVERSA[conversa.canal]}
                        </Badge>
                        <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                          {numero?.rotulo ?? "sem número"}
                        </p>
                      </td>
                      <td className="num px-2.5 py-1.5 text-right tabular-nums">
                        {formatarMinutos(sla.decorridoMin)}
                      </td>
                      <td
                        className={cn(
                          "num px-2.5 py-1.5 text-right tabular-nums",
                          sla.restanteMin < 0 ? "text-danger" : "text-foreground",
                        )}
                      >
                        {sla.aguardandoCliente
                          ? "—"
                          : sla.restanteMin < 0
                            ? `-${formatarMinutos(sla.restanteMin)}`
                            : formatarMinutos(sla.restanteMin)}
                      </td>
                      <td className="px-2.5 py-1.5">
                        <Badge tom={TOM_SLA[sla.status]}>
                          {sla.aguardandoCliente ? "Aguardando cliente" : ROTULO_SLA[sla.status]}
                        </Badge>
                        {!sla.aguardandoCliente && (
                          <div className="mt-1 w-24">
                            <BarraProgresso
                              pct={sla.pct}
                              tom={
                                sla.status === "violado"
                                  ? "danger"
                                  : sla.status === "em_risco"
                                    ? "warning"
                                    : "success"
                              }
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
