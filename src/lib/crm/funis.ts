// Funis, etapas e gates de transição (Etapa 2 — F14).
// Gate é contrato de passagem: sem os requisitos, a etapa não abre.
import type { Estado, Etapa, ExigenciaGate, Funil, Negocio } from "./types";
import { proximaAtividade } from "./selectors";

export const ROTULO_GATE: Record<ExigenciaGate, string> = {
  valor: "valor estimado",
  contato: "contato ou empresa",
  proposta_enviada: "proposta enviada",
  proxima_atividade: "próxima atividade marcada",
  qualificado: "qualificação registrada",
};

export function etapaDoNegocio(estado: Estado, negocio: Negocio): Etapa | undefined {
  return estado.etapas.find((e) => e.id === negocio.etapaId);
}

export function funilDoNegocio(estado: Estado, negocio: Negocio): Funil | undefined {
  const etapa = etapaDoNegocio(estado, negocio);
  return etapa ? estado.funis.find((f) => f.id === etapa.funilId) : undefined;
}

export function etapasDoFunil(estado: Estado, funilId: string): Etapa[] {
  return estado.etapas.filter((e) => e.funilId === funilId);
}

export function negociosDoFunil(estado: Estado, funilId: string): Negocio[] {
  const ids = new Set(etapasDoFunil(estado, funilId).map((e) => e.id));
  return estado.negocios.filter((n) => !n.excluidoEm && ids.has(n.etapaId));
}

function temQualificacao(estado: Estado, negocio: Negocio): boolean {
  const pessoa = estado.pessoas.find((p) => p.id === negocio.pessoaId);
  const temTrabalho = estado.atividades.some(
    (a) => a.entidade === "negocio" && a.entidadeId === negocio.id && !a.excluidoEm,
  );
  return Boolean(pessoa && (pessoa.papeis.length > 0 || temTrabalho));
}

function requisitoAtendido(estado: Estado, negocio: Negocio, exigencia: ExigenciaGate): boolean {
  switch (exigencia) {
    case "valor":
      return negocio.valorCentavos > 0;
    case "contato":
      return Boolean(negocio.pessoaId || negocio.empresaId);
    case "proposta_enviada":
      return estado.propostas.some(
        (p) => p.negocioId === negocio.id && !p.excluidoEm && p.status !== "rascunho",
      );
    case "proxima_atividade":
      return Boolean(proximaAtividade(estado, negocio.id));
    case "qualificado":
      return temQualificacao(estado, negocio);
    default:
      return true;
  }
}

/** Requisitos que faltam para entrar na etapa. Lista vazia = passagem liberada. */
export function pendenciasGate(estado: Estado, negocio: Negocio, etapa: Etapa): ExigenciaGate[] {
  if (!etapa.gate) return [];
  return etapa.gate.exige.filter((exigencia) => !requisitoAtendido(estado, negocio, exigencia));
}

export function motivoGate(etapa: Etapa, pendencias: ExigenciaGate[]): string {
  const lista = pendencias.map((p) => ROTULO_GATE[p]).join(", ");
  return `Gate de ${etapa.nome}: falta ${lista}.`;
}

/** Quantos negócios abertos cada etapa do funil segura hoje. */
export function ocupacaoDoFunil(
  estado: Estado,
  funilId: string,
): { etapa: Etapa; quantidade: number; centavos: number }[] {
  const abertos = negociosDoFunil(estado, funilId).filter((n) => n.status === "aberto");
  return etapasDoFunil(estado, funilId).map((etapa) => {
    const doEtapa = abertos.filter((n) => n.etapaId === etapa.id);
    return {
      etapa,
      quantidade: doEtapa.length,
      centavos: doEtapa.reduce((acc, n) => acc + n.valorCentavos, 0),
    };
  });
}
