import { beforeEach, describe, expect, it } from "vitest";

import { MAX_PROFUNDIDADE, previaAutomacao } from "./automacoes";
import { pendenciasGate } from "./funis";
import {
  alternarAutomacao,
  alternarNumeroCanal,
  criarAutomacao,
  criarConversa,
  executarAutomacao,
  moverNegocio,
  obterEstado,
  restaurarWorkspaceDemo,
  trocarUsuario,
} from "./store";

function etapa(id: string) {
  const encontrada = obterEstado().etapas.find((e) => e.id === id);
  if (!encontrada) throw new Error(`Etapa ${id} não existe no seed`);
  return encontrada;
}

describe("gates de transição", () => {
  beforeEach(() => {
    restaurarWorkspaceDemo();
    trocarUsuario("us-rafael");
  });

  it("bloqueia etapa que exige proposta enviada e registra o evento", () => {
    const negocio = obterEstado().negocios.find((n) => n.id === "ne-bruno-ig");
    expect(negocio).toBeTruthy();
    expect(pendenciasGate(obterEstado(), negocio!, etapa("et-fecha")).length).toBeGreaterThan(0);

    const resultado = moverNegocio("ne-bruno-ig", "et-fecha");
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erro).toContain("Gate de Fechamento");
    expect(obterEstado().negocios.find((n) => n.id === "ne-bruno-ig")?.etapaId).toBe("et-novo");
    expect(obterEstado().eventos.some((e) => e.tipo === "gate_bloqueado")).toBe(true);
  });

  it("libera a etapa quando o requisito é atendido", () => {
    expect(moverNegocio("ne-bruno-ig", "et-qualif").ok).toBe(true);
    expect(obterEstado().negocios.find((n) => n.id === "ne-bruno-ig")?.etapaId).toBe("et-qualif");
  });

  it("impede movimento entre funis diferentes", () => {
    const resultado = moverNegocio("ne-alfa-360", "et-exp-renov");
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.erro).toContain("entre funis");
  });
});

describe("motor de automação", () => {
  beforeEach(() => {
    restaurarWorkspaceDemo();
    trocarUsuario("us-rafael");
  });

  it("prévia mostra quantos negócios o fluxo toca hoje", () => {
    const automacao = obterEstado().automacoes.find((a) => a.id === "au-proposta");
    expect(automacao).toBeTruthy();
    const previa = previaAutomacao(obterEstado(), automacao!, new Date().toISOString());
    expect(previa.total).toBeGreaterThan(0);
    expect(previa.ids).toContain("ne-alfa-360");
  });

  it("executa o fluxo aplicando as ações e registrando no log", () => {
    const antes = obterEstado().atividades.length;
    const resultado = executarAutomacao("au-proposta");
    expect(resultado.ok).toBe(true);
    expect(resultado.aplicadas ?? 0).toBeGreaterThan(0);
    const depois = obterEstado();
    expect(depois.atividades.length).toBeGreaterThan(antes);
    expect(depois.execucoes.some((e) => e.automacaoId === "au-proposta")).toBe(true);
  });

  it("manda para a dead-letter quando o gate bloqueia a ação", () => {
    const criada = criarAutomacao({
      nome: "Teste gate",
      descricao: "Move todo negócio da primeira etapa direto ao fechamento.",
      gatilho: "negocio_criado",
      condicoes: [{ campo: "etapa", valor: "et-novo" }],
      acoes: [{ tipo: "mover_etapa", alvo: "et-fecha" }],
    });
    expect(criada.ok).toBe(true);
    const id = criada.ok ? criada.id : "";
    alternarAutomacao(id);
    const resultado = executarAutomacao(id);
    expect(resultado.ok).toBe(true);
    expect(resultado.falhas ?? 0).toBeGreaterThan(0);
    const falha = obterEstado().execucoes.find((e) => e.automacaoId === id && e.status === "falha");
    expect(falha?.detalhe).toContain("Gate");
  });

  it("limita encadeamentos pelo anti-loop", () => {
    const criada = criarAutomacao({
      nome: "Loop controlado",
      descricao: "Move etapa e é reacionado pelo próprio movimento.",
      gatilho: "etapa_movida",
      condicoes: [],
      acoes: [{ tipo: "mover_etapa", alvo: "et-qualif" }],
    });
    const id = criada.ok ? criada.id : "";
    alternarAutomacao(id);
    expect(moverNegocio("ne-bruno-ig", "et-diag").ok).toBe(false);
    moverNegocio("ne-bruno-ig", "et-qualif");
    const execucoes = obterEstado().execucoes.filter((e) => e.automacaoId === id);
    expect(execucoes.length).toBeGreaterThan(0);
    // Execuções aplicadas nunca passam do teto; a tentativa recusada é registrada na dead-letter.
    expect(
      execucoes
        .filter((e) => e.status === "aplicada")
        .every((e) => e.profundidade <= MAX_PROFUNDIDADE),
    ).toBe(true);
    expect(execucoes.some((e) => e.detalhe.includes("Anti-loop"))).toBe(true);
  });
});

describe("canais", () => {
  beforeEach(() => {
    restaurarWorkspaceDemo();
    trocarUsuario("us-rafael");
  });

  it("abre conversa de Instagram sem janela de serviço", () => {
    const resultado = criarConversa({
      canalId: "nc-ig",
      pessoaId: "pe-bruno",
      mensagem: "Chegou pelo direct",
    });
    expect(resultado.ok).toBe(true);
    const conversa = obterEstado().conversas.find(
      (c) => c.id === (resultado.ok ? resultado.id : ""),
    );
    expect(conversa?.canal).toBe("instagram");
    expect(conversa?.janela).toBe("fechada");
    expect(conversa?.naoLidas).toBe(1);
  });

  it("recusa conversa em canal pausado", () => {
    alternarNumeroCanal("nc-web");
    const resultado = criarConversa({
      canalId: "nc-web",
      pessoaId: "pe-carla",
      mensagem: "Oi",
    });
    expect(resultado.ok).toBe(false);
  });
});
