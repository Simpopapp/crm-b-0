// Seletores derivados — nada aqui persiste (PRD §4.2).
import type { Atividade, Conversa, Empresa, Estado, Fila, Negocio, Pessoa, Usuario } from "./types";
import { diferencaEmDias, diferencaEmHoras, ehHoje, moeda } from "./format";
import { semAcento } from "./hygiene";

export type Semaforo = "verde" | "amarelo" | "vermelho";

export function empresaPorId(estado: Estado, id?: string): Empresa | undefined {
  return id ? estado.empresas.find((e) => e.id === id) : undefined;
}

export function pessoaPorId(estado: Estado, id?: string): Pessoa | undefined {
  return id ? estado.pessoas.find((p) => p.id === id) : undefined;
}

export function negocioPorId(estado: Estado, id?: string): Negocio | undefined {
  return id ? estado.negocios.find((n) => n.id === id) : undefined;
}

export function conversaPorId(estado: Estado, id?: string): Conversa | undefined {
  return id ? estado.conversas.find((c) => c.id === id) : undefined;
}

export function usuarioPorId(estado: Estado, id?: string): Usuario | undefined {
  return estado.usuarios.find((u) => u.id === id);
}

export function usuarioAtual(estado: Estado): Usuario {
  return usuarioPorId(estado, estado.usuarioAtualId) ?? estado.usuarios[0]!;
}

export function atividadesDoNegocio(estado: Estado, negocioId: string): Atividade[] {
  return estado.atividades.filter((a) => a.entidade === "negocio" && a.entidadeId === negocioId);
}

export function proximaAtividade(estado: Estado, negocioId: string): Atividade | undefined {
  return atividadesDoNegocio(estado, negocioId)
    .filter((a) => !a.concluidaEm && !a.excluidoEm)
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))[0];
}

export function semaforoNegocio(estado: Estado, negocio: Negocio, agora: string): Semaforo {
  const proxima = proximaAtividade(estado, negocio.id);
  if (!proxima) return "vermelho";
  const horas = diferencaEmHoras(agora, proxima.vencimento);
  if (horas < 0) return "vermelho";
  if (ehHoje(proxima.vencimento, agora) || horas < 24) return "amarelo";
  return "verde";
}

export function diasParado(estado: Estado, negocio: Negocio, agora: string): number {
  const eventos = estado.eventos.filter(
    (e) => e.entidade === "negocio" && e.entidadeId === negocio.id,
  );
  const ultimo = eventos.at(-1)?.em ?? negocio.atualizadoEm;
  return Math.max(0, diferencaEmDias(ultimo, agora));
}

export interface ParcelaSaude {
  rotulo: string;
  delta: number;
}

export function saudeNegocio(
  estado: Estado,
  negocio: Negocio,
  agora: string,
): { valor: number; parcelas: ParcelaSaude[] } {
  const parcelas: ParcelaSaude[] = [{ rotulo: "Base do funil", delta: 50 }];
  const proxima = proximaAtividade(estado, negocio.id);
  parcelas.push(
    proxima
      ? { rotulo: "Próxima atividade marcada", delta: 15 }
      : { rotulo: "Sem próxima atividade", delta: -15 },
  );
  const parado = diasParado(estado, negocio, agora);
  if (parado <= 3) parcelas.push({ rotulo: "Interação recente", delta: 12 });
  else if (parado <= 7) parcelas.push({ rotulo: `${parado} dias sem interação`, delta: 4 });
  else parcelas.push({ rotulo: `${parado} dias parado`, delta: -Math.min(18, parado) });

  if (negocio.empurroes > 0) {
    parcelas.push({
      rotulo: `Data empurrada ${negocio.empurroes}x`,
      delta: -Math.min(12, negocio.empurroes * 4),
    });
  }
  const proposta = estado.propostas.find(
    (p) => p.negocioId === negocio.id && !p.excluidoEm && p.status !== "rascunho",
  );
  if (proposta) {
    parcelas.push({
      rotulo:
        proposta.status === "aceita"
          ? "Proposta aceita"
          : proposta.status === "visualizada"
            ? "Proposta visualizada"
            : "Proposta enviada",
      delta: proposta.status === "aceita" ? 20 : proposta.status === "visualizada" ? 10 : 5,
    });
  }
  const valor = Math.max(
    0,
    Math.min(
      100,
      parcelas.reduce((acc, p) => acc + p.delta, 0),
    ),
  );
  return { valor, parcelas };
}

