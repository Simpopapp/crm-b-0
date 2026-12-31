// Kernel de domínio da Etapa 1 — store observável, eventos e desfazer (PRD §6).
// Toda mutação passa por aqui: nenhuma tela escreve estado diretamente.
import { useSyncExternalStore } from "react";

import { analisarCsv, type LinhaImportada } from "./csv";
import { normalizarEmail, normalizarTelefone, pedidoDeOptOut, tituloProprio } from "./hygiene";
import { somarHoras } from "./format";
import { criarEstadoInicial, FALAS_SIMULADAS, SCHEMA_VERSION } from "./seed";
import type {
  Acao,
  Atividade,
  Estado,
  Evento,
  ID,
  ItemLixeira,
  Negocio,
  PapelComite,
  Proposta,
  StatusProposta,
  TipoEvento,
  Usuario,
} from "./types";

const CHAVE = "crm.estado.v1";
const DATA_ANCORA = "2026-12-31T12:00:00.000Z";
const LIMITE_DESFAZER = 20;

export type Resultado =
  { ok: true; id: string } | { ok: false; erro: string; duplicataId?: string };

type EntidadeLixeira = ItemLixeira["entidade"];

let estado: Estado = criarEstadoInicial(DATA_ANCORA);
let iniciado = false;
let contador = 0;
let pilha: { rotulo: string; anterior: Estado }[] = [];
const ouvintes = new Set<() => void>();

function agora(): string {
  return new Date().toISOString();
}

function novoId(prefixo: string): string {
  contador += 1;
  return `${prefixo}-${Date.now().toString(36)}${contador}`;
}

function notificar(): void {
  for (const ouvinte of ouvintes) ouvinte();
}

function persistir(): void {
  if (typeof window === "undefined" || !iniciado) return;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    // Quota cheia: a sessão continua em memória (PRD §6).
  }
}

function definir(proximo: Estado): void {
  estado = proximo;
  persistir();
  notificar();
}

function mutar(
  rotulo: string,
  aplicar: (rascunho: Estado) => void,
  registrarDesfazer = true,
): void {
  const anterior = estado;
  const proximo: Estado = structuredClone(estado);
  aplicar(proximo);
  if (registrarDesfazer) {
    pilha = [...pilha.slice(-(LIMITE_DESFAZER - 1)), { rotulo, anterior }];
  }
  definir(proximo);
}

function autor(): string {
  return estado.usuarios.find((u) => u.id === estado.usuarioAtualId)?.nome ?? "Sistema";
}

