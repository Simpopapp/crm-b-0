import { describe, expect, it } from "vitest";

import {
  dentroDoExpediente,
  formatarMinutos,
  minutosUteis,
  proximaAbertura,
  slaConversa,
} from "./canais";
import { criarEstadoInicial } from "./seed";
import type { Conversa, Estado, Mensagem } from "./types";

const BASE = "2026-03-04T12:00:00.000Z"; // quarta-feira, 09:00 em São Paulo

function estadoDeTeste(mensagens: Mensagem[], conversas: Conversa[]): Estado {
  const estado = criarEstadoInicial(BASE);
  return { ...estado, mensagens, conversas };
}

function conversa(id: string): Conversa {
  return {
    id,
    canal: "whatsapp",
    canalId: "nc-wa-sp",
    status: "nova",
    janela: "servico",
    janelaAte: "2026-03-05T12:00:00.000Z",
    naoLidas: 1,
    ultimaMensagemEm: "2026-03-04T12:30:00.000Z",
    donoId: "us-rafael",
  };
}

function mensagem(id: string, conversaId: string, autor: Mensagem["autor"], em: string): Mensagem {
  return { id, conversaId, autor, corpo: "texto", em };
}

describe("expediente e SLA", () => {
  const operacao = criarEstadoInicial(BASE).operacao;

  it("conta apenas minutos dentro do turno", () => {
    expect(minutosUteis("2026-03-04T12:00:00.000Z", "2026-03-04T13:00:00.000Z", operacao)).toBe(60);
  });

  it("não conta nada fora do expediente", () => {
    expect(minutosUteis("2026-03-04T21:00:00.000Z", "2026-03-05T12:00:00.000Z", operacao)).toBe(0);
  });

  it("não conta fim de semana sem turno", () => {
    expect(minutosUteis("2026-03-07T12:00:00.000Z", "2026-03-07T14:00:00.000Z", operacao)).toBe(0);
  });

  it("pausa o relógio em feriado", () => {
    const comFeriado = {
      ...operacao,
      feriados: [...operacao.feriados, { id: "fe-teste", data: "2026-03-04", nome: "Teste" }],
    };
    expect(minutosUteis("2026-03-04T12:00:00.000Z", "2026-03-04T13:00:00.000Z", comFeriado)).toBe(
      0,
    );
  });

  it("reconhece expediente aberto e a próxima abertura", () => {
    expect(dentroDoExpediente(BASE, operacao)).toBe(true);
    expect(dentroDoExpediente("2026-03-04T23:00:00.000Z", operacao)).toBe(false);
    expect(proximaAbertura("2026-03-04T23:00:00.000Z", operacao)).toBe("2026-03-05T12:00:00.000Z");
  });
});

describe("SLA por conversa", () => {
  it("estoura quando a primeira resposta passa do alvo", () => {
    const estado = estadoDeTeste(
      [mensagem("me-1", "co-1", "cliente", "2026-03-04T12:30:00.000Z")],
      [conversa("co-1")],
    );
    const sla = slaConversa(estado, estado.conversas[0]!, "2026-03-04T13:00:00.000Z");
    expect(sla.alvoMin).toBe(15);
    expect(sla.decorridoMin).toBe(30);
    expect(sla.status).toBe("violado");
    expect(sla.restanteMin).toBe(-15);
  });

  it("pausa o relógio quando a última palavra é da equipe", () => {
    const estado = estadoDeTeste(
      [
        mensagem("me-1", "co-1", "cliente", "2026-03-04T12:00:00.000Z"),
        mensagem("me-2", "co-1", "usuario", "2026-03-04T12:10:00.000Z"),
      ],
      [conversa("co-1")],
    );
    const sla = slaConversa(estado, estado.conversas[0]!, "2026-03-04T13:00:00.000Z");
    expect(sla.aguardandoCliente).toBe(true);
    expect(sla.status).toBe("ok");
  });

  it("formata minutos de espera de forma legível", () => {
    expect(formatarMinutos(45)).toBe("45 min");
    expect(formatarMinutos(150)).toBe("2h30");
    expect(formatarMinutos(1500)).toBe("1d 1h");
  });
});