export interface ItemTimeline {
  id: string;
  em: string;
  tipo: "conversa" | "audio" | "nota" | "atividade" | "campo" | "proposta" | "sistema";
  titulo: string;
  detalhe?: string | undefined;
}

export function timeline(
  estado: Estado,
  entidade: "pessoa" | "empresa" | "negocio",
  id: string,
): ItemTimeline[] {
  const itens: ItemTimeline[] = [];
  const conversas = estado.conversas.filter((c) =>
    entidade === "pessoa" ? c.pessoaId === id : negocioPorId(estado, c.negocioId)?.empresaId === id,
  );
  const conversaIds = new Set(conversas.map((c) => c.id));

  for (const mensagem of estado.mensagens) {
    if (!conversaIds.has(mensagem.conversaId)) continue;
    const deCliente = mensagem.autor === "cliente";
    itens.push({
      id: mensagem.id,
      em: mensagem.em,
      tipo: mensagem.audio ? "audio" : "conversa",
      titulo: mensagem.audio
        ? `Áudio ${Math.floor(mensagem.audio.duracaoSeg / 60)}m${String(
            mensagem.audio.duracaoSeg % 60,
          ).padStart(2, "0")}s${deCliente ? "" : " (enviado)"}`
        : `${deCliente ? "Cliente" : mensagem.celular ? "Celular" : "Você"}: ${mensagem.corpo.slice(
            0,
            90,
          )}`,
      ...(mensagem.audio?.texto ? { detalhe: mensagem.audio.texto.slice(0, 140) } : {}),
    });
  }

  for (const nota of estado.notas) {
    if (nota.entidade !== entidade || nota.entidadeId !== id) continue;
    itens.push({
      id: nota.id,
      em: nota.em,
      tipo: "nota",
      titulo: `Nota interna: ${nota.corpo.slice(0, 80)}`,
      detalhe: nota.mencoes.length ? `Menções: ${nota.mencoes.join(", ")}` : undefined,
    });
  }

  const atividades =
    entidade === "negocio"
      ? estado.atividades.filter((a) => a.entidade === "negocio" && a.entidadeId === id)
      : entidade === "pessoa"
        ? estado.atividades.filter((a) => a.entidade === "pessoa" && a.entidadeId === id)
        : estado.atividades.filter((a) => a.entidade === "empresa" && a.entidadeId === id);
  for (const atividade of atividades) {
    itens.push({
      id: atividade.id,
      em: atividade.concluidaEm ?? atividade.vencimento,
      tipo: "atividade",
      titulo: `${atividade.concluidaEm ? "Concluída" : "Agendada"}: ${atividade.titulo}`,
      detalhe: atividade.tipo,
    });
  }

  for (const evento of estado.eventos) {
    if (evento.entidade !== entidade || evento.entidadeId !== id) continue;
    itens.push({
      id: evento.id,
      em: evento.em,
      tipo: evento.tipo === "campo_alterado" ? "campo" : "sistema",
      titulo: evento.resumo,
      detalhe: evento.ator,
    });
  }

  if (entidade === "negocio") {
    for (const proposta of estado.propostas) {
      if (proposta.negocioId !== id) continue;
      itens.push({
        id: proposta.id,
        em: proposta.criadaEm,
        tipo: "proposta",
        titulo: `Proposta ${proposta.status} · ${moeda(
          proposta.itens.reduce((acc, i) => acc + i.qtd * i.precoCentavos, 0),
        )}`,
      });
    }
  }

  return itens.sort((a, b) => b.em.localeCompare(a.em));
}

export interface LinhaEtapa {
  etapaId: string;
  nome: string;
  cor: string;
  quantidade: number;
  centavos: number;
  wip?: number;
}

export interface Metricas {
  pipelineCentavos: number;
  porEtapa: LinhaEtapa[];
  ganhosCentavos: number;
  perdidosCentavos: number;
  ganhosQtd: number;
  perdidosQtd: number;
  cicloMedioDias: number;
  conversao: number;
  motivos: { nome: string; quantidade: number }[];
  atividadesConcluidas: number;
  atividadesAbertas: number;
  conversasAbertas: number;
  esfriando: number;
}

