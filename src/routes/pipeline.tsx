// Pipeline — funil comercial em três visões (Kanban com arraste real, Lista e Calendário).
// Toda mutação passa pelo store (moverNegocio, criarNegocio, fecharNegocio, ...).
import {
  Fragment,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
  type MouseEvent,
} from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  Check,
  Clock,
  KanbanSquare,
  List,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { RecordDrawer, type AlvoFicha } from "@/components/crm/record-drawer";
import {
  Badge,
  EmptyState,
  EntityAvatar,
  Field,
  MoneyText,
  PageHeader,
  SemaphoreDot,
  StatCard,
  inputClasse,
} from "@/components/crm/ui-bits";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  chaveDia,
  dataCurta,
  ehHoje,
  gradeDoMes,
  mesReferencia,
  moeda,
  moedaCompacta,
  somarDias,
} from "@/lib/crm/format";
import {
  diasParado,
  empresaPorId,
  metricas,
  proximaAtividade,
  semaforoNegocio,
} from "@/lib/crm/selectors";
import {
  atualizarGate,
  criarAtividade,
  criarNegocio,
  empurrarFechamento,
  fecharNegocio,
  moverNegocio,
  reabrirNegocio,
  useCrm,
  type Resultado,
} from "@/lib/crm/store";
import { ROTULO_GATE } from "@/lib/crm/funis";
import type { Etapa, Estado, ExigenciaGate, Negocio } from "@/lib/crm/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pipeline")({
  head: () => ({
    meta: [
      { title: "Pipeline · funil de vendas por etapa | Receita CRM" },
      {
        name: "description",
        content:
          "Kanban, lista e calendário do funil comercial: arraste negócios entre etapas, acompanhe WIP, rotting e somatórios em R$ no mesmo cockpit.",
      },
      { property: "og:title", content: "Pipeline · funil de vendas por etapa" },
      {
        property: "og:description",
        content:
          "Arraste negócios entre etapas, veja somatório por coluna, alertas de WIP e fechamentos previstos no calendário.",
      },
    ],
  }),
  component: Pipeline,
});

type Visao = "kanban" | "lista" | "calendario";
type CampoOrdenacao = "valor" | "fechamento" | "parado" | "titulo";
type Ordenacao = { campo: CampoOrdenacao; dir: 1 | -1 };

const VISOES: { id: Visao; rotulo: string; icone: typeof KanbanSquare }[] = [
  { id: "kanban", rotulo: "Kanban", icone: KanbanSquare },
  { id: "lista", rotulo: "Lista", icone: List },
  { id: "calendario", rotulo: "Calendário", icone: CalendarDays },
];

