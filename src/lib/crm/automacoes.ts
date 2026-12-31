// Motor de automação visual (Etapa 2 — F14): gatilho → condições → ações.
// Camada 3 da pilha de precedência (ADR-04): só roda sobre registro já válido.
import type {
  AcaoAutomacao,
  Automacao,
  CampoCondicao,
  CondicaoAutomacao,
  Estado,
  GatilhoAutomacao,
  Negocio,
  TipoAcaoAutomacao,
} from "./types";
import { diasParado, proximaAtividade } from "./selectors";
import { pendenciasGate } from "./funis";

/** Anti-loop: nenhum encadeamento de automações passa de 3 saltos. */
export const MAX_PROFUNDIDADE = 3;

export const ROTULO_GATILHO: Record<GatilhoAutomacao, string> = {
  negocio_criado: "Quando um negócio é criado",
  etapa_movida: "Quando um negócio muda de etapa",
  mensagem_recebida: "Quando chega mensagem do cliente",
  atividade_vencida: "Quando uma atividade vence",
  proposta_visualizada: "Quando a proposta é visualizada",
};

export const ROTULO_CAMPO: Record<CampoCondicao, string> = {
  valor_min: "valor mínimo (R$)",
  etapa: "etapa atual",
  origem: "origem contém",
  canal: "canal da conversa",
  dias_parado: "dias parado (mínimo)",
  sem_proxima_atividade: "sem próxima atividade",
};

export const ROTULO_ACAO: Record<TipoAcaoAutomacao, string> = {
  criar_atividade: "Criar atividade",
  mover_etapa: "Mover para etapa",
  notificar: "Notificar responsável",
  registrar_nota: "Registrar nota interna",
  definir_prioridade: "Definir prioridade",
};

function numero(valor: string): number {
  const limpo = valor.replace(/[^\d,.-]/g, "").replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
}

export function condicaoCombinada(
  estado: Estado,
  negocio: Negocio,
  condicao: CondicaoAutomacao,
  agoraIso: string,
): boolean {
  switch (condicao.campo) {
    case "valor_min":
      return negocio.valorCentavos >= Math.round(numero(condicao.valor) * 100);
    case "etapa":
      return negocio.etapaId === condicao.valor;
    case "origem":
      return negocio.origem.toLowerCase().includes(condicao.valor.trim().toLowerCase());
    case "canal": {
      const conversa = estado.conversas.find((c) => c.negocioId === negocio.id && !c.excluidoEm);
      return conversa ? conversa.canal === condicao.valor : false;
    }
    case "dias_parado":
      return diasParado(estado, negocio, agoraIso) >= numero(condicao.valor);
    case "sem_proxima_atividade":
      return !proximaAtividade(estado, negocio.id);
    default:
      return true;
  }
}

export function combinaAutomacao(
  estado: Estado,
  negocio: Negocio,
  automacao: Automacao,
  agoraIso: string,
): boolean {
  if (negocio.excluidoEm) return false;
  if (automacao.gatilho === "proposta_visualizada") {
    const visualizada = estado.propostas.some(
      (p) => p.negocioId === negocio.id && p.status === "visualizada",
    );
    if (!visualizada) return false;
  }
  if (automacao.gatilho === "mensagem_recebida") {
    const conversa = estado.conversas.find((c) => c.negocioId === negocio.id);
    if (!conversa) return false;
  }
  return automacao.condicoes.every((condicao) =>
    condicaoCombinada(estado, negocio, condicao, agoraIso),
  );
}

export function negociosCorrespondentes(
  estado: Estado,
  automacao: Automacao,
  agoraIso: string,
): Negocio[] {
  return estado.negocios
    .filter((n) => n.status === "aberto")
    .filter((n) => combinaAutomacao(estado, n, automacao, agoraIso));
}

export interface PreviaAutomacao {
  total: number;
  valorCentavos: number;
  ids: string[];
  bloqueados: { negocioId: string; motivo: string }[];
  avisos: string[];
}

/** Prévia obrigatória antes de ligar um fluxo: mostra o que ele toca hoje. */
export function previaAutomacao(
  estado: Estado,
  automacao: Automacao,
  agoraIso: string,
): PreviaAutomacao {
  const correspondentes = negociosCorrespondentes(estado, automacao, agoraIso);
  const avisos: string[] = [];
  const bloqueados: { negocioId: string; motivo: string }[] = [];

  for (const acao of automacao.acoes) {
    if (acao.tipo !== "mover_etapa") continue;
    const destino = estado.etapas.find((e) => e.id === acao.alvo);
    if (!destino) {
      avisos.push("A etapa de destino não existe: as execuções vão para a dead-letter.");
      continue;
    }
    if (
      destino.funilId !== estado.etapas.find((e) => e.id === correspondentes[0]?.etapaId)?.funilId
    ) {
      avisos.push(
        `A etapa ${destino.nome} pertence a outro funil; movimentos entre funis são bloqueados.`,
      );
    }
    for (const negocio of correspondentes) {
      const pendencias = pendenciasGate(estado, negocio, destino);
      if (pendencias.length > 0) {
        bloqueados.push({
          negocioId: negocio.id,
          motivo: `Gate de ${destino.nome}: falta ${pendencias.join(", ")}.`,
        });
      }
    }
  }

  if (
    automacao.gatilho === "etapa_movida" &&
    automacao.acoes.some((a) => a.tipo === "mover_etapa")
  ) {
    avisos.push(
      `Este fluxo move etapa e é reacionado por movimento: anti-loop limita a ${MAX_PROFUNDIDADE} encadeamentos.`,
    );
  }

  return {
    total: correspondentes.length,
    valorCentavos: correspondentes.reduce((acc, n) => acc + n.valorCentavos, 0),
    ids: correspondentes.map((n) => n.id),
    bloqueados,
    avisos,
  };
}

export function resumoAcoes(acoes: AcaoAutomacao[]): string {
  return acoes.map((a) => ROTULO_ACAO[a.tipo]).join(" → ");
}

export function automacoesPorGatilho(estado: Estado, gatilho: GatilhoAutomacao): Automacao[] {
  return estado.automacoes.filter((a) => a.gatilho === gatilho);
}