export function metricas(estado: Estado, agora: string): Metricas {
  const abertos = estado.negocios.filter((n) => n.status === "aberto" && !n.excluidoEm);
  const ganhos = estado.negocios.filter((n) => n.status === "ganho" && !n.excluidoEm);
  const perdidos = estado.negocios.filter((n) => n.status === "perdido" && !n.excluidoEm);

  const porEtapa: LinhaEtapa[] = estado.etapas.map((etapa) => {
    const doEtapa = abertos.filter((n) => n.etapaId === etapa.id);
    return {
      etapaId: etapa.id,
      nome: etapa.nome,
      cor: etapa.cor,
      quantidade: doEtapa.length,
      centavos: doEtapa.reduce((acc, n) => acc + n.valorCentavos, 0),
      ...(etapa.wip === undefined ? {} : { wip: etapa.wip }),
    };
  });

  const ciclos = ganhos
    .filter((n) => n.ganhoEm)
    .map((n) => diferencaEmDias(n.criadoEm, n.ganhoEm ?? n.atualizadoEm));
  const cicloMedioDias = ciclos.length
    ? Math.round(ciclos.reduce((acc, c) => acc + c, 0) / ciclos.length)
    : 0;

  const motivos = estado.motivosPerda
    .map((motivo) => ({
      nome: motivo.nome,
      quantidade: perdidos.filter((n) => n.motivoPerdaId === motivo.id).length,
    }))
    .filter((m) => m.quantidade > 0)
    .sort((a, b) => b.quantidade - a.quantidade);

  const fechados = ganhos.length + perdidos.length;

  return {
    pipelineCentavos: abertos.reduce((acc, n) => acc + n.valorCentavos, 0),
    porEtapa,
    ganhosCentavos: ganhos.reduce((acc, n) => acc + n.valorCentavos, 0),
    perdidosCentavos: perdidos.reduce((acc, n) => acc + n.valorCentavos, 0),
    ganhosQtd: ganhos.length,
    perdidosQtd: perdidos.length,
    cicloMedioDias,
    conversao: fechados ? Math.round((ganhos.length / fechados) * 100) : 0,
    motivos,
    atividadesConcluidas: estado.atividades.filter((a) => a.concluidaEm && !a.excluidoEm).length,
    atividadesAbertas: estado.atividades.filter((a) => !a.concluidaEm && !a.excluidoEm).length,
    conversasAbertas: estado.conversas.filter((c) => !c.excluidoEm && c.status !== "resolvida")
      .length,
    esfriando: abertos.filter((n) => diasParado(estado, n, agora) >= 7).length,
  };
}

export function conversasDaFila(estado: Estado, fila: Fila, agora: string): Conversa[] {
  const abertas = estado.conversas.filter((c) => !c.excluidoEm && c.status !== "resolvida");
  switch (fila.criterio) {
    case "sem_resposta_2h":
      return abertas.filter(
        (c) => c.status === "aguardando" && diferencaEmHoras(c.ultimaMensagemEm, agora) >= 2,
      );
    case "janela_ctwa":
      return abertas.filter(
        (c) => c.janela === "ctwa" && diferencaEmHoras(agora, c.janelaAte) < 48,
      );
    case "esfriando":
      return abertas.filter((c) => {
        const negocio = negocioPorId(estado, c.negocioId);
        return negocio ? diasParado(estado, negocio, agora) >= 7 : false;
      });
    case "sem_proxima_atividade":
      return abertas.filter((c) => {
        const negocio = negocioPorId(estado, c.negocioId);
        return negocio ? !proximaAtividade(estado, negocio.id) : false;
      });
    case "aguardando_cliente":
      return abertas.filter((c) => c.status === "aguardando");
    default:
      return abertas;
  }
}

export function franquia(estado: Estado): { usadas: number; limite: number; pct: number } {
  const { mensagensUsadas, franquiaMensal } = estado.preferencias;
  return {
    usadas: mensagensUsadas,
    limite: franquiaMensal,
    pct: franquiaMensal ? Math.min(100, Math.round((mensagensUsadas / franquiaMensal) * 100)) : 0,
  };
}

