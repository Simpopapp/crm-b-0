// Inbox omnichannel (PRD §5 / §8) — três colunas: filas, thread e ficha viva.
// Nenhuma escrita de estado aqui: tudo passa pelas mutações de @/lib/crm/store.
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Ban,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CheckCheck,
  Clock3,
  Inbox,
  Mail,
  MessageSquare,
  Mic,
  Pause,
  Phone,
  Play,
  Search,
  Send,
  ShieldAlert,
  StickyNote,
  Target,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import {
  Badge,
  BarraProgresso,
  EmptyState,
  EntityAvatar,
  HealthMeter,
  MoneyText,
  PageHeader,
  SectionTitle,
  inputClasse,
} from "@/components/crm/ui-bits";
import { cn } from "@/lib/utils";
import { formatarMinutos, slaConversa } from "@/lib/crm/canais";
import { chaveDia, dataCurta, diferencaEmHoras, horaCurta, relativo } from "@/lib/crm/format";
import { contemTexto, formatarTelefone, pedidoDeOptOut } from "@/lib/crm/hygiene";
import {
  empresaPorId,
  franquia,
  negocioPorId,
  pessoaPorId,
  proximaAtividade,
  saudeNegocio,
  usuarioAtual,
} from "@/lib/crm/selectors";
import {
  adiarConversa,
  enviarMensagem,
  marcarConversaLida,
  registrarNota,
  registrarOptOut,
  resolverConversa,
  transcreverAudio,
  useCrm,
} from "@/lib/crm/store";
import type {
  CanalConversa,
  Conversa,
  Estado,
  JanelaConversa,
  Mensagem,
  NotaInterna,
  StatusConversa,
} from "@/lib/crm/types";

export const Route = createFileRoute("/conversas")({
  head: () => ({
    meta: [
      { title: "Conversas · inbox omnichannel | Receita CRM" },
      {
        name: "description",
        content:
          "Inbox com filas ao vivo, thread de WhatsApp, e-mail e telefone, áudio transcrito e ficha viva da pessoa: responda sem sair do funil.",
      },
      { property: "og:title", content: "Conversas · inbox omnichannel | Receita CRM" },
      {
        property: "og:description",
        content:
          "Fila, thread e ficha 360° na mesma tela: janela grátis CTWA, franquia mensal e próximo passo sempre à vista.",
      },
    ],
  }),
  component: Conversas,
});

type TomBadge = NonNullable<ComponentProps<typeof Badge>["tom"]>;

const FILTROS = [
  { id: "todas", rotulo: "Todas", dica: "Inbox completo" },
  { id: "nao_lidas", rotulo: "Não lidas", dica: "Mensagens do cliente sem leitura" },
  { id: "aguardando", rotulo: "Aguardando cliente", dica: "A última palavra foi sua" },
  { id: "ctwa", rotulo: "Janela grátis CTWA", dica: "Responda em até 48h sem custo" },
  {
    id: "sem_resposta_2h",
    rotulo: "Sem resposta há 2h",
    dica: "SLA de primeira resposta estourando",
  },
  { id: "adiadas", rotulo: "Adiadas", dica: "Voltam quando o snooze termina" },
] as const;

type FiltroId = (typeof FILTROS)[number]["id"];

const ROTULO_CANAL: Record<CanalConversa, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  webchat: "Webchat",
  email: "E-mail",
};

const TOM_CANAL: Record<CanalConversa, TomBadge> = {
  whatsapp: "success",
  instagram: "danger",
  webchat: "primary",
  email: "neutral",
};

const ROTULO_STATUS: Record<StatusConversa, string> = {
  nova: "Nova",
  em_atendimento: "Em atendimento",
  aguardando: "Aguardando cliente",
  adiada: "Adiada",
  resolvida: "Resolvida",
};

const TOM_STATUS: Record<StatusConversa, TomBadge> = {
  nova: "warning",
  em_atendimento: "primary",
  aguardando: "neutral",
  adiada: "neutral",
  resolvida: "success",
};

const ROTULO_JANELA: Record<JanelaConversa, string> = {
  ctwa: "Janela grátis CTWA",
  servico: "Janela de serviço",
  fechada: "Janela fechada",
};

const COR_TOM: Record<TomBadge, string> = {
  neutral: "text-muted-foreground",
  primary: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  internal: "text-internal-foreground",
};

const RESPOSTAS_RAPIDAS = [
  {
    atalho: "/preco",
    texto:
      "Nosso plano parte de R$ 1.200/mês por unidade, com onboarding e treinamento inclusos. Quer que eu detalhe o que entra no pacote?",
  },
  {
    atalho: "/pix",
    texto:
      "Fechamos em 2x no PIX sem acréscimo: 50% na assinatura e 50% na entrega da implantação.",
  },
  {
    atalho: "/prazo",
    texto:
      "A implantação leva 10 dias úteis, com treinamento da equipe na primeira semana e acompanhamento no primeiro mês.",
  },
] as const;

// ---------------------------------------------------------------------------
// Derivados locais (puros)
// ---------------------------------------------------------------------------

function formatarDuracao(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return minutos > 0 ? `${minutos}m${String(resto).padStart(2, "0")}s` : `${resto}s`;
}

function cronometro(horas: number): string {
  const absoluto = Math.abs(horas);
  if (absoluto < 1) return `${Math.max(1, Math.round(absoluto * 60))} min`;
  const inteiras = Math.floor(absoluto);
  const minutos = Math.round((absoluto - inteiras) * 60);
  return minutos > 0 ? `${inteiras}h${String(minutos).padStart(2, "0")}` : `${inteiras}h`;
}

