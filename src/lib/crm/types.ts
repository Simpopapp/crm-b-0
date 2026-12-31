// Modelo de dados da Etapa 1 — ver .opencode/prd-project1.md §4.
// Regra: dinheiro em centavos (ADR-07), datas em ISO 8601 UTC (ADR-08).

export type ID = string;

export type Papel = "admin" | "membro" | "visualizador";

export type Canal = "whatsapp" | "email" | "telefone";

/** Canais de conversa (Etapa 2 — F13): telefone não é canal de inbox. */
export type CanalConversa = "whatsapp" | "instagram" | "webchat" | "email";

export interface NumeroCanal {
  id: ID;
  rotulo: string;
  canal: CanalConversa;
  identidade: string;
  franquiaMensal: number;
  mensagensUsadas: number;
  ativo: boolean;
}

export interface Turno {
  id: ID;
  /** 0 = domingo … 6 = sábado */
  dia: number;
  inicio: string;
  fim: string;
}

export interface Feriado {
  id: ID;
  /** AAAA-MM-DD */
  data: string;
  nome: string;
}

export interface Operacao {
  slaPrimeiraRespostaMin: number;
  slaProximaRespostaMin: number;
  turnos: Turno[];
  feriados: Feriado[];
}

export type PapelComite =
  "decisor" | "financeiro" | "tecnico" | "influenciador" | "champion" | "bloqueador";

export interface Consentimento {
  whatsapp: boolean;
  email: boolean;
  telefone: boolean;
  atualizadoEm: string;
}

export interface Empresa {
  id: ID;
  nome: string;
  cnpj?: string;
  dominio?: string;
  setor?: string;
  porte?: "MEI" | "Micro" | "Pequena" | "Média" | "Grande";
  cidade?: string;
  uf?: string;
  matrizId?: ID;
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm?: string;
}

export interface Pessoa {
  id: ID;
  nome: string;
  email?: string;
  telefone?: string;
  cargo?: string;
  empresaId?: ID;
  papeis: PapelComite[];
  consentimento: Consentimento;
  criadoEm: string;
  atualizadoEm: string;
  excluidoEm?: string;
}

export type StatusNegocio = "aberto" | "ganho" | "perdido" | "pausado";

export interface Negocio {
  id: ID;
  titulo: string;
  pessoaId?: ID;
  empresaId?: ID;
  valorCentavos: number;
  etapaId: ID;
  status: StatusNegocio;
  motivoPerdaId?: ID;
  fechamentoPrevisto: string;
  empurroes: number;
  origem: string;
  donoId: ID;
  prioridade?: "baixa" | "media" | "alta";
  criadoEm: string;
  atualizadoEm: string;
  ganhoEm?: string;
  excluidoEm?: string;
}

export type StatusConversa = "nova" | "em_atendimento" | "aguardando" | "adiada" | "resolvida";
export type JanelaConversa = "ctwa" | "servico" | "fechada";

export interface Conversa {
  id: ID;
  canal: CanalConversa;
  canalId?: ID;
  pessoaId?: ID;
  negocioId?: ID;
  status: StatusConversa;
  janela: JanelaConversa;
  janelaAte: string;
  naoLidas: number;
  snoozeAte?: string;
  ultimaMensagemEm: string;
  filaId?: ID;
  donoId: ID;
  excluidoEm?: string;
}

export interface Transcricao {
  status: "pendente" | "pronta";
  texto: string;
  duracaoSeg: number;
}

export interface Mensagem {
  id: ID;
  conversaId: ID;
  autor: "cliente" | "usuario" | "sistema";
  corpo: string;
  em: string;
  celular?: boolean;
  audio?: Transcricao;
}

export interface NotaInterna {
  id: ID;
  entidade: "pessoa" | "empresa" | "negocio" | "conversa" | "ticket";
  entidadeId: ID;
  autorId: ID;
  corpo: string;
  mencoes: string[];
  em: string;
}

export type TipoAtividade = "ligacao" | "reuniao" | "tarefa" | "email";

export interface Atividade {
  id: ID;
  tipo: TipoAtividade;
  titulo: string;
  entidade: "pessoa" | "empresa" | "negocio";
  entidadeId: ID;
  vencimento: string;
  concluidaEm?: string;
  donoId: ID;
  excluidoEm?: string;
}

export interface Produto {
  id: ID;
  nome: string;
  precoCentavos: number;
  recorrencia: "unico" | "mensal" | "anual";
  ativo: boolean;
}

export type StatusProposta = "rascunho" | "enviada" | "visualizada" | "aceita" | "recusada";

export interface ItemProposta {
  produtoId: ID;
  qtd: number;
  precoCentavos: number;
}

export interface Proposta {
  id: ID;
  negocioId: ID;
  itens: ItemProposta[];
  status: StatusProposta;
  validade: string;
  criadaEm: string;
  excluidoEm?: string;
}

export interface Ticket {
  id: ID;
  assunto: string;
  pessoaId?: ID;
  empresaId?: ID;
  status: "aberto" | "em_analise" | "aguardando" | "resolvido";
  prioridade: "baixa" | "media" | "alta";
  criadoEm: string;
  excluidoEm?: string;
}