function evento(
  rascunho: Estado,
  tipo: TipoEvento,
  entidade: Evento["entidade"],
  entidadeId: ID,
  resumo: string,
  dados?: Record<string, string | number | boolean>,
): void {
  rascunho.eventos.push({
    id: novoId("ev"),
    tipo,
    em: agora(),
    ator: autor(),
    entidade,
    entidadeId,
    resumo,
    ...(dados ? { dados } : {}),
  });
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

export function obterEstado(): Estado {
  return estado;
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function useCrm(): Estado {
  return useSyncExternalStore(assinar, obterEstado, obterEstado);
}

/** Hidrata do localStorage (cliente) ou re-semeia com o dia atual. */
export function iniciarCliente(): void {
  if (iniciado || typeof window === "undefined") return;
  iniciado = true;
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (bruto) {
      const salvo = JSON.parse(bruto) as Estado;
      if (salvo.schemaVersion === SCHEMA_VERSION) {
        estado = salvo;
        notificar();
        return;
      }
    }
  } catch {
    // Estado corrompido: re-semeia abaixo.
  }
  estado = criarEstadoInicial(agora());
  persistir();
  notificar();
}

// ---------------------------------------------------------------------------
// Permissões
// ---------------------------------------------------------------------------

export function podeFazer(usuario: Usuario, acao: Acao): boolean {
  if (acao === "ver") return true;
  if (usuario.papel === "visualizador") return false;
  if (acao === "gerir_usuarios" || acao === "lgpd") return usuario.papel === "admin";
  return true;
}

function permitido(acao: Acao): boolean {
  const usuario = estado.usuarios.find((u) => u.id === estado.usuarioAtualId);
  return usuario ? podeFazer(usuario, acao) : false;
}

const ERRO_PERMISSAO = "Seu perfil é somente leitura (Visualizador).";

// ---------------------------------------------------------------------------
// Pessoas e empresas
// ---------------------------------------------------------------------------

export interface EntradaPessoa {
  nome: string;
  email?: string;
  telefone?: string;
  cargo?: string;
  empresaId?: string;
  papeis?: PapelComite[];
}

function telefoneDuplicado(rascunho: Estado, telefone: string, ignorarId?: ID): ID | undefined {
  return rascunho.pessoas.find(
    (p) => !p.excluidoEm && p.id !== ignorarId && p.telefone === telefone,
  )?.id;
}

function emailDuplicado(rascunho: Estado, email: string, ignorarId?: ID): ID | undefined {
  return rascunho.pessoas.find((p) => !p.excluidoEm && p.id !== ignorarId && p.email === email)?.id;
}

export function criarPessoa(
  entrada: EntradaPessoa,
  opcoes?: { permitirDuplicata?: boolean },
): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const nome = tituloProprio(entrada.nome);
  if (nome.length < 2) return { ok: false, erro: "Informe ao menos o nome da pessoa." };

  const telefone = entrada.telefone ? normalizarTelefone(entrada.telefone) : null;
  if (entrada.telefone && !telefone) {
    return { ok: false, erro: "Telefone inválido. Use DDD + número (ex.: 11 98765-4321)." };
  }
  const email = entrada.email ? normalizarEmail(entrada.email) : null;
  if (entrada.email && !email) {
    return { ok: false, erro: "E-mail inválido ou de domínio descartável." };
  }

  if (!opcoes?.permitirDuplicata) {
    if (telefone) {
      const existente = telefoneDuplicado(estado, telefone);
      if (existente)
        return {
          ok: false,
          erro: "Já existe uma pessoa com este telefone.",
          duplicataId: existente,
        };
    }
    if (email) {
      const existente = emailDuplicado(estado, email);
      if (existente)
        return { ok: false, erro: "Já existe uma pessoa com este e-mail.", duplicataId: existente };
    }
  }

  const id = novoId("pe");
  mutar("Criar pessoa", (r) => {
    r.pessoas.push({
      id,
      nome,
      ...(email ? { email } : {}),
      ...(telefone ? { telefone } : {}),
      ...(entrada.cargo ? { cargo: entrada.cargo } : {}),
      ...(entrada.empresaId ? { empresaId: entrada.empresaId } : {}),
      papeis: entrada.papeis ?? [],
      consentimento: { whatsapp: true, email: true, telefone: true, atualizadoEm: agora() },
      criadoEm: agora(),
      atualizadoEm: agora(),
    });
    evento(r, "registro_criado", "pessoa", id, `Pessoa criada: ${nome}`);
  });
  return { ok: true, id };
}

export interface EntradaEmpresa {
  nome: string;
  cnpj?: string;
  setor?: string;
  cidade?: string;
  uf?: string;
  matrizId?: string;
}

export function criarEmpresa(entrada: EntradaEmpresa): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const nome = entrada.nome.trim();
  if (nome.length < 2) return { ok: false, erro: "Informe o nome da empresa." };
  const existente = estado.empresas.find(
    (e) => !e.excluidoEm && e.nome.toLowerCase() === nome.toLowerCase(),
  );
  if (existente) {
    return { ok: false, erro: "Já existe uma empresa com este nome.", duplicataId: existente.id };
  }
  const id = novoId("em");
  mutar("Criar empresa", (r) => {
    r.empresas.push({
      id,
      nome,
      ...(entrada.cnpj ? { cnpj: entrada.cnpj } : {}),
      ...(entrada.setor ? { setor: entrada.setor } : {}),
      ...(entrada.cidade ? { cidade: entrada.cidade } : {}),
      ...(entrada.uf ? { uf: entrada.uf } : {}),
      ...(entrada.matrizId ? { matrizId: entrada.matrizId } : {}),
      criadoEm: agora(),
      atualizadoEm: agora(),
    });
    evento(r, "registro_criado", "empresa", id, `Empresa criada: ${nome}`);
  });
  return { ok: true, id };
}

