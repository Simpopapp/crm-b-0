import { beforeEach, describe, expect, it } from "vitest";

import {
  criarPessoa,
  desfazer,
  excluir,
  marcarConversaLida,
  moverNegocio,
  obterEstado,
  restaurar,
  restaurarWorkspaceDemo,
  transcreverAudio,
  trocarUsuario,
  enviarMensagem,
} from "./store";

describe("kernel de dados", () => {
  beforeEach(() => {
    restaurarWorkspaceDemo();
    trocarUsuario("us-rafael");
  });

  it("bloqueia telefone duplicado mesmo com 8 e 9 dígitos", () => {
    const resultado = criarPessoa({ nome: "João Clone", telefone: "11 8765-4321" });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.duplicataId).toBe("pe-joao");
    }
  });

  it("recusa telefone inválido e aceita registro válido", () => {
    expect(criarPessoa({ nome: "Sem Telefone", telefone: "123" }).ok).toBe(false);
    const criado = criarPessoa({ nome: "marina prado", telefone: "11 91234-5678" });
    expect(criado.ok).toBe(true);
    const pessoa = obterEstado().pessoas.find((p) => p.id === (criado.ok ? criado.id : ""));
    expect(pessoa?.nome).toBe("Marina Prado");
    expect(pessoa?.telefone).toBe("+5511912345678");
  });

  it("move negócio de etapa e desfaz", () => {
    const antes = obterEstado().negocios.find((n) => n.id === "ne-alfa-360")?.etapaId;
    expect(moverNegocio("ne-alfa-360", "et-negoc").ok).toBe(true);
    expect(obterEstado().negocios.find((n) => n.id === "ne-alfa-360")?.etapaId).toBe("et-negoc");

    const desfeito = desfazer();
    expect(desfeito.ok).toBe(true);
    expect(obterEstado().negocios.find((n) => n.id === "ne-alfa-360")?.etapaId).toBe(antes);
  });

  it("exclui para a lixeira e restaura preservando o registro", () => {
    expect(excluir("negocio", "ne-beta-12", "Beta Tech").ok).toBe(true);
    const estado = obterEstado();
    expect(estado.negocios.find((n) => n.id === "ne-beta-12")?.excluidoEm).toBeTruthy();
    expect(estado.lixeira.some((item) => item.id === "ne-beta-12")).toBe(true);

    expect(restaurar("negocio", "ne-beta-12").ok).toBe(true);
    const depois = obterEstado();
    expect(depois.negocios.find((n) => n.id === "ne-beta-12")?.excluidoEm).toBeUndefined();
    expect(depois.lixeira.some((item) => item.id === "ne-beta-12")).toBe(false);
  });

  it("envia mensagem e atualiza status da conversa", () => {
    const resultado = enviarMensagem("co-carla", "Olá Carla, consigo unificar as 3 unidades.");
    expect(resultado.ok).toBe(true);
    const conversa = obterEstado().conversas.find((c) => c.id === "co-carla");
    expect(conversa?.status).toBe("em_atendimento");
    const mensagens = obterEstado().mensagens.filter((m) => m.conversaId === "co-carla");
    expect(mensagens.at(-1)?.corpo).toContain("unificar");
  });

  it("transcreve áudio pendente preenchendo o texto", () => {
    expect(transcreverAudio("me-2").ok).toBe(true);
    const mensagem = obterEstado().mensagens.find((m) => m.id === "me-2");
    expect(mensagem?.audio?.status).toBe("pronta");
    expect((mensagem?.audio?.texto ?? "").length).toBeGreaterThan(20);
  });

  it("respeita perfil somente leitura", () => {
    trocarUsuario("us-diretoria");
    const resultado = criarPessoa({ nome: "Bloqueado pela permissão" });
    expect(resultado.ok).toBe(false);
  });

  it("marca conversa como lida", () => {
    marcarConversaLida("co-joao");
    expect(obterEstado().conversas.find((c) => c.id === "co-joao")?.naoLidas).toBe(0);
  });
});
