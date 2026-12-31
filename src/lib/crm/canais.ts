// Canais, expediente e SLA de atendimento (Etapa 2 — F13).
// Funções puras: nada aqui persiste nem conhece a UI (PRD §5 / ADR-08).
import type {
  CanalConversa,
  Conversa,
  Estado,
  Mensagem,
  NumeroCanal,
  Operacao,
  Turno,
} from "./types";

export const ROTULO_CANAL_CONVERSA: Record<CanalConversa, string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  webchat: "Webchat",
  email: "E-mail",
};

/**
 * O Brasil não observa horário de verão desde 2019: America/Sao_Paulo é UTC-3
 * fixo. Isso permite aritmética de expediente sem biblioteca de fusos.
 */
const OFFSET_SP_MS = -3 * 3_600_000;

const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] as const;

export function nomeDoDia(dia: number): string {
  return DIAS[dia] ?? "dom";
}

function minutosDoHorario(horario: string): number {
  const [h, m] = horario.split(":");
  return Number(h ?? 0) * 60 + Number(m ?? 0);
}

function localMs(iso: string): number {
  return new Date(iso).getTime() + OFFSET_SP_MS;
}

function chaveLocal(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate(),
  ).padStart(2, "0")}`;
}

/** Minutos desde a meia-noite local de São Paulo. */
function minutosLocais(ms: number): number {
  const d = new Date(ms);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function diaLocal(ms: number): number {
  return new Date(ms).getUTCDay();
}

/** Minutos de expediente entre dois instantes, respeitando turnos e feriados. */
export function minutosUteis(deIso: string, ateIso: string, operacao: Operacao): number {
  const de = localMs(deIso);
  const ate = localMs(ateIso);
  if (!Number.isFinite(de) || !Number.isFinite(ate) || ate <= de) return 0;

  const feriados = new Set(operacao.feriados.map((f) => f.data));
  const porDia = new Map<number, Turno[]>();
  for (const turno of operacao.turnos) {
    porDia.set(turno.dia, [...(porDia.get(turno.dia) ?? []), turno]);
  }

  let total = 0;
  const inicioDia = Math.floor(de / 86_400_000) * 86_400_000;
  const fimDia = Math.floor(ate / 86_400_000) * 86_400_000;
  // Guarda de sanidade: 120 dias é o máximo que uma janela de SLA pode varrer.
  const dias = Math.min(120, Math.round((fimDia - inicioDia) / 86_400_000));

  for (let indice = 0; indice <= dias; indice += 1) {
    const base = inicioDia + indice * 86_400_000;
    if (feriados.has(chaveLocal(base))) continue;
    const turnos = porDia.get(diaLocal(base));
    if (!turnos) continue;
    for (const turno of turnos) {
      const inicioTurno = base + minutosDoHorario(turno.inicio) * 60_000;
      const fimTurno = base + minutosDoHorario(turno.fim) * 60_000;
      const inicio = Math.max(de, inicioTurno);
      const fim = Math.min(ate, fimTurno);
      if (fim > inicio) total += (fim - inicio) / 60_000;
    }
  }
  return Math.round(total);
}

export function dentroDoExpediente(agoraIso: string, operacao: Operacao): boolean {
  const ms = localMs(agoraIso);
  const chave = chaveLocal(ms);
  if (operacao.feriados.some((f) => f.data === chave)) return false;
  const minuto = minutosLocais(ms);
  return operacao.turnos
    .filter((t) => t.dia === diaLocal(ms))
    .some((t) => minuto >= minutosDoHorario(t.inicio) && minuto < minutosDoHorario(t.fim));
}

/** Próximo instante em que o expediente abre (para "responder a partir de"). */
export function proximaAbertura(agoraIso: string, operacao: Operacao): string | null {
  const feriados = new Set(operacao.feriados.map((f) => f.data));
  const inicioDia = Math.floor(localMs(agoraIso) / 86_400_000) * 86_400_000;
  for (let indice = 0; indice <= 14; indice += 1) {
    const base = inicioDia + indice * 86_400_000;
    if (feriados.has(chaveLocal(base))) continue;
    const turnos = operacao.turnos
      .filter((t) => t.dia === diaLocal(base))
      .sort((a, b) => minutosDoHorario(a.inicio) - minutosDoHorario(b.inicio));
    for (const turno of turnos) {
      const inicioTurno = base + minutosDoHorario(turno.inicio) * 60_000;
      if (inicioTurno > localMs(agoraIso)) {
        return new Date(inicioTurno - OFFSET_SP_MS).toISOString();
      }
    }
  }
  return null;
}

export type StatusSla = "ok" | "em_risco" | "violado";

export interface SlaConversa {
  alvoMin: number;
  decorridoMin: number;
  restanteMin: number;
  pct: number;
  status: StatusSla;
  aguardandoCliente: boolean;
}

const SLA_FOLGA: SlaConversa = {
  alvoMin: 0,
  decorridoMin: 0,
  restanteMin: 0,
  pct: 0,
  status: "ok",
  aguardandoCliente: false,
};

function ultimaMensagem(estado: Estado, conversaId: string): Mensagem | undefined {
  return estado.mensagens
    .filter((m) => m.conversaId === conversaId)
    .sort((a, b) => a.em.localeCompare(b.em))
    .at(-1);
}

/** Relógio de SLA da conversa: corre só enquanto a bola está com a equipe. */
export function slaConversa(estado: Estado, conversa: Conversa, agoraIso: string): SlaConversa {
  const operacao = estado.operacao;
  const ultima = ultimaMensagem(estado, conversa.id);
  const primeiraResposta = !estado.mensagens.some(
    (m) => m.conversaId === conversa.id && m.autor === "usuario",
  );
  const alvoMin = primeiraResposta
    ? operacao.slaPrimeiraRespostaMin
    : operacao.slaProximaRespostaMin;

  if (
    conversa.status === "resolvida" ||
    conversa.status === "adiada" ||
    ultima?.autor === "usuario"
  ) {
    return { ...SLA_FOLGA, alvoMin, aguardandoCliente: ultima?.autor === "usuario" };
  }

  const desde = ultima?.em ?? conversa.ultimaMensagemEm;
  const decorridoMin = minutosUteis(desde, agoraIso, operacao);
  const restanteMin = alvoMin - decorridoMin;
  const pct = alvoMin > 0 ? Math.min(140, Math.round((decorridoMin / alvoMin) * 100)) : 0;
  const status: StatusSla = restanteMin <= 0 ? "violado" : pct >= 75 ? "em_risco" : "ok";
  return { alvoMin, decorridoMin, restanteMin, pct, status, aguardandoCliente: false };
}

export function numeroDaConversa(estado: Estado, conversa: Conversa): NumeroCanal | undefined {
  return conversa.canalId ? estado.numeros.find((n) => n.id === conversa.canalId) : undefined;
}

export function franquiaDoNumero(numero: NumeroCanal): number {
  return numero.franquiaMensal
    ? Math.min(100, Math.round((numero.mensagensUsadas / numero.franquiaMensal) * 100))
    : 0;
}

export function resumoSlA(
  estado: Estado,
  agoraIso: string,
): {
  violadas: number;
  emRisco: number;
  mediaMin: number;
} {
  const abertas = estado.conversas.filter((c) => !c.excluidoEm && c.status !== "resolvida");
  const avaliadas = abertas.map((c) => slaConversa(estado, c, agoraIso));
  const comRelogio = avaliadas.filter((s) => !s.aguardandoCliente && s.alvoMin > 0);
  const media = comRelogio.length
    ? Math.round(comRelogio.reduce((acc, s) => acc + s.decorridoMin, 0) / comRelogio.length)
    : 0;
  return {
    violadas: avaliadas.filter((s) => s.status === "violado").length,
    emRisco: avaliadas.filter((s) => s.status === "em_risco").length,
    mediaMin: media,
  };
}

export function formatarMinutos(minutos: number): string {
  const abs = Math.abs(minutos);
  if (abs < 60) return `${Math.round(abs)} min`;
  const horas = Math.floor(abs / 60);
  const resto = Math.round(abs % 60);
  if (horas < 24) return resto ? `${horas}h${String(resto).padStart(2, "0")}` : `${horas}h`;
  const dias = Math.floor(horas / 24);
  return `${dias}d ${horas % 24}h`;
}