export function atualizarPessoa(id: ID, patch: Partial<EntradaPessoa>): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const pessoa = estado.pessoas.find((p) => p.id === id);
  if (!pessoa) return { ok: false, erro: "Pessoa não encontrada." };
  const telefone = patch.telefone ? normalizarTelefone(patch.telefone) : undefined;
  if (patch.telefone && !telefone) return { ok: false, erro: "Telefone inválido." };
  if (telefone) {
    const dup = telefoneDuplicado(estado, telefone, id);
    if (dup) return { ok: false, erro: "Outra pessoa já usa este telefone.", duplicataId: dup };
  }
  mutar("Atualizar pessoa", (r) => {
    const alvo = r.pessoas.find((p) => p.id === id);
    if (!alvo) return;
    if (patch.nome) alvo.nome = tituloProprio(patch.nome);
    if (telefone) alvo.telefone = telefone;
    if (patch.email !== undefined) {
      const email = normalizarEmail(patch.email);
      if (email) alvo.email = email;
    }
    if (patch.cargo !== undefined) alvo.cargo = patch.cargo;
    alvo.atualizadoEm = agora();
    evento(r, "campo_alterado", "pessoa", id, `Pessoa atualizada: ${alvo.nome}`);
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Negócios
// ---------------------------------------------------------------------------

export interface EntradaNegocio {
  titulo: string;
  valorCentavos: number;
  empresaId?: string;
  pessoaId?: string;
  etapaId?: string;
  origem?: string;
}

export function criarNegocio(entrada: EntradaNegocio): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const titulo = entrada.titulo.trim();
  if (titulo.length < 2) return { ok: false, erro: "Informe o título do negócio." };
  const id = novoId("ne");
  mutar("Criar negócio", (r) => {
    r.negocios.push({
      id,
      titulo,
      ...(entrada.empresaId ? { empresaId: entrada.empresaId } : {}),
      ...(entrada.pessoaId ? { pessoaId: entrada.pessoaId } : {}),
      valorCentavos: Math.max(0, Math.round(entrada.valorCentavos)),
      etapaId: entrada.etapaId ?? r.etapas[0]?.id ?? "et-novo",
      status: "aberto",
      fechamentoPrevisto: somarHoras(agora(), 24 * 14),
      empurroes: 0,
      origem: entrada.origem ?? "Manual",
      donoId: r.usuarioAtualId,
      criadoEm: agora(),
      atualizadoEm: agora(),
    });
    evento(r, "registro_criado", "negocio", id, `Negócio criado: ${titulo}`);
    const regra = r.regras.find((g) => g.quando === "negocio_criado" && g.ativa);
    if (regra) {
      r.atividades.push({
        id: novoId("at"),
        tipo: "tarefa",
        titulo: `Primeiro contato: ${titulo}`,
        entidade: "negocio",
        entidadeId: id,
        vencimento: somarHoras(agora(), 24),
        donoId: r.usuarioAtualId,
      });
      regra.execucoes += 1;
      evento(r, "regra_executada", "negocio", id, `Regra aplicada: ${regra.nome}`);
    }
  });
  return { ok: true, id };
}

export function atualizarNegocio(id: ID, patch: Partial<Negocio>): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const negocio = estado.negocios.find((n) => n.id === id);
  if (!negocio) return { ok: false, erro: "Negócio não encontrado." };
  mutar("Atualizar negócio", (r) => {
    const alvo = r.negocios.find((n) => n.id === id);
    if (!alvo) return;
    Object.assign(alvo, patch);
    alvo.atualizadoEm = agora();
    evento(r, "campo_alterado", "negocio", id, `Negócio atualizado: ${alvo.titulo}`);
  });
  return { ok: true, id };
}

export function moverNegocio(id: ID, etapaId: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const negocio = estado.negocios.find((n) => n.id === id);
  if (!negocio) return { ok: false, erro: "Negócio não encontrado." };
  const etapa = estado.etapas.find((e) => e.id === etapaId);
  if (!etapa) return { ok: false, erro: "Etapa inválida." };
  if (negocio.etapaId === etapaId) return { ok: true, id };
  mutar("Mover negócio", (r) => {
    const alvo = r.negocios.find((n) => n.id === id);
    if (!alvo) return;
    alvo.etapaId = etapaId;
    alvo.atualizadoEm = agora();
    evento(r, "etapa_movida", "negocio", id, `Etapa alterada para ${etapa.nome}`);
  });
  return { ok: true, id };
}

export function fecharNegocio(
  id: ID,
  status: "ganho" | "perdido" | "pausado",
  motivoPerdaId?: ID,
): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar(
    status === "ganho"
      ? "Marcar ganho"
      : status === "perdido"
        ? "Marcar perdido"
        : "Pausar negócio",
    (r) => {
      const alvo = r.negocios.find((n) => n.id === id);
      if (!alvo) return;
      alvo.status = status;
      alvo.atualizadoEm = agora();
      if (status === "ganho") alvo.ganhoEm = agora();
      if (status === "perdido" && motivoPerdaId) alvo.motivoPerdaId = motivoPerdaId;
      const rotulo = status === "ganho" ? "Ganho" : status === "perdido" ? "Perdido" : "Pausado";
      evento(r, "campo_alterado", "negocio", id, `Status alterado para ${rotulo}`);
    },
  );
  return { ok: true, id };
}