function ultimaMensagem(estado: Estado, conversaId: string): Mensagem | undefined {
  return estado.mensagens
    .filter((m) => m.conversaId === conversaId)
    .sort((a, b) => a.em.localeCompare(b.em))
    .at(-1);
}

function horasSemResposta(estado: Estado, conversa: Conversa, agoraIso: string): number {
  const ultima = ultimaMensagem(estado, conversa.id);
  if (!ultima || ultima.autor !== "cliente") return 0;
  return diferencaEmHoras(ultima.em, agoraIso);
}

function previaConversa(estado: Estado, conversa: Conversa): string {
  const ultima = ultimaMensagem(estado, conversa.id);
  if (!ultima) return "Sem mensagens ainda";
  if (ultima.audio) return `Áudio ${formatarDuracao(ultima.audio.duracaoSeg)}`;
  const prefixo = ultima.autor === "usuario" ? (ultima.celular ? "[Celular] " : "Você: ") : "";
  return `${prefixo}${ultima.corpo}`;
}

function combinaFiltro(
  filtro: FiltroId,
  estado: Estado,
  conversa: Conversa,
  agoraIso: string,
): boolean {
  switch (filtro) {
    case "todas":
      return true;
    case "nao_lidas":
      return conversa.naoLidas > 0;
    case "aguardando":
      return conversa.status === "aguardando";
    case "ctwa":
      return conversa.janela === "ctwa" && diferencaEmHoras(agoraIso, conversa.janelaAte) < 48;
    case "sem_resposta_2h":
      return horasSemResposta(estado, conversa, agoraIso) >= 2;
    case "adiadas":
      return conversa.status === "adiada";
    default:
      return true;
  }
}

function expandirAtalho(corpo: string): string {
  const baixo = corpo.trim().toLowerCase();
  const atalho = RESPOSTAS_RAPIDAS.find(
    (r) => baixo === r.atalho || baixo.startsWith(`${r.atalho} `),
  );
  if (!atalho) return corpo;
  const resto = corpo.trim().slice(atalho.atalho.length).trim();
  return resto ? `${atalho.texto} ${resto}` : atalho.texto;
}

type ItemThread =
  | { tipo: "mensagem"; em: string; mensagem: Mensagem }
  | { tipo: "nota"; em: string; nota: NotaInterna };

// ---------------------------------------------------------------------------
// Tela
// ---------------------------------------------------------------------------

