import { describe, expect, it } from "vitest";

import {
  cepNormalizado,
  chaveTelefone,
  cnpjValido,
  cpfValido,
  formatarTelefone,
  normalizarEmail,
  normalizarTelefone,
  pedidoDeOptOut,
  tituloProprio,
} from "./hygiene";

describe("higiene de telefone (+55)", () => {
  it("reconcilia 8 e 9 dígitos no mesmo contato", () => {
    expect(normalizarTelefone("11 8765-4321")).toBe("+5511987654321");
    expect(normalizarTelefone("+55 11 98765-4321")).toBe("+5511987654321");
    expect(chaveTelefone("11 8765-4321")).toBe(chaveTelefone("(11) 98765-4321"));
  });

  it("mantém fixo com 8 dígitos e descarta entrada inválida", () => {
    expect(normalizarTelefone("11 3456-7890")).toBe("+551134567890");
    expect(normalizarTelefone("123")).toBeNull();
    expect(normalizarTelefone("")).toBeNull();
  });

  it("formata para leitura brasileira", () => {
    expect(formatarTelefone("+5511987654321")).toBe("(11) 98765-4321");
    expect(formatarTelefone("+551134567890")).toBe("(11) 3456-7890");
  });
});

describe("higiene de documentos", () => {
  it("valida CPF pelos dígitos verificadores", () => {
    expect(cpfValido("111.444.777-35")).toBe(true);
    expect(cpfValido("111.444.777-34")).toBe(false);
    expect(cpfValido("11111111111")).toBe(false);
  });

  it("valida CNPJ pelos dígitos verificadores", () => {
    expect(cnpjValido("19.131.243/0001-97")).toBe(true);
    expect(cnpjValido("19.131.243/0001-96")).toBe(false);
    expect(cnpjValido("00000000000000")).toBe(false);
  });
});

describe("higiene de e-mail, CEP e texto", () => {
  it("normaliza e recusa e-mail inválido ou descartável", () => {
    expect(normalizarEmail("  Joao@AlfaLog.com.br ")).toBe("joao@alfalog.com.br");
    expect(normalizarEmail("joao@")).toBeNull();
    expect(normalizarEmail("joao@mailinator.com")).toBeNull();
  });

  it("normaliza CEP", () => {
    expect(cepNormalizado("01310-100")).toBe("01310100");
    expect(cepNormalizado("0131")).toBeNull();
  });

  it("padroniza nome próprio preservando conectores", () => {
    expect(tituloProprio("MARIA DE SOUZA LIMA")).toBe("Maria de Souza Lima");
    expect(tituloProprio("alfa logística")).toBe("Alfa Logística");
  });

  it("reconhece pedido de opt-out por palavra-chave", () => {
    expect(pedidoDeOptOut("SAIR")).toBe(true);
    expect(pedidoDeOptOut(" parar ")).toBe(true);
    expect(pedidoDeOptOut("quero continuar")).toBe(false);
  });
});