export function reabrirNegocio(id: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Reabrir negócio", (r) => {
    const alvo = r.negocios.find((n) => n.id === id);
    if (!alvo) return;
    alvo.status = "aberto";
    alvo.atualizadoEm = agora();
    evento(r, "campo_alterado", "negocio", id, "Negócio reaberto");
  });
  return { ok: true, id };
}

export function empurrarFechamento(id: ID, dias = 7): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Empurrar data de fechamento", (r) => {
    const alvo = r.negocios.find((n) => n.id === id);
    if (!alvo) return;
    alvo.fechamentoPrevisto = somarHoras(alvo.fechamentoPrevisto, dias * 24);
    alvo.empurroes += 1;
    alvo.atualizadoEm = agora();
    evento(
      r,
      "campo_alterado",
      "negocio",
      id,
      `Data de fechamento empurrada (${alvo.empurroes}ª vez)`,
    );
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Atividades
// ---------------------------------------------------------------------------

export function criarAtividade(entrada: {
  tipo: Atividade["tipo"];
  titulo: string;
  entidade: Atividade["entidade"];
  entidadeId: ID;
  vencimento: string;
}): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  if (entrada.titulo.trim().length < 2) return { ok: false, erro: "Descreva a atividade." };
  const id = novoId("at");
  mutar("Criar atividade", (r) => {
    r.atividades.push({
      id,
      tipo: entrada.tipo,
      titulo: entrada.titulo.trim(),
      entidade: entrada.entidade,
      entidadeId: entrada.entidadeId,
      vencimento: entrada.vencimento,
      donoId: r.usuarioAtualId,
    });
    evento(
      r,
      "registro_criado",
      entrada.entidade,
      entrada.entidadeId,
      `Atividade criada: ${entrada.titulo}`,
    );
  });
  return { ok: true, id };
}

export function concluirAtividade(id: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const atividade = estado.atividades.find((a) => a.id === id);
  if (!atividade) return { ok: false, erro: "Atividade não encontrada." };
  mutar("Concluir atividade", (r) => {
    const alvo = r.atividades.find((a) => a.id === id);
    if (!alvo) return;
    alvo.concluidaEm = agora();
    evento(
      r,
      "atividade_concluida",
      alvo.entidade,
      alvo.entidadeId,
      `Atividade concluída: ${alvo.titulo}`,
    );
  });
  return { ok: true, id };
}

export function reabrirAtividade(id: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Reabrir atividade", (r) => {
    const alvo = r.atividades.find((a) => a.id === id);
    if (!alvo) return;
    delete alvo.concluidaEm;
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Conversas
// ---------------------------------------------------------------------------

export function enviarMensagem(
  conversaId: ID,
  corpo: string,
  opcoes?: { celular?: boolean },
): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const texto = corpo.trim();
  if (!texto) return { ok: false, erro: "Escreva a mensagem antes de enviar." };
  const conversa = estado.conversas.find((c) => c.id === conversaId);
  if (!conversa) return { ok: false, erro: "Conversa não encontrada." };
  const id = novoId("me");
  mutar("Enviar mensagem", (r) => {
    r.mensagens.push({
      id,
      conversaId,
      autor: "usuario",
      corpo: texto,
      em: agora(),
      ...(opcoes?.celular ? { celular: true } : {}),
    });
    const alvo = r.conversas.find((c) => c.id === conversaId);
    if (alvo) {
      alvo.status = "em_atendimento";
      alvo.ultimaMensagemEm = agora();
      alvo.naoLidas = 0;
      if (alvo.janela === "fechada") alvo.janela = "servico";
    }
    if (!opcoes?.celular) r.preferencias.mensagensUsadas += 1;
    evento(
      r,
      "mensagem_enviada",
      "conversa",
      conversaId,
      `Mensagem enviada: ${texto.slice(0, 60)}`,
    );
  });
  return { ok: true, id };
}

export function transcreverAudio(mensagemId: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const mensagem = estado.mensagens.find((m) => m.id === mensagemId);
  if (!mensagem?.audio) return { ok: false, erro: "Mensagem sem áudio." };
  const indice = mensagem.id.length % FALAS_SIMULADAS.length;
  mutar("Transcrever áudio", (r) => {
    const alvo = r.mensagens.find((m) => m.id === mensagemId);
    if (!alvo?.audio) return;
    alvo.audio.status = "pronta";
    alvo.audio.texto = FALAS_SIMULADAS[indice] ?? FALAS_SIMULADAS[0]!;
    evento(
      r,
      "audio_transcrito",
      "conversa",
      alvo.conversaId,
      `Áudio transcrito (${alvo.audio.duracaoSeg}s)`,
    );
  });
  return { ok: true, id: mensagemId };
}