const COR_ETAPA: Record<Etapa["cor"], string> = {
  neutral: "bg-muted-foreground",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const TOM_STATUS: Record<
  Negocio["status"],
  { rotulo: string; tom: "neutral" | "primary" | "success" | "warning" | "danger" }
> = {
  aberto: { rotulo: "Aberto", tom: "primary" },
  ganho: { rotulo: "Ganho", tom: "success" },
  perdido: { rotulo: "Perdido", tom: "danger" },
  pausado: { rotulo: "Pausado", tom: "warning" },
};

const TOM_CHIP_CALENDARIO: Record<Negocio["status"], string> = {
  aberto: "border-primary/40 bg-primary/10",
  ganho: "border-success/50 bg-success/10",
  perdido: "border-danger/50 bg-danger/10",
  pausado: "border-warning/50 bg-warning/10",
};

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Converte texto digitado ("45.000,00", "45000", "R$ 1.200,50") em centavos. */
function paraCentavos(texto: string): number {
  const limpo = texto.replace(/[^\d.,]/g, "");
  if (!limpo) return 0;
  const normalizado = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  const valor = Number.parseFloat(normalizado);
  if (!Number.isFinite(valor)) return 0;
  return Math.round(valor * 100);
}

function deslocarMes(isoBase: string, delta: number): string {
  const base = new Date(isoBase);
  return new Date(base.getFullYear(), base.getMonth() + delta, 1, 12).toISOString();
}

function avisar(resultado: Resultado, sucesso: string): boolean {
  if (resultado.ok) {
    toast.success(sucesso);
    return true;
  }
  toast.error(resultado.erro);
  return false;
}

// ---------------------------------------------------------------------------
// Menu de ações por negócio (gaveta, fechamento, pausa, empurrar data)
// ---------------------------------------------------------------------------

function MenuNegocio({
  estado,
  negocio,
  agora,
  aoAbrir,
}: {
  estado: Estado;
  negocio: Negocio;
  agora: string;
  aoAbrir: (negocio: Negocio) => void;
}) {
  function marcar(status: "ganho" | "perdido" | "pausado", motivoPerdaId?: string) {
    const rotulo =
      status === "ganho"
        ? "Negócio ganho"
        : status === "perdido"
          ? "Negócio perdido"
          : "Negócio pausado";
    avisar(fecharNegocio(negocio.id, status, motivoPerdaId), rotulo);
  }

  function empurrar() {
    avisar(empurrarFechamento(negocio.id, 7), "Fechamento empurrado em 7 dias");
  }

  function agendarFollowUp() {
    avisar(
      criarAtividade({
        tipo: "tarefa",
        titulo: `Follow-up: ${negocio.titulo}`,
        entidade: "negocio",
        entidadeId: negocio.id,
        vencimento: somarDias(agora, 1),
      }),
      "Follow-up agendado para amanhã",
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Ações do negócio ${negocio.titulo}`}
          onClick={(evento) => evento.stopPropagation()}
          onKeyDown={(evento) => evento.stopPropagation()}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <MoreHorizontal className="size-3.5" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
          {negocio.titulo}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-[12px]" onSelect={() => marcar("ganho")}>
          <Check className="size-3.5 text-success" /> Marcar como ganho
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="text-[12px]">
            <X className="size-3.5 text-danger" /> Marcar como perdido
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-60">
            {estado.motivosPerda.map((motivo) => (
              <DropdownMenuItem
                key={motivo.id}
                className="text-[12px]"
                onSelect={() => marcar("perdido", motivo.id)}
              >
                {motivo.nome}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem className="text-[12px]" onSelect={() => marcar("pausado")}>
          <Clock className="size-3.5 text-warning" /> Pausar negócio
        </DropdownMenuItem>
        {negocio.status !== "aberto" && (
          <DropdownMenuItem
            className="text-[12px]"
            onSelect={() => avisar(reabrirNegocio(negocio.id), "Negócio reaberto")}
          >
            <RotateCcw className="size-3.5" /> Reabrir
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="text-[12px]" onSelect={empurrar}>
          <ArrowUpDown className="size-3.5" /> Empurrar data +7 dias
        </DropdownMenuItem>
        <DropdownMenuItem className="text-[12px]" onSelect={agendarFollowUp}>
          <CalendarDays className="size-3.5" /> Agendar follow-up
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-[12px]" onSelect={() => aoAbrir(negocio)}>
          Abrir ficha 360
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ---------------------------------------------------------------------------
// Cartão do Kanban
// ---------------------------------------------------------------------------

function CartaoNegocio({
  estado,
  negocio,
  agora,
  arrastando,
  aoAbrir,
  aoIniciarArraste,
  aoFinalizarArraste,
}: {
  estado: Estado;
  negocio: Negocio;
  agora: string;
  arrastando: boolean;
  aoAbrir: (negocio: Negocio) => void;
  aoIniciarArraste: (id: string) => void;
  aoFinalizarArraste: () => void;
}) {
  const empresa = empresaPorId(estado, negocio.empresaId);
  const dono = estado.usuarios.find((u) => u.id === negocio.donoId);
  const parado = diasParado(estado, negocio, agora);
  const semaforo = semaforoNegocio(estado, negocio, agora);
  const proxima = proximaAtividade(estado, negocio.id);
  const funilDoCartao = estado.etapas.find((e) => e.id === negocio.etapaId)?.funilId;

  function aoClicar(evento: MouseEvent<HTMLDivElement>) {
    const alvo = evento.target as HTMLElement;
    if (alvo.closest("select,button,input,a,[role='menu']")) return;
    aoAbrir(negocio);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      aria-label={`Abrir ficha do negócio ${negocio.titulo}`}
      onDragStart={(evento) => {
        evento.dataTransfer.setData("text/plain", negocio.id);
        evento.dataTransfer.effectAllowed = "move";
        aoIniciarArraste(negocio.id);
      }}
      onDragEnd={aoFinalizarArraste}
      onClick={aoClicar}
      onKeyDown={(evento) => {
        if (evento.target !== evento.currentTarget) return;
        if (evento.key === "Enter" || evento.key === " ") {
          evento.preventDefault();
          aoAbrir(negocio);
        }
      }}
      className={cn(
        "cursor-grab space-y-1.5 rounded-md border border-border bg-card px-2.5 py-2 text-left shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        arrastando && "opacity-50",
      )}
    >
      <div className="flex items-start gap-1.5">
        <SemaphoreDot estado={semaforo} className="mt-[5px]" />
        <p className="line-clamp-2 min-w-0 flex-1 text-[12.5px] font-medium leading-snug">
          {negocio.titulo}
        </p>
        <div
          onClick={(evento) => evento.stopPropagation()}
          onKeyDown={(evento) => evento.stopPropagation()}
        >
          <MenuNegocio estado={estado} negocio={negocio} agora={agora} aoAbrir={aoAbrir} />
        </div>
      </div>

      <p className="truncate text-[11px] text-muted-foreground">
        {empresa?.nome ?? "Sem empresa vinculada"}
      </p>

      <div className="flex items-center justify-between gap-2">
        <MoneyText centavos={negocio.valorCentavos} className="text-[12px] font-semibold" />
        <div className="flex items-center gap-1.5">
          {parado >= 7 ? (
            <span
              className="num rounded bg-danger/15 px-1 text-[10.5px] font-semibold text-danger"
              title={`${parado} dias sem interação`}
            >
              {parado}d parado
            </span>
          ) : (
            <span
              className="num text-[10.5px] text-muted-foreground"
              title={`${parado} dias desde a última interação`}
            >
              {parado}d
            </span>
          )}
          <EntityAvatar nome={dono?.nome ?? "Sem dono"} tamanho="sm" />
        </div>
      </div>

      {(negocio.empurroes > 0 ||
        negocio.status !== "aberto" ||
        proxima ||
        negocio.prioridade === "alta") && (
        <div className="flex flex-wrap items-center gap-1">
          {negocio.prioridade === "alta" && <Badge tom="danger">Prioridade alta</Badge>}
          {negocio.empurroes > 0 && <Badge tom="warning">Empurrado {negocio.empurroes}x</Badge>}
          {negocio.status !== "aberto" && (
            <Badge tom={TOM_STATUS[negocio.status].tom}>{TOM_STATUS[negocio.status].rotulo}</Badge>
          )}
          {proxima && (
            <span
              className="num text-[10.5px] text-muted-foreground"
              title={`Próxima atividade: ${proxima.titulo}`}
            >
              próx. {dataCurta(proxima.vencimento)}
            </span>
          )}
        </div>
      )}

      <select
        aria-label="Mover para etapa"
        value={negocio.etapaId}
        onClick={(evento) => evento.stopPropagation()}
        onKeyDown={(evento) => evento.stopPropagation()}
        onChange={(evento) => {
          const destino = estado.etapas.find((e) => e.id === evento.target.value);
          avisar(
            moverNegocio(negocio.id, evento.target.value),
            `“${negocio.titulo}” movido para ${destino?.nome ?? "nova etapa"}`,
          );
        }}
        className={cn(inputClasse, "px-1.5 py-0.5 text-[11px] text-muted-foreground")}
      >
        {estado.etapas
          .filter((etapa) => etapa.funilId === funilDoCartao)
          .map((etapa) => (
            <option key={etapa.id} value={etapa.id}>
              {etapa.nome}
              {etapa.gate ? " 🔒" : ""}
            </option>
          ))}
      </select>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gate da etapa
// ---------------------------------------------------------------------------

const EXIGENCIAS: ExigenciaGate[] = [
  "valor",
  "contato",
  "proposta_enviada",
  "proxima_atividade",
  "qualificado",
];

function MenuGate({ etapa }: { etapa: Etapa }) {
  const exige = etapa.gate?.exige ?? [];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={etapa.gate?.descricao ?? "Etapa sem requisitos de entrada"}
          className={cn(
            "mt-0.5 inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10.5px] font-medium",
            exige.length ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent",
          )}
        >
          <ShieldCheck className="size-3" />
          {exige.length ? `${exige.length} requisito${exige.length === 1 ? "" : "s"}` : "sem gate"}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel className="text-[10.5px] uppercase tracking-wider text-muted-foreground">
          Gate de entrada
        </DropdownMenuLabel>
        {EXIGENCIAS.map((exigencia) => (
          <DropdownMenuCheckboxItem
            key={exigencia}
            checked={exige.includes(exigencia)}
            onSelect={(evento) => evento.preventDefault()}
            onCheckedChange={(marcado) => {
              const proximo = marcado
                ? [...exige, exigencia]
                : exige.filter((item) => item !== exigencia);
              const resultado = atualizarGate(etapa.id, proximo);
              if (!resultado.ok) toast.error(resultado.erro);
            }}
            className="text-[12px]"
          >
            {ROTULO_GATE[exigencia]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

function Pipeline() {
  const estado = useCrm();
  const [agora] = useState(() => new Date().toISOString());
  const [visao, setVisao] = useState<Visao>("kanban");
  const [funilId, setFunilId] = useState(estado.funis[0]?.id ?? "fn-vendas");
  const [alvo, setAlvo] = useState<AlvoFicha | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);

  // Formulário de novo negócio
  const [titulo, setTitulo] = useState("");
  const [valorTexto, setValorTexto] = useState("");
  const [empresaId, setEmpresaId] = useState("");
  const [etapaId, setEtapaId] = useState("");

  // Arraste
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobreEtapa, setSobreEtapa] = useState<string | null>(null);

  // Lista
  const [ordenacao, setOrdenacao] = useState<Ordenacao>({ campo: "valor", dir: -1 });
  const [perdendoId, setPerdendoId] = useState<string | null>(null);
  const [motivoPerda, setMotivoPerda] = useState(estado.motivosPerda[0]?.id ?? "");

  // Calendário
  const [mesBase, setMesBase] = useState(agora);

  const etapasFunil = useMemo(
    () => estado.etapas.filter((e) => e.funilId === funilId),
    [estado.etapas, funilId],
  );
  const idsFunil = useMemo(() => new Set(etapasFunil.map((e) => e.id)), [etapasFunil]);
  const abertos = useMemo(
    () =>
      estado.negocios.filter(
        (n) => n.status === "aberto" && !n.excluidoEm && idsFunil.has(n.etapaId),
      ),
    [estado.negocios, idsFunil],
  );
  const todos = useMemo(
    () => estado.negocios.filter((n) => !n.excluidoEm && idsFunil.has(n.etapaId)),
    [estado.negocios, idsFunil],
  );
  const m = useMemo(() => metricas(estado, agora), [estado, agora]);
  const escopo = useMemo(() => {
    const doFunil = estado.negocios.filter((n) => !n.excluidoEm && idsFunil.has(n.etapaId));
    const ganhos = doFunil.filter((n) => n.status === "ganho");
    const perdidos = doFunil.filter((n) => n.status === "perdido");
    return {
      pipelineCentavos: abertos.reduce((acc, n) => acc + n.valorCentavos, 0),
      ganhosCentavos: ganhos.reduce((acc, n) => acc + n.valorCentavos, 0),
      ganhosQtd: ganhos.length,
      perdidosQtd: perdidos.length,
      esfriando: abertos.filter((n) => diasParado(estado, n, agora) >= 7).length,
    };
  }, [estado, abertos, idsFunil, agora]);
  const ticketMedio = abertos.length ? Math.round(escopo.pipelineCentavos / abertos.length) : 0;
  const empresas = useMemo(
    () =>
      estado.empresas
        .filter((e) => !e.excluidoEm)
        .slice()
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    [estado.empresas],
  );

  const abrirNegocio = (negocio: Negocio) => setAlvo({ tipo: "negocio", id: negocio.id });

  function ordenarPor(campo: CampoOrdenacao) {
    setOrdenacao((atual) =>
      atual.campo === campo
        ? { campo, dir: atual.dir === 1 ? -1 : 1 }
        : { campo, dir: campo === "titulo" ? 1 : -1 },
    );
  }

  const linhasLista = useMemo(() => {
    const fator = ordenacao.dir;
    return [...todos].sort((a, b) => {
      switch (ordenacao.campo) {
        case "valor":
          return (a.valorCentavos - b.valorCentavos) * fator;
        case "fechamento":
          return a.fechamentoPrevisto.localeCompare(b.fechamentoPrevisto) * fator;
        case "parado":
          return (diasParado(estado, a, agora) - diasParado(estado, b, agora)) * fator;
        default:
          return a.titulo.localeCompare(b.titulo, "pt-BR") * fator;
      }
    });
  }, [todos, estado, agora, ordenacao]);

  const dias = useMemo(() => gradeDoMes(mesBase), [mesBase]);
  const baseMes = useMemo(() => new Date(mesBase), [mesBase]);
  const negociosPorDia = useMemo(() => {
    const mapa = new Map<string, Negocio[]>();
    for (const negocio of todos) {
      const chave = chaveDia(negocio.fechamentoPrevisto);
      const lista = mapa.get(chave);
      if (lista) lista.push(negocio);
      else mapa.set(chave, [negocio]);
    }
    for (const lista of mapa.values()) {
      lista.sort((a, b) => b.valorCentavos - a.valorCentavos);
    }
    return mapa;
  }, [todos]);
  const negociosNoMes = useMemo(
    () =>
      todos.filter((negocio) => {
        const data = new Date(negocio.fechamentoPrevisto);
        return (
          data.getMonth() === baseMes.getMonth() && data.getFullYear() === baseMes.getFullYear()
        );
      }),
    [todos, baseMes],
  );

  function criar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const resultado = criarNegocio({
      titulo,
      valorCentavos: paraCentavos(valorTexto),
      ...(empresaId ? { empresaId } : {}),
      ...(etapaId ? { etapaId } : {}),
    });
    if (avisar(resultado, "Negócio criado no funil")) {
      setTitulo("");
      setValorTexto("");
      setEmpresaId("");
      setEtapaId("");
      setNovoAberto(false);
    }
  }

  function soltar(evento: DragEvent<HTMLElement>, etapa: Etapa) {
    evento.preventDefault();
    const id = evento.dataTransfer.getData("text/plain") || arrastando;
    setSobreEtapa(null);
    setArrastando(null);
    if (!id) return;
    const negocio = estado.negocios.find((n) => n.id === id);
    if (!negocio || negocio.etapaId === etapa.id) return;
    avisar(moverNegocio(id, etapa.id), `“${negocio.titulo}” movido para ${etapa.nome}`);
  }

  return (
    <div className="space-y-3">
      <PageHeader
        titulo="Pipeline"
        contador={abertos.length}
        descricao="Funil por etapa com somatório, WIP e rotting. Arraste os cartões (ou use o seletor de etapa) para avançar; clique para abrir a ficha 360."
        acoes={
          <>
            <div
              role="tablist"
              aria-label="Visão do pipeline"
              className="flex items-center gap-0.5 rounded-md border border-border p-0.5"
            >
              {VISOES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={visao === item.id}
                  onClick={() => setVisao(item.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-2 py-1 text-[12px] transition-colors",
                    visao === item.id
                      ? "bg-primary/15 font-semibold text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <item.icone className="size-3.5" />
                  {item.rotulo}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setNovoAberto((aberto) => !aberto)}
              className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="size-3.5" /> Novo negócio
            </button>
          </>
        }
      />

      <div role="tablist" aria-label="Funil ativo" className="flex flex-wrap items-stretch gap-1.5">
        {estado.funis
          .filter((funil) => funil.ativo)
          .map((funil) => {
            const ativo = funil.id === funilId;
            const quantidade = estado.negocios.filter(
              (n) =>
                !n.excluidoEm &&
                n.status === "aberto" &&
                estado.etapas.some((e) => e.id === n.etapaId && e.funilId === funil.id),
            ).length;
            return (
              <button
                key={funil.id}
                type="button"
                role="tab"
                aria-selected={ativo}
                onClick={() => {
                  setFunilId(funil.id);
                  setEtapaId("");
                }}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-left transition-colors",
                  ativo ? "border-primary/50 bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  {funil.nome}
                  <span className="num rounded bg-secondary px-1 text-[10.5px] text-muted-foreground">
                    {quantidade}
                  </span>
                </span>
                <span className="block text-[10.5px] text-muted-foreground">{funil.descricao}</span>
              </button>
            );
          })}
      </div>

      {novoAberto && (
        <form
          onSubmit={criar}
          className="space-y-2 rounded-lg border border-border bg-card px-3 py-3"
          aria-label="Novo negócio"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Novo negócio
          </p>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <Field rotulo="Título" dica="obrigatório">
              <input
                autoFocus
                value={titulo}
                onChange={(evento) => setTitulo(evento.target.value)}
                placeholder="Ex.: Implantação de frota — Alfa Logística"
                className={inputClasse}
              />
            </Field>
            <Field rotulo="Valor (R$)" dica={moeda(paraCentavos(valorTexto))}>
              <input
                value={valorTexto}
                onChange={(evento) => setValorTexto(evento.target.value)}
                inputMode="decimal"
                placeholder="45.000,00"
                className={cn(inputClasse, "num")}
              />
            </Field>
            <Field rotulo="Empresa">
              <select
                value={empresaId}
                onChange={(evento) => setEmpresaId(evento.target.value)}
                className={inputClasse}
              >
                <option value="">Sem empresa vinculada</option>
                {empresas.map((empresa) => (
                  <option key={empresa.id} value={empresa.id}>
                    {empresa.nome}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              rotulo="Etapa inicial"
              dica={`funil: ${estado.funis.find((f) => f.id === funilId)?.nome ?? "—"}`}
            >
              <select
                value={etapaId || (etapasFunil[0]?.id ?? "")}
                onChange={(evento) => setEtapaId(evento.target.value)}
                className={inputClasse}
              >
                {etapasFunil.map((etapa) => (
                  <option key={etapa.id} value={etapa.id}>
                    {etapa.nome}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              O dono será você (
              {estado.usuarios.find((u) => u.id === estado.usuarioAtualId)?.nome ?? "usuário atual"}
              ) · fechamento previsto em 14 dias.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNovoAberto(false)}
                className="rounded-md border border-border px-2.5 py-1.5 text-[12px] text-muted-foreground hover:bg-accent"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
              >
                Criar negócio
              </button>
            </div>
          </div>
        </form>
      )}

      <section
        aria-label="Métricas do pipeline"
        className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          rotulo="Pipeline aberto"
          valor={<MoneyText centavos={escopo.pipelineCentavos} />}
          detalhe={`${etapasFunil.length} etapas neste funil`}
        />
        <StatCard
          rotulo="Negócios abertos"
          valor={abertos.length}
          detalhe={`${m.conversao}% de conversão histórica`}
        />
        <StatCard
          rotulo="Ticket médio"
          valor={<MoneyText centavos={ticketMedio} />}
          detalhe="por negócio aberto"
        />
        <StatCard
          rotulo="Esfriando"
          valor={escopo.esfriando}
          detalhe="≥ 7 dias parados"
          destaque={escopo.esfriando > 0}
        />
        <StatCard
          rotulo="Ganhos do período"
          valor={<MoneyText centavos={escopo.ganhosCentavos} />}
          detalhe={`${escopo.ganhosQtd} ${escopo.ganhosQtd === 1 ? "ganho" : "ganhos"} · ${
            escopo.perdidosQtd
          } ${escopo.perdidosQtd === 1 ? "perda" : "perdas"}`}
        />
      </section>

      {visao === "kanban" && (
        <section aria-label="Funil em Kanban" className="space-y-2">
          {abertos.length === 0 ? (
            <EmptyState
              icone={<KanbanSquare className="size-6" />}
              titulo="Nenhum negócio aberto no funil"
              descricao="Crie o primeiro negócio para começar a acompanhar etapas, valores e próxima atividade."
              acao={
                <button
                  type="button"
                  onClick={() => setNovoAberto(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Plus className="size-3.5" /> Novo negócio
                </button>
              }
            />
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {etapasFunil.map((etapa) => {
                const cartoes = abertos
                  .filter((negocio) => negocio.etapaId === etapa.id)
                  .sort((a, b) => b.valorCentavos - a.valorCentavos);
                const soma = cartoes.reduce((acc, negocio) => acc + negocio.valorCentavos, 0);
                const estourouWip = etapa.wip !== undefined && cartoes.length > etapa.wip;
                const alvoArraste = sobreEtapa === etapa.id && arrastando !== null;
                return (
                  <section
                    key={etapa.id}
                    aria-label={`Etapa ${etapa.nome}`}
                    onDragOver={(evento) => {
                      evento.preventDefault();
                      evento.dataTransfer.dropEffect = "move";
                      if (sobreEtapa !== etapa.id) setSobreEtapa(etapa.id);
                    }}
                    onDragLeave={(evento) => {
                      const proximo = evento.relatedTarget as Node | null;
                      if (!evento.currentTarget.contains(proximo)) setSobreEtapa(null);
                    }}
                    onDrop={(evento) => soltar(evento, etapa)}
                    className={cn(
                      "flex w-[262px] shrink-0 flex-col rounded-lg border bg-card/40 transition-colors",
                      alvoArraste ? "border-primary ring-2 ring-primary/40" : "border-border",
                    )}
                  >
                    <header className="flex items-start justify-between gap-2 border-b border-border px-2.5 py-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-[12px] font-semibold">
                          <span
                            className={cn("size-1.5 shrink-0 rounded-full", COR_ETAPA[etapa.cor])}
                          />
                          <span className="truncate">{etapa.nome}</span>
                          <span className="num text-[10.5px] font-normal text-muted-foreground">
                            {cartoes.length}
                          </span>
                        </p>
                        <MoneyText
                          centavos={soma}
                          compacto
                          className="text-[11px] text-muted-foreground"
                        />
                        <MenuGate etapa={etapa} />
                      </div>
                      {estourouWip && (
                        <span title={`WIP estourado: ${cartoes.length} de ${etapa.wip}`}>
                          <Badge tom="warning">
                            WIP {cartoes.length}/{etapa.wip}
                          </Badge>
                        </span>
                      )}
                    </header>
                    <div className="flex max-h-[calc(100vh-21rem)] min-h-[110px] flex-col gap-1.5 overflow-y-auto p-1.5">
                      {cartoes.map((negocio) => (
                        <CartaoNegocio
                          key={negocio.id}
                          estado={estado}
                          negocio={negocio}
                          agora={agora}
                          arrastando={arrastando === negocio.id}
                          aoAbrir={abrirNegocio}
                          aoIniciarArraste={setArrastando}
                          aoFinalizarArraste={() => {
                            setArrastando(null);
                            setSobreEtapa(null);
                          }}
                        />
                      ))}
                      {cartoes.length === 0 && (
                        <p className="rounded border border-dashed border-border px-2 py-4 text-center text-[11px] text-muted-foreground">
                          {arrastando ? "Solte aqui para mover" : "Arraste um negócio para cá"}
                        </p>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground">
            Fora do funil:{" "}
            <span className="num">
              {todos.filter((n) => n.status === "pausado").length} pausados
            </span>{" "}
            ·{" "}
            <span className="num">
              {escopo.ganhosQtd} {escopo.ganhosQtd === 1 ? "ganho" : "ganhos"}
            </span>{" "}
            ·{" "}
            <span className="num">
              {escopo.perdidosQtd} {escopo.perdidosQtd === 1 ? "perdido" : "perdidos"}
            </span>{" "}
            — abra a visão Lista para tratá-los.
          </p>
        </section>
      )}

      {visao === "lista" && (
        <section aria-label="Negócios em lista" className="space-y-2">
          {todos.length === 0 ? (
            <EmptyState
              icone={<List className="size-6" />}
              titulo="Nenhum negócio cadastrado"
              descricao="A lista mostra valor, dono, próxima atividade e fechamento previsto. Comece criando um negócio."
              acao={
                <button
                  type="button"
                  onClick={() => setNovoAberto(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Plus className="size-3.5" /> Novo negócio
                </button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border bg-card">
              <table className="w-full min-w-[920px] border-collapse text-[12px]">
                <thead className="bg-secondary/60 text-muted-foreground">
                  <tr>
                    <th
                      scope="col"
                      className="px-2.5 py-1.5 text-left text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor("titulo")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Negócio
                        {ordenacao.campo === "titulo" ? (
                          ordenacao.dir === 1 ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="px-2.5 py-1.5 text-left text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      Etapa
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        ordenacao.campo === "valor"
                          ? ordenacao.dir === 1
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="px-2.5 py-1.5 text-right text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor("valor")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Valor
                        {ordenacao.campo === "valor" ? (
                          ordenacao.dir === 1 ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="px-2.5 py-1.5 text-left text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      Dono
                    </th>
                    <th
                      scope="col"
                      className="px-2.5 py-1.5 text-left text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      Próxima
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        ordenacao.campo === "parado"
                          ? ordenacao.dir === 1
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="px-2.5 py-1.5 text-right text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor("parado")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Parado
                        {ordenacao.campo === "parado" ? (
                          ordenacao.dir === 1 ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th
                      scope="col"
                      aria-sort={
                        ordenacao.campo === "fechamento"
                          ? ordenacao.dir === 1
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="px-2.5 py-1.5 text-left text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      <button
                        type="button"
                        onClick={() => ordenarPor("fechamento")}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Fechamento
                        {ordenacao.campo === "fechamento" ? (
                          ordenacao.dir === 1 ? (
                            <ArrowUp className="size-3" />
                          ) : (
                            <ArrowDown className="size-3" />
                          )
                        ) : (
                          <ArrowUpDown className="size-3 opacity-50" />
                        )}
                      </button>
                    </th>
                    <th
                      scope="col"
                      className="px-2.5 py-1.5 text-right text-[10.5px] font-medium uppercase tracking-wider"
                    >
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {linhasLista.map((negocio) => {
                    const empresa = empresaPorId(estado, negocio.empresaId);
                    const dono = estado.usuarios.find((u) => u.id === negocio.donoId);
                    const parado = diasParado(estado, negocio, agora);
                    const semaforo = semaforoNegocio(estado, negocio, agora);
                    const proxima = proximaAtividade(estado, negocio.id);
                    const tom = TOM_STATUS[negocio.status];
                    return (
                      <Fragment key={negocio.id}>
                        <tr className="border-t border-border hover:bg-accent/40">
                          <td className="max-w-[260px] px-2.5 py-1.5">
                            <button
                              type="button"
                              onClick={() => abrirNegocio(negocio)}
                              className="block max-w-full truncate text-left text-[12.5px] font-medium hover:text-primary"
                            >
                              {negocio.titulo}
                            </button>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {empresa?.nome ?? "Sem empresa"} · {negocio.origem}
                            </p>
                          </td>
                          <td className="px-2.5 py-1.5">
                            <select
                              aria-label={`Mover ${negocio.titulo} para etapa`}
                              value={negocio.etapaId}
                              onChange={(evento) => {
                                const destino = estado.etapas.find(
                                  (e) => e.id === evento.target.value,
                                );
                                avisar(
                                  moverNegocio(negocio.id, evento.target.value),
                                  `“${negocio.titulo}” movido para ${destino?.nome ?? "nova etapa"}`,
                                );
                              }}
                              className={cn(inputClasse, "max-w-[150px] px-1.5 py-0.5 text-[11px]")}
                            >
                              {etapasFunil.map((etapa) => (
                                <option key={etapa.id} value={etapa.id}>
                                  {etapa.nome}
                                  {etapa.gate ? " 🔒" : ""}
                                </option>
                              ))}
                            </select>
                            <span className="ml-1">
                              <Badge tom={tom.tom}>{tom.rotulo}</Badge>
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
                            <MoneyText centavos={negocio.valorCentavos} className="font-semibold" />
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5">
                            <span className="flex items-center gap-1.5">
                              <EntityAvatar nome={dono?.nome ?? "Sem dono"} tamanho="sm" />
                              <span className="max-w-[110px] truncate text-[11.5px] text-muted-foreground">
                                {dono?.nome.split(" ")[0] ?? "—"}
                              </span>
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5">
                            <span className="flex items-center gap-1.5">
                              <SemaphoreDot estado={semaforo} />
                              {proxima ? (
                                <span
                                  className="num text-[11.5px]"
                                  title={`${proxima.titulo} · ${proxima.tipo}`}
                                >
                                  {dataCurta(proxima.vencimento)}
                                </span>
                              ) : (
                                <span className="text-[11px] text-danger">sem atividade</span>
                              )}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
                            <span
                              className={cn(
                                "num text-[11.5px]",
                                parado >= 7 ? "font-semibold text-danger" : "text-muted-foreground",
                              )}
                              title={`${parado} dias sem interação`}
                            >
                              {parado}d
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5">
                            <span className="num text-[11.5px]" title={negocio.fechamentoPrevisto}>
                              {dataCurta(negocio.fechamentoPrevisto)}
                            </span>
                            {negocio.empurroes > 0 && (
                              <span className="ml-1">
                                <Badge tom="warning">{negocio.empurroes}x</Badge>
                              </span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                aria-label={`Marcar ${negocio.titulo} como ganho`}
                                title="Marcar como ganho"
                                onClick={() =>
                                  avisar(fecharNegocio(negocio.id, "ganho"), "Negócio ganho")
                                }
                                className="inline-flex size-6 items-center justify-center rounded border border-border text-success hover:bg-success/15"
                              >
                                <Check className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Marcar ${negocio.titulo} como perdido`}
                                title="Marcar como perdido"
                                aria-expanded={perdendoId === negocio.id}
                                onClick={() =>
                                  setPerdendoId(perdendoId === negocio.id ? null : negocio.id)
                                }
                                className="inline-flex size-6 items-center justify-center rounded border border-border text-danger hover:bg-danger/15"
                              >
                                <X className="size-3.5" />
                              </button>
                              <MenuNegocio
                                estado={estado}
                                negocio={negocio}
                                agora={agora}
                                aoAbrir={abrirNegocio}
                              />
                            </div>
                          </td>
                        </tr>
                        {perdendoId === negocio.id && (
                          <tr className="border-t border-border bg-secondary/40">
                            <td colSpan={8} className="px-2.5 py-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11.5px] text-muted-foreground">
                                  Motivo da perda de “{negocio.titulo}”:
                                </span>
                                <select
                                  aria-label="Motivo da perda"
                                  value={motivoPerda}
                                  onChange={(evento) => setMotivoPerda(evento.target.value)}
                                  className={cn(
                                    inputClasse,
                                    "max-w-[240px] px-1.5 py-0.5 text-[11.5px]",
                                  )}
                                >
                                  {estado.motivosPerda.map((motivo) => (
                                    <option key={motivo.id} value={motivo.id}>
                                      {motivo.nome}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      avisar(
                                        fecharNegocio(
                                          negocio.id,
                                          "perdido",
                                          motivoPerda || undefined,
                                        ),
                                        "Negócio marcado como perdido",
                                      )
                                    ) {
                                      setPerdendoId(null);
                                    }
                                  }}
                                  className="rounded-md bg-danger px-2 py-1 text-[11.5px] font-semibold text-danger-foreground hover:opacity-90"
                                >
                                  Confirmar perda
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPerdendoId(null)}
                                  className="rounded-md border border-border px-2 py-1 text-[11.5px] text-muted-foreground hover:bg-accent"
                                >
                                  Cancelar
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {visao === "calendario" && (
        <section aria-label="Calendário de fechamentos" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMesBase((atual) => deslocarMes(atual, -1))}
                aria-label="Mês anterior"
                className="inline-flex size-7 items-center justify-center rounded border border-border text-muted-foreground hover:bg-accent"
              >
                ‹
              </button>
              <p className="min-w-[150px] text-center text-[12.5px] font-semibold capitalize">
                {mesReferencia(mesBase)}
              </p>
              <button
                type="button"
                onClick={() => setMesBase((atual) => deslocarMes(atual, 1))}
                aria-label="Próximo mês"
                className="inline-flex size-7 items-center justify-center rounded border border-border text-muted-foreground hover:bg-accent"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setMesBase(agora)}
                className="rounded border border-border px-2 py-1 text-[11.5px] text-muted-foreground hover:bg-accent"
              >
                Hoje
              </button>
            </div>
            <p className="num text-[11.5px] text-muted-foreground">
              {negociosNoMes.length} fechamentos previstos ·{" "}
              <MoneyText
                centavos={negociosNoMes.reduce((acc, negocio) => acc + negocio.valorCentavos, 0)}
                compacto
              />
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/60">
              {DIAS_SEMANA.map((dia) => (
                <div
                  key={dia}
                  className="px-1.5 py-1 text-center text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground"
                >
                  {dia}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {dias.map((dia) => {
                const data = new Date(dia);
                const doMes =
                  data.getMonth() === baseMes.getMonth() &&
                  data.getFullYear() === baseMes.getFullYear();
                const hoje = ehHoje(dia, agora);
                const lista = negociosPorDia.get(chaveDia(dia)) ?? [];
                const soma = lista.reduce((acc, negocio) => acc + negocio.valorCentavos, 0);
                return (
                  <div
                    key={dia}
                    className={cn(
                      "min-h-[96px] space-y-1 border-b border-r border-border p-1 [&:nth-child(7n)]:border-r-0",
                      !doMes && "bg-secondary/30",
                      hoje && "bg-primary/5",
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "num text-[11px]",
                          !doMes && "text-muted-foreground/60",
                          hoje &&
                            "inline-flex size-5 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground",
                        )}
                      >
                        {data.getDate()}
                      </span>
                      {soma > 0 && (
                        <MoneyText
                          centavos={soma}
                          compacto
                          className="text-[10px] text-muted-foreground"
                        />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      {lista.slice(0, 3).map((negocio) => (
                        <button
                          key={negocio.id}
                          type="button"
                          onClick={() => abrirNegocio(negocio)}
                          title={`${negocio.titulo} · ${TOM_STATUS[negocio.status].rotulo}`}
                          className={cn(
                            "block w-full truncate rounded border px-1 py-0.5 text-left text-[10.5px] hover:border-primary",
                            TOM_CHIP_CALENDARIO[negocio.status],
                          )}
                        >
                          <span className="block truncate">{negocio.titulo}</span>
                          <span className="num ml-1 text-muted-foreground">
                            {moedaCompacta(negocio.valorCentavos)}
                          </span>
                        </button>
                      ))}
                      {lista.length > 3 && (
                        <p className="num px-1 text-[10px] text-muted-foreground">
                          +{lista.length - 3} negócios
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {negociosNoMes.length === 0 && (
            <EmptyState
              icone={<CalendarDays className="size-6" />}
              titulo={`Nenhum fechamento previsto em ${mesReferencia(mesBase)}`}
              descricao="Empurre datas, crie um negócio ou navegue para outro mês para ver a previsão do funil."
              acao={
                <button
                  type="button"
                  onClick={() => setNovoAberto(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-90"
                >
                  <Plus className="size-3.5" /> Novo negócio
                </button>
              }
            />
          )}
        </section>
      )}

      <RecordDrawer alvo={alvo} aoFechar={() => setAlvo(null)} />
    </div>
  );
}