export interface Contadores {
  conversas: number;
  criticas: number;
  esfriando: number;
  tarefas: number;
  pipelineCentavos: number;
}

export function contadores(estado: Estado, agora: string): Contadores {
  const abertas = estado.conversas.filter((c) => !c.excluidoEm && c.status !== "resolvida");
  const m = metricas(estado, agora);
  return {
    conversas: abertas.length,
    criticas: abertas.filter((c) => c.janela === "ctwa" || c.status === "nova").length,
    esfriando: m.esfriando,
    tarefas: estado.atividades.filter(
      (a) => !a.concluidaEm && !a.excluidoEm && a.vencimento <= agora,
    ).length,
    pipelineCentavos: m.pipelineCentavos,
  };
}

export interface ResultadoBusca {
  tipo: "Pessoa" | "Empresa" | "Negócio" | "Conversa" | "Áudio";
  id: string;
  titulo: string;
  subtitulo: string;
  rota: string;
}

export function buscar(estado: Estado, consulta: string): ResultadoBusca[] {
  const termo = semAcento(consulta.trim());
  if (!termo) return [];
  const resultados: ResultadoBusca[] = [];

  for (const pessoa of estado.pessoas) {
    if (pessoa.excluidoEm) continue;
    const alvo = semAcento(
      `${pessoa.nome} ${pessoa.email ?? ""} ${pessoa.telefone ?? ""} ${pessoa.cargo ?? ""}`,
    );
    if (alvo.includes(termo)) {
      resultados.push({
        tipo: "Pessoa",
        id: pessoa.id,
        titulo: pessoa.nome,
        subtitulo: [pessoa.cargo, empresaPorId(estado, pessoa.empresaId)?.nome]
          .filter(Boolean)
          .join(" · "),
        rota: "/contatos",
      });
    }
  }

  for (const empresa of estado.empresas) {
    if (empresa.excluidoEm) continue;
    const alvo = semAcento(`${empresa.nome} ${empresa.cnpj ?? ""} ${empresa.setor ?? ""}`);
    if (alvo.includes(termo)) {
      resultados.push({
        tipo: "Empresa",
        id: empresa.id,
        titulo: empresa.nome,
        subtitulo: [empresa.setor, empresa.cidade].filter(Boolean).join(" · "),
        rota: "/contatos",
      });
    }
  }

  for (const negocio of estado.negocios) {
    if (negocio.excluidoEm) continue;
    const alvo = semAcento(
      `${negocio.titulo} ${empresaPorId(estado, negocio.empresaId)?.nome ?? ""}`,
    );
    if (alvo.includes(termo)) {
      resultados.push({
        tipo: "Negócio",
        id: negocio.id,
        titulo: negocio.titulo,
        subtitulo: `${moeda(negocio.valorCentavos)} · ${
          estado.etapas.find((e) => e.id === negocio.etapaId)?.nome ?? ""
        }`,
        rota: "/pipeline",
      });
    }
  }

  for (const conversa of estado.conversas) {
    if (conversa.excluidoEm) continue;
    const pessoa = pessoaPorId(estado, conversa.pessoaId);
    if (!pessoa) continue;
    if (semAcento(pessoa.nome).includes(termo)) {
      resultados.push({
        tipo: "Conversa",
        id: conversa.id,
        titulo: pessoa.nome,
        subtitulo: conversa.canal === "whatsapp" ? "WhatsApp" : conversa.canal,
        rota: "/conversas",
      });
    }
  }

  for (const mensagem of estado.mensagens) {
    if (!mensagem.audio?.texto) continue;
    if (semAcento(mensagem.audio.texto).includes(termo)) {
      const conversa = conversaPorId(estado, mensagem.conversaId);
      const pessoa = pessoaPorId(estado, conversa?.pessoaId);
      resultados.push({
        tipo: "Áudio",
        id: mensagem.id,
        titulo: pessoa?.nome ?? "Áudio transcrito",
        subtitulo: mensagem.audio.texto.slice(0, 90),
        rota: "/conversas",
      });
    }
  }

  return resultados.slice(0, 12);
}