export function registrarNota(
  entidade: "pessoa" | "empresa" | "negocio" | "conversa" | "ticket",
  entidadeId: ID,
  corpo: string,
): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const texto = corpo.trim();
  if (!texto) return { ok: false, erro: "Escreva a nota interna." };
  const mencoes = [...texto.matchAll(/@([\p{L}\s]{2,30}?)(?=[,.;!?]|$)/gu)].map((m) =>
    (m[1] ?? "").trim(),
  );
  const id = novoId("no");
  mutar("Registrar nota interna", (r) => {
    r.notas.push({
      id,
      entidade,
      entidadeId,
      autorId: r.usuarioAtualId,
      corpo: texto,
      mencoes,
      em: agora(),
    });
    evento(r, "nota_interna", entidade, entidadeId, `Nota interna: ${texto.slice(0, 60)}`);
  });
  return { ok: true, id };
}

export function adiarConversa(conversaId: ID, horas: number): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Adiar conversa", (r) => {
    const alvo = r.conversas.find((c) => c.id === conversaId);
    if (!alvo) return;
    alvo.status = "adiada";
    alvo.snoozeAte = somarHoras(agora(), horas);
    evento(r, "conversa_adiada", "conversa", conversaId, `Conversa adiada por ${horas}h`);
  });
  return { ok: true, id: conversaId };
}

export function resolverConversa(conversaId: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Resolver conversa", (r) => {
    const alvo = r.conversas.find((c) => c.id === conversaId);
    if (!alvo) return;
    alvo.status = "resolvida";
    alvo.naoLidas = 0;
    evento(r, "campo_alterado", "conversa", conversaId, "Conversa resolvida");
  });
  return { ok: true, id: conversaId };
}

export function marcarConversaLida(conversaId: ID): void {
  const conversa = estado.conversas.find((c) => c.id === conversaId);
  if (!conversa || conversa.naoLidas === 0) return;
  mutar(
    "Marcar como lida",
    (r) => {
      const alvo = r.conversas.find((c) => c.id === conversaId);
      if (alvo) alvo.naoLidas = 0;
    },
    false,
  );
}

export function registrarOptOut(pessoaId: ID): Resultado {
  if (!permitido("lgpd"))
    return { ok: false, erro: "Apenas administradores alteram consentimento." };
  mutar("Registrar opt-out", (r) => {
    const pessoa = r.pessoas.find((p) => p.id === pessoaId);
    if (!pessoa) return;
    pessoa.consentimento = {
      whatsapp: false,
      email: false,
      telefone: false,
      atualizadoEm: agora(),
    };
    evento(r, "lgpd", "pessoa", pessoaId, "Opt-out registrado por palavra-chave");
  });
  return { ok: true, id: pessoaId };
}

export function atualizarConsentimento(
  pessoaId: ID,
  canal: "whatsapp" | "email" | "telefone",
  valor: boolean,
): Resultado {
  if (!permitido("lgpd"))
    return { ok: false, erro: "Apenas administradores alteram consentimento." };
  mutar("Atualizar consentimento", (r) => {
    const pessoa = r.pessoas.find((p) => p.id === pessoaId);
    if (!pessoa) return;
    pessoa.consentimento = { ...pessoa.consentimento, [canal]: valor, atualizadoEm: agora() };
    evento(
      r,
      "lgpd",
      "pessoa",
      pessoaId,
      `Consentimento ${canal}: ${valor ? "ativo" : "revogado"}`,
    );
  });
  return { ok: true, id: pessoaId };
}

// ---------------------------------------------------------------------------
// Propostas
// ---------------------------------------------------------------------------

export function criarProposta(negocioId: ID, itens: { produtoId: ID; qtd: number }[]): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  if (itens.length === 0) return { ok: false, erro: "Adicione ao menos um item." };
  const id = novoId("pp");
  mutar("Criar proposta", (r) => {
    const detalhados = itens.map((item) => {
      const produto = r.produtos.find((p) => p.id === item.produtoId);
      return {
        produtoId: item.produtoId,
        qtd: item.qtd,
        precoCentavos: produto?.precoCentavos ?? 0,
      };
    });
    r.propostas.push({
      id,
      negocioId,
      itens: detalhados,
      status: "rascunho",
      validade: somarHoras(agora(), 24 * 15),
      criadaEm: agora(),
    });
    const total = detalhados.reduce((acc, i) => acc + i.qtd * i.precoCentavos, 0);
    evento(r, "proposta_criada", "proposta", id, `Proposta criada (${(total / 100).toFixed(2)})`);
  });
  return { ok: true, id };
}