function Conversas() {
  const estado = useCrm();

  // Relógio de cockpit: recalcula relativos e janelas sem tocar em window no render.
  const [agora, setAgora] = useState(() => new Date().toISOString());
  useEffect(() => {
    const intervalo = window.setInterval(() => setAgora(new Date().toISOString()), 30_000);
    return () => window.clearInterval(intervalo);
  }, []);

  const [filtro, setFiltro] = useState<FiltroId>("todas");
  const [canal, setCanal] = useState<CanalConversa | "todos">("todos");
  const [busca, setBusca] = useState("");
  const [selecionadaId, setSelecionadaId] = useState<string | null>(null);

  const abertas = useMemo(
    () =>
      estado.conversas
        .filter((c) => !c.excluidoEm && c.status !== "resolvida")
        .sort((a, b) => b.ultimaMensagemEm.localeCompare(a.ultimaMensagemEm)),
    [estado.conversas],
  );

  const contagem = useMemo<Record<FiltroId, number>>(
    () => ({
      todas: abertas.length,
      nao_lidas: abertas.filter((c) => c.naoLidas > 0).length,
      aguardando: abertas.filter((c) => c.status === "aguardando").length,
      ctwa: abertas.filter((c) => c.janela === "ctwa" && diferencaEmHoras(agora, c.janelaAte) < 48)
        .length,
      sem_resposta_2h: abertas.filter((c) => horasSemResposta(estado, c, agora) >= 2).length,
      adiadas: abertas.filter((c) => c.status === "adiada").length,
    }),
    [abertas, estado, agora],
  );

  const visiveis = useMemo(
    () =>
      abertas.filter((conversa) => {
        if (!combinaFiltro(filtro, estado, conversa, agora)) return false;
        if (canal !== "todos" && conversa.canal !== canal) return false;
        const termo = busca.trim();
        if (!termo) return true;
        const pessoa = pessoaPorId(estado, conversa.pessoaId);
        const empresa = empresaPorId(estado, pessoa?.empresaId);
        return (
          contemTexto(pessoa?.nome ?? "", termo) ||
          contemTexto(empresa?.nome ?? "", termo) ||
          contemTexto(pessoa?.telefone ?? "", termo)
        );
      }),
    [abertas, filtro, estado, busca, agora, canal],
  );

  // Seleção explícita; sem escolha, abre a primeira conversa da visão.
  const ativa = useMemo(() => {
    const escolhida = estado.conversas.find((c) => c.id === selecionadaId && !c.excluidoEm);
    return escolhida ?? visiveis[0];
  }, [estado.conversas, selecionadaId, visiveis]);

  const naoLidas = abertas.reduce((acc, c) => acc + c.naoLidas, 0);

  return (
    <div className="space-y-3">
      <PageHeader
        titulo="Conversas"
        descricao="Inbox omnichannel com filas ao vivo: filtre o que precisa de resposta agora, responda na thread e mantenha a ficha do negócio aberta ao lado."
        contador={abertas.length}
        acoes={
          <>
            <span className="num rounded-md border border-border px-2 py-1 text-[11.5px] text-muted-foreground">
              {naoLidas} não lidas
            </span>
            <Link
              to="/filas"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[12.5px] font-medium text-muted-foreground hover:bg-accent"
            >
              Filas inteligentes <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {(["todos", "whatsapp", "instagram", "webchat", "email"] as const).map((opcao) => {
          const ativo = canal === opcao;
          const quantidade =
            opcao === "todos" ? abertas.length : abertas.filter((c) => c.canal === opcao).length;
          return (
            <button
              key={opcao}
              type="button"
              aria-pressed={ativo}
              onClick={() => setCanal(opcao)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] transition-colors",
                ativo
                  ? "border-primary/50 bg-primary/10 font-medium text-primary"
                  : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              {opcao === "todos" ? "Todos os canais" : ROTULO_CANAL[opcao]}
              <span className="num text-[10.5px] opacity-70">{quantidade}</span>
            </button>
          );
        })}
      </div>

      <div className="grid min-h-0 gap-0 overflow-hidden rounded-lg border border-border bg-card lg:h-[calc(100vh-9.5rem)] lg:grid-cols-[300px_minmax(0,1fr)_300px]">
        <ColunaFilas
          estado={estado}
          agora={agora}
          filtro={filtro}
          aoMudarFiltro={setFiltro}
          busca={busca}
          aoMudarBusca={setBusca}
          contagem={contagem}
          visiveis={visiveis}
          ativaId={ativa?.id ?? null}
          aoSelecionar={setSelecionadaId}
        />

        <section className="flex min-h-0 flex-col border-b border-border lg:border-b-0 lg:border-r">
          {ativa ? (
            <ThreadConversa estado={estado} conversa={ativa} agora={agora} />
          ) : (
            <div className="flex flex-1 items-center justify-center p-4">
              <EmptyState
                icone={<Inbox className="size-6" />}
                titulo="Nenhuma conversa nesta visão"
                descricao="Ajuste o filtro ou limpe a busca para voltar ao inbox completo. Conversas resolvidas saem da fila e continuam no histórico do contato."
                acao={
                  <button
                    type="button"
                    onClick={() => {
                      setFiltro("todas");
                      setBusca("");
                    }}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Limpar filtros <Check className="size-3.5" />
                  </button>
                }
              />
            </div>
          )}
        </section>

        <aside className="flex min-h-0 flex-col overflow-y-auto">
          {ativa ? (
            <FichaViva estado={estado} conversa={ativa} agora={agora} />
          ) : (
            <div className="p-3">
              <EmptyState
                icone={<UserRound className="size-6" />}
                titulo="Ficha vazia"
                descricao="Selecione uma conversa para ver telefone, empresa, próximo passo e saúde do negócio."
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coluna 1 — filas, busca e lista
// ---------------------------------------------------------------------------

function ColunaFilas({
  estado,
  agora,
  filtro,
  aoMudarFiltro,
  busca,
  aoMudarBusca,
  contagem,
  visiveis,
  ativaId,
  aoSelecionar,
}: {
  estado: Estado;
  agora: string;
  filtro: FiltroId;
  aoMudarFiltro: (id: FiltroId) => void;
  busca: string;
  aoMudarBusca: (valor: string) => void;
  contagem: Record<FiltroId, number>;
  visiveis: Conversa[];
  ativaId: string | null;
  aoSelecionar: (id: string) => void;
}) {
  return (
    <aside className="flex min-h-0 flex-col border-b border-border lg:border-b-0 lg:border-r">
      <div className="space-y-1.5 border-b border-border bg-card px-2.5 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={busca}
            onChange={(evento) => aoMudarBusca(evento.target.value)}
            placeholder="Buscar por nome, empresa ou telefone"
            aria-label="Buscar conversa"
            className={cn(inputClasse, "h-7 py-1 pl-7 text-[12px]")}
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTROS.map((item) => {
            const ativo = filtro === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.dica}
                onClick={() => aoMudarFiltro(item.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium transition-colors",
                  ativo
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-accent",
                )}
              >
                {item.rotulo}
                <span className="num text-[10px] opacity-80">{contagem[item.id]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-h-[52vh] min-h-0 flex-1 overflow-y-auto lg:max-h-none">
        {visiveis.length === 0 && (
          <div className="p-2.5">
            <EmptyState
              icone={<MessageSquare className="size-5" />}
              titulo="Nenhuma conversa aqui"
              descricao="Esse filtro não tem conversas abertas agora. Volte para “Todas” ou limpe a busca para ver o inbox completo."
              acao={
                <button
                  type="button"
                  onClick={() => aoMudarBusca("")}
                  className="text-[12px] font-medium text-primary hover:underline"
                >
                  Limpar busca
                </button>
              }
            />
          </div>
        )}

        {visiveis.map((conversa) => {
          const pessoa = pessoaPorId(estado, conversa.pessoaId);
          const empresa = empresaPorId(estado, pessoa?.empresaId);
          const selecionada = conversa.id === ativaId;
          const espera = horasSemResposta(estado, conversa, agora);
          return (
            <button
              key={conversa.id}
              type="button"
              onClick={() => aoSelecionar(conversa.id)}
              aria-current={selecionada ? "true" : undefined}
              className={cn(
                "flex w-full items-start gap-2 border-b border-border px-2.5 py-2 text-left transition-colors",
                selecionada
                  ? "bg-primary/10"
                  : conversa.naoLidas > 0
                    ? "bg-secondary/50 hover:bg-accent/60"
                    : "hover:bg-accent/50",
              )}
            >
              <EntityAvatar
                nome={pessoa?.nome ?? "Contato"}
                tamanho="sm"
                tom={conversa.naoLidas > 0 ? "primary" : "neutral"}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <span
                    className={cn(
                      "truncate text-[12.5px]",
                      conversa.naoLidas > 0 ? "font-semibold" : "font-medium",
                    )}
                  >
                    {pessoa?.nome ?? "Contato sem nome"}
                  </span>
                  <span className="num shrink-0 text-[10.5px] text-muted-foreground">
                    {relativo(conversa.ultimaMensagemEm, agora)}
                  </span>
                </div>
                <p className="truncate text-[10.5px] text-muted-foreground">
                  {empresa?.nome ?? "Sem empresa"}
                </p>
                <div className="mt-0.5 flex items-center justify-between gap-1.5">
                  <span className="truncate text-[11.5px] text-muted-foreground">
                    {previaConversa(estado, conversa)}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <Badge tom={TOM_CANAL[conversa.canal]}>{ROTULO_CANAL[conversa.canal]}</Badge>
                    {conversa.naoLidas > 0 && (
                      <span className="num rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                        {conversa.naoLidas}
                      </span>
                    )}
                  </span>
                </div>
                {(conversa.status === "nova" || conversa.status === "adiada" || espera >= 2) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {conversa.status === "nova" && <Badge tom="warning">Nova</Badge>}
                    {conversa.status === "adiada" && <Badge tom="neutral">Adiada</Badge>}
                    {espera >= 2 && <Badge tom="danger">sem resposta {cronometro(espera)}</Badge>}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Coluna 2 — thread + composer
// ---------------------------------------------------------------------------

function ThreadConversa({
  estado,
  conversa,
  agora,
}: {
  estado: Estado;
  conversa: Conversa;
  agora: string;
}) {
  const pessoa = pessoaPorId(estado, conversa.pessoaId);
  const empresa = empresaPorId(estado, pessoa?.empresaId);
  const negocio = negocioPorId(estado, conversa.negocioId);
  const etapa = estado.etapas.find((e) => e.id === negocio?.etapaId);
  const saldo = franquia(estado);
  const usuario = usuarioAtual(estado);
  const admin = usuario.papel === "admin";

  const [modo, setModo] = useState<"texto" | "nota">("texto");
  const [texto, setTexto] = useState("");
  const [doCelular, setDoCelular] = useState(false);
  const [velocidades, setVelocidades] = useState<Record<string, number>>({});
  const [tocando, setTocando] = useState<string | null>(null);
  const campoRef = useRef<HTMLTextAreaElement | null>(null);
  const listaRef = useRef<HTMLDivElement | null>(null);

  const itens = useMemo<ItemThread[]>(() => {
    const mensagens: ItemThread[] = estado.mensagens
      .filter((m) => m.conversaId === conversa.id)
      .map((m) => ({ tipo: "mensagem", em: m.em, mensagem: m }));
    const notas: ItemThread[] = estado.notas
      .filter((n) => n.entidade === "conversa" && n.entidadeId === conversa.id)
      .map((n) => ({ tipo: "nota", em: n.em, nota: n }));
    return [...mensagens, ...notas].sort((a, b) => a.em.localeCompare(b.em));
  }, [estado.mensagens, estado.notas, conversa.id]);

  useEffect(() => {
    const lista = listaRef.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [conversa.id, itens.length]);

  // Troca de conversa: descarta rascunho e volta ao modo texto.
  useEffect(() => {
    setTexto("");
    setModo("texto");
    setDoCelular(false);
    campoRef.current?.focus({ preventScroll: true });
  }, [conversa.id]);

  const adiar = useCallback(() => {
    const resultado = adiarConversa(conversa.id, 4);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Conversa adiada por 4 horas");
  }, [conversa.id]);

  const resolver = useCallback(() => {
    const resultado = resolverConversa(conversa.id);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    toast.success("Conversa resolvida — saiu da fila de atendimento");
  }, [conversa.id]);

  const marcarLida = useCallback(() => {
    if (conversa.naoLidas === 0) {
      toast.info("Nenhuma mensagem não lida nesta conversa");
      return;
    }
    marcarConversaLida(conversa.id);
    toast.success("Conversa marcada como lida");
  }, [conversa.id, conversa.naoLidas]);

  const enviar = useCallback(() => {
    const bruto = texto.trim();
    if (!bruto) {
      toast.error(
        modo === "nota"
          ? "Escreva a nota interna antes de registrar."
          : "Escreva a mensagem antes de enviar.",
      );
      return;
    }
    const corpo = expandirAtalho(bruto);
    if (modo === "nota") {
      const resultado = registrarNota("conversa", conversa.id, corpo);
      if (!resultado.ok) {
        toast.error(resultado.erro);
        return;
      }
      setTexto("");
      toast.success("Nota interna registrada (visível somente à equipe)");
      return;
    }
    const resultado = enviarMensagem(conversa.id, corpo, doCelular ? { celular: true } : undefined);
    if (!resultado.ok) {
      toast.error(resultado.erro);
      return;
    }
    setTexto("");
    toast.success(doCelular ? "Mensagem enviada pelo celular" : "Mensagem enviada");
  }, [texto, modo, conversa.id, doCelular]);

  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      const alvo = evento.target as HTMLElement | null;
      const digitando =
        alvo?.tagName === "INPUT" ||
        alvo?.tagName === "TEXTAREA" ||
        alvo?.isContentEditable === true;
      if (digitando || evento.metaKey || evento.ctrlKey || evento.altKey) return;
      switch (evento.key.toLowerCase()) {
        case "r":
          evento.preventDefault();
          campoRef.current?.focus({ preventScroll: true });
          break;
        case "i":
          evento.preventDefault();
          setModo((atual) => (atual === "nota" ? "texto" : "nota"));
          campoRef.current?.focus({ preventScroll: true });
          break;
        case "h":
          evento.preventDefault();
          adiar();
          break;
        case "e":
          evento.preventDefault();
          resolver();
          break;
        default:
          break;
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [adiar, resolver]);

  const horasJanela = diferencaEmHoras(agora, conversa.janelaAte);
  const janelaAberta = conversa.janela !== "fechada" && horasJanela > 0;
  const tomJanela: TomBadge =
    conversa.janela === "fechada" || horasJanela <= 0
      ? "danger"
      : horasJanela < 12
        ? "warning"
        : "success";
  const textoJanela = janelaAberta
    ? `Fecha em ${cronometro(horasJanela)}`
    : `Expirada há ${cronometro(horasJanela)}`;

  const pedidoOptOut = estado.mensagens.some(
    (m) => m.conversaId === conversa.id && m.autor === "cliente" && pedidoDeOptOut(m.corpo),
  );
  const numero = estado.numeros.find((n) => n.id === conversa.canalId);
  const sla = slaConversa(estado, conversa, agora);

  return (
    <>
      <header className="space-y-2 border-b border-border bg-card px-3 py-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <EntityAvatar nome={pessoa?.nome ?? "Contato"} tom="primary" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate text-[13.5px] font-semibold tracking-tight">
                  {pessoa?.nome ?? "Contato sem nome"}
                </h2>
                <Badge tom={TOM_STATUS[conversa.status]}>{ROTULO_STATUS[conversa.status]}</Badge>
                {conversa.naoLidas > 0 && <Badge tom="danger">{conversa.naoLidas} não lidas</Badge>}
                {sla.alvoMin > 0 && (
                  <Badge
                    tom={
                      sla.aguardandoCliente
                        ? "neutral"
                        : sla.status === "violado"
                          ? "danger"
                          : sla.status === "em_risco"
                            ? "warning"
                            : "success"
                    }
                  >
                    <span
                      title={`Alvo de ${formatarMinutos(sla.alvoMin)} · ${formatarMinutos(
                        sla.decorridoMin,
                      )} de expediente decorridos`}
                    >
                      {sla.aguardandoCliente
                        ? "SLA pausado"
                        : sla.status === "violado"
                          ? "SLA estourado"
                          : `SLA ${formatarMinutos(sla.restanteMin)}`}
                    </span>
                  </Badge>
                )}
              </div>
              <p className="truncate text-[11.5px] text-muted-foreground">
                {empresa?.nome ?? "Sem empresa"} · {numero?.rotulo ?? ROTULO_CANAL[conversa.canal]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={adiar}
              title="Adiar por 4 horas (H)"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
            >
              <CalendarClock className="size-3.5" /> Adiar <kbd className="num opacity-70">H</kbd>
            </button>
            <button
              type="button"
              onClick={resolver}
              title="Resolver conversa (E)"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
            >
              <CheckCheck className="size-3.5" /> Resolver <kbd className="num opacity-70">E</kbd>
            </button>
            <button
              type="button"
              onClick={marcarLida}
              title="Marcar como lida"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] text-muted-foreground hover:bg-accent"
            >
              <Check className="size-3.5" /> Marcar como lida
            </button>
          </div>
        </div>

        {negocio ? (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded border border-border bg-secondary/60 px-2 py-1 text-[11.5px]">
            <Target className="size-3.5 shrink-0 text-primary" />
            <span className="min-w-0 truncate font-medium">{negocio.titulo}</span>
            <MoneyText
              centavos={negocio.valorCentavos}
              className="text-[11.5px] font-semibold text-primary"
            />
            {etapa && <span className="text-muted-foreground">· {etapa.nome}</span>}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 rounded border border-dashed border-border px-2 py-1 text-[11.5px] text-muted-foreground">
            <Target className="size-3.5" /> Sem negócio vinculado a esta conversa
          </div>
        )}

        <div className="grid gap-1.5 sm:grid-cols-2">
          <div className="rounded border border-border px-2 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                <Clock3 className="size-3" /> {ROTULO_JANELA[conversa.janela]}
              </span>
              <span className={cn("num text-[11.5px] font-semibold", COR_TOM[tomJanela])}>
                {textoJanela}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
              {janelaAberta
                ? "Responder dentro da janela evita custo por mensagem e mantém a conversa ativa."
                : "Janela encerrada: só um modelo aprovado reabre a conversa sem custo extra."}
            </p>
          </div>

          <div className="rounded border border-border px-2 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                <MessageSquare className="size-3" /> Franquia mensal
              </span>
              <span className="num text-[11.5px] font-semibold">
                {saldo.usadas.toLocaleString("pt-BR")} / {saldo.limite.toLocaleString("pt-BR")}
                <span className="ml-1 text-[10.5px] font-normal text-muted-foreground">
                  {saldo.pct}%
                </span>
              </span>
            </div>
            <div className="mt-1">
              <BarraProgresso
                pct={saldo.pct}
                tom={saldo.pct >= 90 ? "danger" : saldo.pct >= 70 ? "warning" : "primary"}
              />
            </div>
            <p className="mt-0.5 text-[10.5px] leading-snug text-muted-foreground">
              {Math.max(0, saldo.limite - saldo.usadas).toLocaleString("pt-BR")} mensagens restantes
              neste ciclo · envios pelo celular não consomem franquia.
            </p>
          </div>
        </div>
      </header>

      <div
        ref={listaRef}
        className="max-h-[58vh] min-h-0 flex-1 space-y-2 overflow-y-auto bg-background px-3 py-3 lg:max-h-none"
      >
        {itens.length === 0 && (
          <p className="py-6 text-center text-[12px] text-muted-foreground">
            Nenhuma mensagem nesta conversa ainda. Use o campo abaixo para iniciar o atendimento.
          </p>
        )}

        {itens.map((item, indice) => {
          const anterior = itens[indice - 1];
          const novoDia = !anterior || chaveDia(anterior.em) !== chaveDia(item.em);
          return (
            <div
              key={item.tipo === "mensagem" ? item.mensagem.id : item.nota.id}
              className="space-y-2"
            >
              {novoDia && (
                <div className="flex items-center gap-2 py-0.5">
                  <span className="h-px flex-1 bg-border" />
                  <span className="num text-[10px] uppercase tracking-wide text-muted-foreground">
                    {dataCurta(item.em)}
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              )}

              {item.tipo === "nota" ? (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-lg border border-internal/40 bg-internal px-2.5 py-1.5 text-[12px] leading-relaxed text-internal-foreground">
                    <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide">
                      <StickyNote className="size-3" />
                      Nota interna · Visível somente à equipe
                      <span className="num ml-auto opacity-80">{horaCurta(item.nota.em)}</span>
                    </div>
                    <p className="whitespace-pre-wrap">{item.nota.corpo}</p>
                  </div>
                </div>
              ) : (
                <BolhaMensagem
                  mensagem={item.mensagem}
                  nomeCliente={pessoa?.nome ?? "Cliente"}
                  velocidade={velocidades[item.mensagem.id] ?? 1}
                  aoMudarVelocidade={(valor) =>
                    setVelocidades((atual) => ({ ...atual, [item.mensagem.id]: valor }))
                  }
                  tocando={tocando === item.mensagem.id}
                  aoAlternarTocando={() =>
                    setTocando((atual) => (atual === item.mensagem.id ? null : item.mensagem.id))
                  }
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-border bg-card px-3 py-2">
        {pedidoOptOut && pessoa && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2 rounded border border-danger/40 bg-danger/10 px-2 py-1.5 text-[11.5px] text-danger">
            <ShieldAlert className="size-3.5 shrink-0" />
            <span className="min-w-0 flex-1">
              O cliente pediu para sair (SAIR/PARAR). Registre o opt-out para bloquear novos envios.
            </span>
            {admin ? (
              <button
                type="button"
                onClick={() => {
                  const resultado = registrarOptOut(pessoa.id);
                  if (!resultado.ok) {
                    toast.error(resultado.erro);
                    return;
                  }
                  toast.success("Opt-out registrado — consentimentos revogados");
                }}
                className="inline-flex h-6 items-center gap-1 rounded border border-danger/50 px-2 text-[11px] font-semibold hover:bg-danger/15"
              >
                <Ban className="size-3" /> Registrar opt-out
              </button>
            ) : (
              <span className="text-[10.5px] opacity-90">
                Apenas administradores registram opt-out.
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
          <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
            <button
              type="button"
              onClick={() => setModo("texto")}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded px-2 text-[11.5px] font-medium",
                modo === "texto"
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              <MessageSquare className="size-3" /> Texto
            </button>
            <button
              type="button"
              onClick={() => setModo("nota")}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded px-2 text-[11.5px] font-medium",
                modo === "nota"
                  ? "bg-internal text-internal-foreground"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              <StickyNote className="size-3" /> Nota interna
            </button>
          </div>
          <span className="num text-[10px] text-muted-foreground">
            R foca · I nota · H adiar · E resolver · Enter envia
          </span>
        </div>

        <textarea
          ref={campoRef}
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === "Enter" && !evento.shiftKey) {
              evento.preventDefault();
              enviar();
            }
          }}
          rows={3}
          aria-label={modo === "nota" ? "Nota interna da conversa" : "Mensagem para o cliente"}
          placeholder={
            modo === "nota"
              ? "Nota interna: o cliente não vê este texto…"
              : "Escreva a resposta… (use /preco, /pix ou /prazo)"
          }
          className={cn(
            inputClasse,
            "resize-none text-[12.5px] leading-relaxed",
            modo === "nota" && "border-internal/60 bg-internal/15",
          )}
        />

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {RESPOSTAS_RAPIDAS.map((resposta) => (
              <button
                key={resposta.atalho}
                type="button"
                title={resposta.texto}
                onClick={() => {
                  setModo("texto");
                  setTexto((atual) =>
                    atual.trim() ? `${atual.trim()} ${resposta.texto}` : resposta.texto,
                  );
                  campoRef.current?.focus();
                }}
                className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {resposta.atalho}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDoCelular((valor) => !valor)}
              title="Eco de celular: envia pelo aparelho e não consome franquia"
              className={cn(
                "rounded border px-1.5 py-0.5 text-[11px] font-medium",
                doCelular
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              [Celular]
            </button>
          </div>

          <button
            type="button"
            onClick={enviar}
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
          >
            {modo === "nota" ? <StickyNote className="size-3.5" /> : <Send className="size-3.5" />}
            {modo === "nota" ? "Registrar nota" : "Enviar"}
          </button>
        </div>
      </div>
    </>
  );
}

function BolhaMensagem({
  mensagem,
  nomeCliente,
  velocidade,
  aoMudarVelocidade,
  tocando,
  aoAlternarTocando,
}: {
  mensagem: Mensagem;
  nomeCliente: string;
  velocidade: number;
  aoMudarVelocidade: (valor: number) => void;
  tocando: boolean;
  aoAlternarTocando: () => void;
}) {
  if (mensagem.autor === "sistema") {
    return (
      <p className="py-1 text-center text-[11px] text-muted-foreground">
        {mensagem.corpo} · <span className="num">{horaCurta(mensagem.em)}</span>
      </p>
    );
  }

  const deCliente = mensagem.autor === "cliente";
  const audio = mensagem.audio;

  return (
    <div className={cn("flex", deCliente ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "max-w-[85%] rounded-lg border px-2.5 py-1.5 text-[12.5px] leading-relaxed",
          deCliente ? "border-border bg-card" : "border-primary/30 bg-primary/10",
        )}
      >
        <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
          <span className="font-semibold">
            {deCliente ? nomeCliente : mensagem.celular ? "Você · celular" : "Você"}
          </span>
          {mensagem.celular && <Badge tom="primary">[Celular]</Badge>}
          <span className="num">{horaCurta(mensagem.em)}</span>
        </div>

        {audio ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={aoAlternarTocando}
                aria-label={tocando ? "Pausar áudio simulado" : "Tocar áudio simulado"}
                className="inline-flex size-6 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-accent"
              >
                {tocando ? <Pause className="size-3" /> : <Play className="size-3" />}
              </button>
              <span className="relative flex h-1.5 w-20 items-center overflow-hidden rounded-full bg-border">
                <span
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: tocando ? "100%" : "35%" }}
                />
              </span>
              <span className="num text-[11px] text-muted-foreground">
                {formatarDuracao(audio.duracaoSeg)}
              </span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                player simulado
              </span>
            </div>

            <div className="flex items-center gap-1">
              {[1, 1.5, 2].map((valor) => (
                <button
                  key={valor}
                  type="button"
                  onClick={() => aoMudarVelocidade(valor)}
                  className={cn(
                    "num rounded border px-1.5 py-0.5 text-[10.5px] font-medium",
                    velocidade === valor
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-border text-muted-foreground hover:bg-accent",
                  )}
                >
                  {valor}x
                </button>
              ))}
            </div>

            {audio.status === "pronta" ? (
              <p className="rounded border border-dashed border-border bg-secondary/60 px-2 py-1 text-[11.5px] text-muted-foreground">
                <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-foreground">
                  Transcrição · demonstração
                </span>
                {audio.texto}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const resultado = transcreverAudio(mensagem.id);
                  if (!resultado.ok) {
                    toast.error(resultado.erro);
                    return;
                  }
                  toast.success("Áudio transcrito (demonstração)");
                }}
                className="inline-flex h-6 items-center gap-1 rounded border border-border px-2 text-[11px] font-medium text-muted-foreground hover:bg-accent"
              >
                <Mic className="size-3" /> Transcrever
              </button>
            )}
          </div>
        ) : (
          <p className="whitespace-pre-wrap">{mensagem.corpo}</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Coluna 3 — ficha viva
// ---------------------------------------------------------------------------

function FichaViva({
  estado,
  conversa,
  agora,
}: {
  estado: Estado;
  conversa: Conversa;
  agora: string;
}) {
  const pessoa = pessoaPorId(estado, conversa.pessoaId);
  const empresa = empresaPorId(estado, pessoa?.empresaId);
  const negocio = negocioPorId(estado, conversa.negocioId);
  const proxima = negocio ? proximaAtividade(estado, negocio.id) : undefined;
  const saude = negocio ? saudeNegocio(estado, negocio, agora) : undefined;
  const usuario = usuarioAtual(estado);
  const admin = usuario.papel === "admin";
  const optOutRegistrado = pessoa ? !pessoa.consentimento.whatsapp : false;

  return (
    <div className="divide-y divide-border">
      <section className="space-y-1.5 px-3 py-2.5">
        <SectionTitle>Pessoa</SectionTitle>
        <div className="flex items-center gap-2">
          <EntityAvatar nome={pessoa?.nome ?? "Contato"} tamanho="md" tom="primary" />
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold">{pessoa?.nome ?? "Sem contato"}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {pessoa?.cargo ?? "Cargo não informado"}
            </p>
          </div>
        </div>

        <dl className="space-y-1 pt-1 text-[11.5px]">
          <div className="flex items-center gap-1.5">
            <Phone className="size-3 shrink-0 text-muted-foreground" />
            <span className="num min-w-0 truncate">
              {pessoa?.telefone ? formatarTelefone(pessoa.telefone) : "Telefone não informado"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Mail className="size-3 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate">{pessoa?.email ?? "E-mail não informado"}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <UserRound className="size-3 shrink-0 text-muted-foreground" />
            <span className="min-w-0 truncate">
              {pessoa?.papeis.length ? pessoa.papeis.join(" · ") : "Sem papel no comitê"}
            </span>
          </div>
        </dl>
      </section>

      <section className="space-y-1.5 px-3 py-2.5">
        <SectionTitle>Empresa</SectionTitle>
        <div className="flex items-center gap-1.5">
          <Building2 className="size-3.5 shrink-0 text-muted-foreground" />
          <p className="min-w-0 truncate text-[12.5px] font-medium">
            {empresa?.nome ?? "Sem empresa vinculada"}
          </p>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {[
            empresa?.setor,
            empresa?.porte,
            [empresa?.cidade, empresa?.uf].filter(Boolean).join("/"),
          ]
            .filter(Boolean)
            .join(" · ") || "Sem dados cadastrais"}
        </p>
      </section>

      <section className="space-y-1.5 px-3 py-2.5">
        <SectionTitle>Próximo passo</SectionTitle>
        {negocio ? (
          proxima ? (
            <div className="space-y-1">
              <p className="flex items-start gap-1.5 text-[12px] font-medium">
                <CalendarClock className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="min-w-0">{proxima.titulo}</span>
              </p>
              <p className="num text-[11px] text-muted-foreground">
                {dataCurta(proxima.vencimento)} · {horaCurta(proxima.vencimento)} ·{" "}
                {proxima.vencimento < agora
                  ? `atrasada há ${relativo(proxima.vencimento, agora)}`
                  : `em ${relativo(agora, proxima.vencimento)}`}
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-1.5 rounded border border-danger/40 bg-danger/10 px-2 py-1.5 text-[11.5px] text-danger">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
              <span>
                Sem próxima atividade: agende o próximo passo antes de encerrar a conversa.
              </span>
            </div>
          )
        ) : (
          <p className="text-[11.5px] text-muted-foreground">
            Nenhum negócio vinculado — a conversa está solta no funil.
          </p>
        )}
      </section>

      <section className="space-y-1.5 px-3 py-2.5">
        <SectionTitle
          acao={
            saude ? (
              <span className="num text-[11px] text-muted-foreground">{saude.valor}/100</span>
            ) : null
          }
        >
          Saúde do negócio
        </SectionTitle>
        {negocio && saude ? (
          <>
            <HealthMeter valor={saude.valor} />
            <ul className="space-y-0.5 pt-1">
              {saude.parcelas.map((parcela) => (
                <li
                  key={parcela.rotulo}
                  className="flex items-baseline justify-between gap-2 text-[11px]"
                >
                  <span className="min-w-0 truncate text-muted-foreground">{parcela.rotulo}</span>
                  <span
                    className={cn(
                      "num shrink-0 font-semibold",
                      parcela.delta >= 0 ? "text-success" : "text-danger",
                    )}
                  >
                    {parcela.delta > 0 ? `+${parcela.delta}` : parcela.delta}
                  </span>
                </li>
              ))}
            </ul>
            <p className="pt-0.5 text-[10.5px] leading-snug text-muted-foreground">
              <MoneyText
                centavos={negocio.valorCentavos}
                className="font-semibold text-foreground"
              />{" "}
              em jogo · atualizado em {dataCurta(negocio.atualizadoEm)}
            </p>
          </>
        ) : (
          <p className="text-[11.5px] text-muted-foreground">
            A saúde é calculada por negócio: vincule a conversa a uma oportunidade para ver o
            semáforo.
          </p>
        )}
      </section>

      <section className="space-y-1.5 px-3 py-2.5">
        <SectionTitle>Ações</SectionTitle>
        <div className="grid gap-1.5">
          {pessoa?.telefone ? (
            <a
              href={`tel:${pessoa.telefone}`}
              className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-border text-[12px] font-medium text-muted-foreground hover:bg-accent"
            >
              <Phone className="size-3.5" /> Ligar
            </a>
          ) : (
            <span className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-dashed border-border text-[12px] text-muted-foreground">
              <Phone className="size-3.5" /> Sem telefone
            </span>
          )}

          <Link
            to="/pipeline"
            className="inline-flex h-7 items-center justify-center gap-1.5 rounded-md border border-border text-[12px] font-medium text-muted-foreground hover:bg-accent"
          >
            <Briefcase className="size-3.5" /> Abrir negócio
          </Link>

          {admin && pessoa && (
            <button
              type="button"
              disabled={optOutRegistrado}
              onClick={() => {
                const resultado = registrarOptOut(pessoa.id);
                if (!resultado.ok) {
                  toast.error(resultado.erro);
                  return;
                }
                toast.success("Opt-out registrado — consentimentos revogados");
              }}
              className={cn(
                "inline-flex h-7 items-center justify-center gap-1.5 rounded-md border px-2 text-[12px] font-medium",
                optOutRegistrado
                  ? "cursor-not-allowed border-border text-muted-foreground opacity-60"
                  : "border-danger/40 text-danger hover:bg-danger/10",
              )}
            >
              <Ban className="size-3.5" />
              {optOutRegistrado ? "Opt-out já registrado" : "Registrar opt-out"}
            </button>
          )}
        </div>
        <p className="text-[10.5px] leading-snug text-muted-foreground">
          Perfil atual: {usuario.nome} ({usuario.papel}). Consentimento de WhatsApp:{" "}
          {pessoa?.consentimento.whatsapp ? "ativo" : "revogado"}.
        </p>
      </section>
    </div>
  );
}