export type CriticoFila =
  "sem_resposta_2h" | "janela_ctwa" | "esfriando" | "sem_proxima_atividade" | "aguardando_cliente";

export interface Fila {
  id: ID;
  nome: string;
  criterio: CriticoFila;
  cor: "primary" | "success" | "warning" | "danger";
}

export type GatilhoRegra = "negocio_criado" | "conversa_sem_resposta" | "atividade_vencida";
export type AcaoRegra = "criar_tarefa" | "marcar_aguardando" | "notificar";

export interface Regra {
  id: ID;
  nome: string;
  quando: GatilhoRegra;
  faca: AcaoRegra;
  ativa: boolean;
  execucoes: number;
}

export interface Funil {
  id: ID;
  nome: string;
  descricao: string;
  ativo: boolean;
}

export type ExigenciaGate =
  "valor" | "contato" | "proposta_enviada" | "proxima_atividade" | "qualificado";

export interface GateEtapa {
  exige: ExigenciaGate[];
  descricao: string;
}

export interface Etapa {
  id: ID;
  funilId: ID;
  nome: string;
  wip?: number;
  cor: "neutral" | "primary" | "success" | "warning" | "danger";
  gate?: GateEtapa;
}

// --- Automação (F14) -------------------------------------------------------

export type GatilhoAutomacao =
  | "negocio_criado"
  | "etapa_movida"
  | "mensagem_recebida"
  | "atividade_vencida"
  | "proposta_visualizada";

export type CampoCondicao =
  "valor_min" | "etapa" | "origem" | "canal" | "dias_parado" | "sem_proxima_atividade";

export interface CondicaoAutomacao {
  campo: CampoCondicao;
  valor: string;
}

export type TipoAcaoAutomacao =
  "criar_atividade" | "mover_etapa" | "notificar" | "registrar_nota" | "definir_prioridade";

export interface AcaoAutomacao {
  tipo: TipoAcaoAutomacao;
  alvo?: string;
  horas?: number;
}

export interface Automacao {
  id: ID;
  nome: string;
  descricao: string;
  ativa: boolean;
  gatilho: GatilhoAutomacao;
  condicoes: CondicaoAutomacao[];
  acoes: AcaoAutomacao[];
  execucoes: number;
  falhas: number;
  ultimaExecucaoEm?: string;
}

export interface ExecucaoAutomacao {
  id: ID;
  automacaoId: ID;
  automacaoNome: string;
  em: string;
  entidade: "negocio" | "conversa";
  entidadeId: ID;
  rotulo: string;
  status: "aplicada" | "falha";
  detalhe: string;
  profundidade: number;
}

export interface MotivoPerda {
  id: ID;
  nome: string;
}

export type TipoEvento =
  | "registro_criado"
  | "campo_alterado"
  | "etapa_movida"
  | "mensagem_enviada"
  | "mensagem_recebida"
  | "audio_transcrito"
  | "nota_interna"
  | "atividade_concluida"
  | "conversa_adiada"
  | "proposta_criada"
  | "proposta_aceita"
  | "registro_excluido"
  | "registro_restaurado"
  | "importacao"
  | "lgpd"
  | "regra_executada"
  | "automacao_executada"
  | "automacao_falhou"
  | "gate_bloqueado"
  | "canal_alterado"
  | "sla_configurado";

export interface Evento {
  id: ID;
  tipo: TipoEvento;
  em: string;
  ator: string;
  entidade:
    "pessoa" | "empresa" | "negocio" | "conversa" | "proposta" | "ticket" | "atividade" | "sistema";
  entidadeId: ID;
  resumo: string;
  dados?: Record<string, string | number | boolean>;
}

export interface Usuario {
  id: ID;
  nome: string;
  email: string;
  papel: Papel;
}

export interface ItemLixeira {
  entidade: "pessoa" | "empresa" | "negocio" | "conversa" | "atividade" | "proposta" | "ticket";
  id: ID;
  rotulo: string;
  excluidoEm: string;
  snapshot: unknown;
  autor: string;
}

export interface Preferencias {
  tema: "claro" | "escuro";
  sidebarRecolhida: boolean;
  modoReuniao: boolean;
  franquiaMensal: number;
  mensagensUsadas: number;
}

export interface Estado {
  schemaVersion: number;
  funis: Funil[];
  etapas: Etapa[];
  motivosPerda: MotivoPerda[];
  numeros: NumeroCanal[];
  operacao: Operacao;
  automacoes: Automacao[];
  execucoes: ExecucaoAutomacao[];
  empresas: Empresa[];
  pessoas: Pessoa[];
  negocios: Negocio[];
  conversas: Conversa[];
  mensagens: Mensagem[];
  notas: NotaInterna[];
  atividades: Atividade[];
  produtos: Produto[];
  propostas: Proposta[];
  tickets: Ticket[];
  filas: Fila[];
  regras: Regra[];
  eventos: Evento[];
  lixeira: ItemLixeira[];
  usuarios: Usuario[];
  usuarioAtualId: ID;
  preferencias: Preferencias;
  importacoes: { id: ID; em: string; quantidade: number; pessoaIds: ID[] }[];
}

export type Acao = "ver" | "editar" | "excluir" | "exportar" | "gerir_usuarios" | "lgpd";