export function definirStatusProposta(id: ID, status: StatusProposta): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Atualizar proposta", (r) => {
    const alvo = r.propostas.find((p) => p.id === id);
    if (!alvo) return;
    alvo.status = status;
    evento(
      r,
      status === "aceita" ? "proposta_aceita" : "campo_alterado",
      "proposta",
      id,
      `Proposta marcada como ${status}`,
    );
    if (status === "aceita") {
      const negocio = r.negocios.find((n) => n.id === alvo.negocioId);
      if (negocio) {
        negocio.status = "ganho";
        negocio.ganhoEm = agora();
        negocio.atualizadoEm = agora();
        evento(r, "campo_alterado", "negocio", negocio.id, "Negócio ganho pela aceite da proposta");
      }
    }
  });
  return { ok: true, id };
}

export function totalProposta(proposta: Proposta): number {
  return proposta.itens.reduce((acc, item) => acc + item.qtd * item.precoCentavos, 0);
}

// ---------------------------------------------------------------------------
// Tickets, filas e regras
// ---------------------------------------------------------------------------

export function criarTicket(entrada: {
  assunto: string;
  pessoaId?: ID;
  empresaId?: ID;
  prioridade: "baixa" | "media" | "alta";
}): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  if (entrada.assunto.trim().length < 3)
    return { ok: false, erro: "Descreva o assunto do ticket." };
  const id = novoId("tk");
  mutar("Criar ticket", (r) => {
    r.tickets.push({
      id,
      assunto: entrada.assunto.trim(),
      ...(entrada.pessoaId ? { pessoaId: entrada.pessoaId } : {}),
      ...(entrada.empresaId ? { empresaId: entrada.empresaId } : {}),
      status: "aberto",
      prioridade: entrada.prioridade,
      criadoEm: agora(),
    });
    evento(r, "registro_criado", "ticket", id, `Ticket aberto: ${entrada.assunto}`);
  });
  return { ok: true, id };
}

export function atualizarTicketStatus(
  id: ID,
  status: "aberto" | "em_analise" | "aguardando" | "resolvido",
): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Atualizar ticket", (r) => {
    const alvo = r.tickets.find((t) => t.id === id);
    if (!alvo) return;
    alvo.status = status;
    evento(r, "campo_alterado", "ticket", id, `Ticket marcado como ${status}`);
  });
  return { ok: true, id };
}

export function alternarRegra(id: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Alternar regra", (r) => {
    const alvo = r.regras.find((g) => g.id === id);
    if (!alvo) return;
    alvo.ativa = !alvo.ativa;
    evento(
      r,
      "regra_executada",
      "sistema",
      id,
      `Regra ${alvo.ativa ? "ativada" : "desativada"}: ${alvo.nome}`,
    );
  });
  return { ok: true, id };
}

export function executarRegra(id: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const regra = estado.regras.find((g) => g.id === id);
  if (!regra) return { ok: false, erro: "Regra não encontrada." };
  if (!regra.ativa) return { ok: false, erro: "Ative a regra antes de executar." };
  mutar("Executar regra", (r) => {
    const alvo = r.regras.find((g) => g.id === id);
    if (!alvo) return;
    alvo.execucoes += 1;
    if (alvo.faca === "criar_tarefa") {
      const negocio = r.negocios.find((n) => n.status === "aberto" && !n.excluidoEm);
      if (negocio) {
        r.atividades.push({
          id: novoId("at"),
          tipo: "tarefa",
          titulo: `Follow-up automático: ${negocio.titulo}`,
          entidade: "negocio",
          entidadeId: negocio.id,
          vencimento: somarHoras(agora(), 24),
          donoId: r.usuarioAtualId,
        });
      }
    }
    evento(r, "regra_executada", "sistema", id, `Regra executada: ${alvo.nome}`);
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Lixeira e desfazer
// ---------------------------------------------------------------------------

const COLECOES: Record<EntidadeLixeira, keyof Estado> = {
  pessoa: "pessoas",
  empresa: "empresas",
  negocio: "negocios",
  conversa: "conversas",
  atividade: "atividades",
  proposta: "propostas",
  ticket: "tickets",
};

export function excluir(entidade: EntidadeLixeira, id: ID, rotulo: string): Resultado {
  if (!permitido("excluir")) return { ok: false, erro: ERRO_PERMISSAO };
  const colecao = estado[COLECOES[entidade]] as { id: ID; excluidoEm?: string }[];
  const alvo = colecao.find((item) => item.id === id);
  if (!alvo) return { ok: false, erro: "Registro não encontrado." };
  mutar("Excluir registro", (r) => {
    const lista = r[COLECOES[entidade]] as { id: ID; excluidoEm?: string }[];
    const item = lista.find((i) => i.id === id);
    if (!item) return;
    item.excluidoEm = agora();
    r.lixeira.push({
      entidade,
      id,
      rotulo,
      excluidoEm: agora(),
      snapshot: item,
      autor: autor(),
    });
    evento(
      r,
      "registro_excluido",
      entidade === "proposta" ? "proposta" : entidade,
      id,
      `Enviado para a lixeira: ${rotulo}`,
    );
  });
  return { ok: true, id };
}

export function restaurar(entidade: EntidadeLixeira, id: ID): Resultado {
  if (!permitido("excluir")) return { ok: false, erro: ERRO_PERMISSAO };
  mutar("Restaurar registro", (r) => {
    const lista = r[COLECOES[entidade]] as { id: ID; excluidoEm?: string }[];
    const item = lista.find((i) => i.id === id);
    if (item) delete item.excluidoEm;
    r.lixeira = r.lixeira.filter((l) => !(l.id === id && l.entidade === entidade));
    evento(
      r,
      "registro_restaurado",
      entidade === "proposta" ? "proposta" : entidade,
      id,
      "Registro restaurado da lixeira",
    );
  });
  return { ok: true, id };
}

export function desfazer(): { ok: boolean; rotulo?: string } {
  const ultimo = pilha.at(-1);
  if (!ultimo) return { ok: false };
  pilha = pilha.slice(0, -1);
  estado = ultimo.anterior;
  persistir();
  notificar();
  return { ok: true, rotulo: ultimo.rotulo };
}

export function podeDesfazer(): boolean {
  return pilha.length > 0;
}

export function rotuloDesfazer(): string | null {
  return pilha.at(-1)?.rotulo ?? null;
}

// ---------------------------------------------------------------------------
// Preferências, papéis e LGPD
// ---------------------------------------------------------------------------

export function trocarTema(): void {
  mutar(
    "Alternar tema",
    (r) => {
      r.preferencias.tema = r.preferencias.tema === "escuro" ? "claro" : "escuro";
    },
    false,
  );
}

export function alternarSidebar(): void {
  mutar(
    "Alternar barra lateral",
    (r) => {
      r.preferencias.sidebarRecolhida = !r.preferencias.sidebarRecolhida;
    },
    false,
  );
}

export function alternarModoReuniao(): void {
  mutar(
    "Alternar modo reunião",
    (r) => {
      r.preferencias.modoReuniao = !r.preferencias.modoReuniao;
    },
    false,
  );
}

export function trocarUsuario(id: ID): void {
  mutar(
    "Trocar usuário",
    (r) => {
      r.usuarioAtualId = id;
    },
    false,
  );
}

export function anonimizarPessoa(id: ID): Resultado {
  if (!permitido("lgpd"))
    return { ok: false, erro: "Apenas administradores anonimizam registros." };
  mutar("Anonimizar titular", (r) => {
    const pessoa = r.pessoas.find((p) => p.id === id);
    if (!pessoa) return;
    pessoa.nome = `Titular anonimizado ${id.slice(-4)}`;
    delete pessoa.email;
    delete pessoa.telefone;
    pessoa.consentimento = {
      whatsapp: false,
      email: false,
      telefone: false,
      atualizadoEm: agora(),
    };
    for (const mensagem of r.mensagens) {
      if (mensagem.audio) mensagem.audio.texto = "[conteúdo anonimizado]";
    }
    evento(r, "lgpd", "pessoa", id, "Titular anonimizado com comprovante");
  });
  return { ok: true, id };
}

// ---------------------------------------------------------------------------
// Importação e exportação
// ---------------------------------------------------------------------------

export interface ResultadoImportacao {
  ok: boolean;
  importId?: string;
  quantidade?: number;
  invalidas?: number;
  erro?: string;
}

export function importarLinhas(linhas: LinhaImportada[]): ResultadoImportacao {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const importId = novoId("im");
  let invalidas = 0;
  const ids: ID[] = [];

  mutar("Importar contatos", (r) => {
    for (const linha of linhas) {
      const telefone = linha.telefone ? normalizarTelefone(linha.telefone) : null;
      const email = linha.email ? normalizarEmail(linha.email) : null;
      if (linha.telefone && !telefone) {
        invalidas += 1;
        continue;
      }
      if (telefone && r.pessoas.some((p) => !p.excluidoEm && p.telefone === telefone)) {
        invalidas += 1;
        continue;
      }
      let empresaId: ID | undefined;
      if (linha.empresa) {
        const existente = r.empresas.find(
          (e) => !e.excluidoEm && e.nome.toLowerCase() === linha.empresa!.toLowerCase(),
        );
        if (existente) empresaId = existente.id;
        else {
          const novaId = novoId("em");
          r.empresas.push({
            id: novaId,
            nome: linha.empresa,
            ...(linha.cnpj ? { cnpj: linha.cnpj } : {}),
            criadoEm: agora(),
            atualizadoEm: agora(),
          });
          empresaId = novaId;
        }
      }
      const id = novoId("pe");
      r.pessoas.push({
        id,
        nome: tituloProprio(linha.nome),
        ...(email ? { email } : {}),
        ...(telefone ? { telefone } : {}),
        ...(linha.cargo ? { cargo: linha.cargo } : {}),
        ...(empresaId ? { empresaId } : {}),
        papeis: [],
        consentimento: { whatsapp: true, email: true, telefone: true, atualizadoEm: agora() },
        criadoEm: agora(),
        atualizadoEm: agora(),
      });
      ids.push(id);
    }
    r.importacoes.push({ id: importId, em: agora(), quantidade: ids.length, pessoaIds: ids });
    evento(r, "importacao", "sistema", importId, `Importação de ${ids.length} contatos`);
  });

  return { ok: true, importId, quantidade: ids.length, invalidas };
}

export function desfazerImportacao(importId: ID): Resultado {
  if (!permitido("editar")) return { ok: false, erro: ERRO_PERMISSAO };
  const registro = estado.importacoes.find((i) => i.id === importId);
  if (!registro) return { ok: false, erro: "Importação não encontrada." };
  mutar("Desfazer importação", (r) => {
    const ids = new Set(registro.pessoaIds);
    r.pessoas = r.pessoas.filter((p) => !ids.has(p.id));
    r.importacoes = r.importacoes.filter((i) => i.id !== importId);
    evento(
      r,
      "importacao",
      "sistema",
      importId,
      `Importação desfeita (${registro.quantidade} contatos)`,
    );
  });
  return { ok: true, id: importId };
}

export function importarCsvTexto(texto: string): ResultadoImportacao {
  const previa = analisarCsv(texto);
  if (previa.linhas.length === 0)
    return { ok: false, erro: "Nenhuma linha válida encontrada no CSV." };
  return importarLinhas(previa.linhas);
}

export function exportarJson(): string {
  return JSON.stringify(estado, null, 2);
}

export function exportarCsv(): string {
  const cabecalho = "nome;email;telefone;cargo;empresa;consentimento_whatsapp";
  const linhas = estado.pessoas
    .filter((p) => !p.excluidoEm)
    .map((p) => {
      const empresa = estado.empresas.find((e) => e.id === p.empresaId)?.nome ?? "";
      return [
        p.nome,
        p.email ?? "",
        p.telefone ?? "",
        p.cargo ?? "",
        empresa,
        p.consentimento.whatsapp ? "sim" : "nao",
      ].join(";");
    });
  return [cabecalho, ...linhas].join("\n");
}

export function limparWorkspace(): void {
  mutar("Limpar dados demonstrativos", (r) => {
    const vazio = criarEstadoInicial(agora());
    r.empresas = [];
    r.pessoas = [];
    r.negocios = [];
    r.conversas = [];
    r.mensagens = [];
    r.notas = [];
    r.atividades = [];
    r.propostas = [];
    r.tickets = [];
    r.lixeira = [];
    r.importacoes = [];
    r.eventos = [];
    r.etapas = vazio.etapas;
    r.motivosPerda = vazio.motivosPerda;
    r.produtos = vazio.produtos;
    r.filas = vazio.filas;
    r.regras = vazio.regras;
  });
}

export function restaurarWorkspaceDemo(): void {
  const novo = criarEstadoInicial(agora());
  novo.preferencias = estado.preferencias;
  novo.usuarioAtualId = estado.usuarioAtualId;
  pilha = [];
  definir(novo);
}

export function reiniciarDesfazer(): void {
  pilha = [];
}

export { pedidoDeOptOut };
