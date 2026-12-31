# PRD — Plataforma Unificada de CRM (projeto 1)

> **Papel deste arquivo:** o COMO. Decisões técnicas, escopo por fase e critérios de aceite.
> **Fonte de escopo (o QUÊ/POR QUÊ):** `.opencode/project1.md` — prevalece em qualquer divergência de escopo.
> **Ordem de execução:** `.opencode/roadmap-proj1.md`.
> **Versão:** 1.0 — derivada do planejamento "Divisão Lógica de Desenvolvimento em 3 Etapas" + "Mapa Completo de Produto".

---

## 1. Contexto

O planejamento define uma plataforma única de relacionamento e receita (CRM + inbox omnichannel + pipeline + propostas + pós-venda + IA) dividida em três etapas lineares:

1. **Etapa 1 — Base:** CRM determinístico completo e utilizável sozinho.
2. **Etapa 2 — Expansão:** omnichannel pleno, automação visual, telefonia, fechamento (CPQ/Sala/assinatura/PIX), IA co-piloto, pós-venda, campo, RBAC.
3. **Etapa 3 — Refinamentos:** agentes autônomos, inteligência de receita, grafo relacional, escala corporate.

Este PRD cobre **a Etapa 1 em profundidade de implementação** e registra o escopo das Etapas 2 e 3 como fases futuras do mesmo produto (sem implementá-las neste remix), porque a Etapa 1 é a fundação de contratos que as outras duas consomem.

---

## 2. Estado real do repositório (verificado no código)

| Item | Realidade confirmada |
| --- | --- |
| Framework | TanStack Start v1 (`@tanstack/react-start` 1.168), React 19, Vite 8 |
| Rotas | File-based em `src/routes/`, árvore gerada em `src/routeTree.gen.ts` (intocável) |
| Estilo | Tailwind v4 via `src/styles.css` (`@theme inline` + tokens oklch), sem `tailwind.config.js` |
| UI base | catálogo shadcn/Radix em `src/components/ui/` (46 componentes), `lucide-react`, `sonner`, `recharts`, `date-fns`, `zod` |
| Estado atual da app | `src/routes/index.tsx` é o placeholder do scaffold; nenhuma rota de produto existe |
| Backend | Nenhum. Não há banco, auth nem server functions implementadas; o runtime do servidor é Worker-compatível |
| Testes | Vitest + Testing Library (`src/test/`), um teste de roteamento |
| Conteúdo de produto | `src/routes/index.tsx` precisa ser substituído pela primeira entrega real |

**Consequência de projeto:** a Etapa 1 será entregue como **aplicação cliente-first com kernel de domínio persistido localmente** (ver ADR-02), e não como CRUD sobre um banco remoto. O contrato de dados é desenhado para que a troca do adaptador de persistência por API/servidor não exija reescrever as telas.

---

## 3. Decisões técnicas (ADRs)

### ADR-01 — Design system próprio, tokens semânticos
A identidade visual é definida neste projeto, não herdada do scaffold.
- **Direção:** *Grafite & Citron* — cockpit denso, superfícies grafite frias, acento citron ácido reservado para ação primária e foco, âmbar exclusivo para conteúdo interno (nota interna), verde/amarelo/vermelho exclusivos para semântica de próxima atividade/SLA.
- **Tipografia:** uma única família sem serifa de UI (Inter via `<link>` no `__root`), com escala compacta (`11–13px` para dados, `15–22px` para títulos), `font-variant-numeric: tabular-nums` em todo número de dinheiro/data.
- **Regra:** nenhuma cor literal em componente; tudo via token (`bg-background`, `text-muted-foreground`, `border-border`, `text-primary`...). Modo claro e escuro obrigatórios e equivalentes em contraste (AA).
- **Densidade:** linhas de 32–36px em listas, cartões de 8px de raio, bordas de 1px em `--border`; sombras só em overlays.

### ADR-02 — Kernel de domínio cliente-first com adaptador de persistência
- Um único `store` observável (`useSyncExternalStore`) mantém o estado da aplicação em memória e persiste em `localStorage` com `schemaVersion`.
- Toda mutação passa por **ações nomeadas** que: (a) aplicam atualização otimista, (b) registram evento no **barramento único de eventos**, (c) empurram um passo no **histórico de desfazer**.
- O store é acessado por hooks (`useCrm()`, seletores), nunca por componentes que escrevem direto no `localStorage`.
- **Troca futura:** substituir o módulo de persistência por server functions/API sem tocar em telas (mesma interface `Repository`).
- **Justificativa:** o ambiente não oferece banco; a Etapa 1 precisa ser demonstrável de ponta a ponta hoje, sem inventar infraestrutura.

### ADR-03 — Barramento único de eventos imutável
- Cada evento: `{ id, tipo, em, ator, entidade, entidadeId, dados }`, append-only, sem update/delete.
- É a base da linha do tempo unificada, do histórico campo a campo, das filas inteligentes e (Etapa 2) das automações.
- Nenhuma tela escreve na timeline diretamente: ela é derivada dos eventos + mensagens + atividades.

### ADR-04 — Pilha de precedência estrutural (esqueleto)
Ordem fixa implementada como constante e respeitada por qualquer motor de escrita:
`1 Validação/Higiene → 2 Estado (transições) → 3 Automação → 4 Agentes`.
Na Etapa 1 apenas as camadas 1 e 2 têm efeito real; 3 e 4 existem como contrato documentado e como 3 regras simples "quando X, faça Y" (camada 3 limitada).

### ADR-05 — Higiene antes de qualquer escrita
Validação e normalização são **funções puras** aplicadas na entrada de todo formulário/importação, antes de o registro existir no store. Nenhum enriquecimento, automação ou IA pode rodar sobre registro inválido.

### ADR-06 — Simuladores locais explicitamente rotulados
Canais externos (WhatsApp oficial, e-mail IMAP/OAuth, transcrição de áudio) **não** são conectados neste remix. Para que a Etapa 1 seja operável e verificável:
- a inbox trabalha com conversas semeadas e mensagens enviadas pelo próprio usuário (persistidas no store);
- a transcrição de áudio é um **simulador determinístico local** que produz texto PT-BR a partir de um catálogo de falas e é sempre rotulado como demonstração na UI;
- nenhuma tela afirma conexão real com a API oficial enquanto não existir integração.

### ADR-07 — Dinheiro em centavos
Todos os valores monetários são inteiros em centavos (`valorCentavos`) e formatados com `Intl.NumberFormat('pt-BR', { currency: 'BRL' })`. Nenhum float em soma de pipeline.

### ADR-08 — Datas em ISO + helpers de fuso
Persistência em ISO 8601 UTC; exibição e agrupamento em `America/Sao_Paulo` via `date-fns`. "Hoje", "atrasado" e "esfriando" são calculados com dia útil local, nunca com `new Date()` cru em render de SSR.

### ADR-09 — Acessibilidade como requisito, não polimento
Foco visível em todos os controles, navegação por teclado nas listas e no funil, rótulos ARIA nos ícones-ação, contraste AA nos dois temas, `prefers-reduced-motion` respeitado.

### ADR-10 — Sem dependências novas
A Etapa 1 usa apenas o que já está no `package.json`. Drag-and-drop do Kanban é implementado com eventos nativos de HTML5, não com biblioteca nova.

---

## 4. Modelo de dados (Etapa 1)

### 4.1 Entidades canônicas

| Entidade | Campos essenciais | Ciclo |
| --- | --- | --- |
| `Empresa` | `id`, `nome`, `cnpj?`, `dominio?`, `setor?`, `porte?`, `cidade?`, `uf?`, `matrizId?` (auto-relação matriz/filial), `criadoEm`, `atualizadoEm` | ativa / arquivada / na lixeira |
| `Pessoa` | `id`, `nome`, `email?`, `telefone?` (E.164 `+55`), `cargo?`, `empresaId?`, `papeis[]` (decisor, financeiro, técnico, influenciador, champion, bloqueador), `consentimento` por canal, `criadoEm` | ativa / descadastrada (opt-out) / lixeira |
| `Negocio` | `id`, `titulo`, `pessoaId?`, `empresaId?`, `valorCentavos`, `etapaId`, `status` (`aberto`/`ganho`/`perdido`/`pausado`), `motivoPerdaId?`, `fechamentoPrevisto` (data), `empurroes` (contador), `origem`, `donoId`, `saude?` | `Aberto → Ganho / Perdido / Pausado → Reaberto` |
| `Conversa` | `id`, `canal` (`whatsapp`/`email`/`webchat`), `pessoaId?`, `negocioId?`, `status` (`nova`/`em_atendimento`/`aguardando`/`adiada`/`resolvida`), `janela` (`ctwa`/`servico`/`fechada`), `naoLidas`, `snoozeAte?`, `ultimaMensagemEm`, `filaId?` | reabre sozinha ao receber mensagem |
| `Mensagem` | `id`, `conversaId`, `autor` (`cliente`/`usuario`/`sistema`), `corpo`, `em`, `celular?` (eco), `audio?` (`{duracaoSeg, transcricao, status}`) | imutável |
| `NotaInterna` | `id`, `entidade`, `entidadeId`, `autorId`, `corpo`, `mencoes[]`, `em` | imutável (editável só pelo autor) |
| `Atividade` | `id`, `tipo` (`ligacao`/`reuniao`/`tarefa`/`email`), `titulo`, `entidade`/`entidadeId`, `vencimento`, `concluidaEm?`, `donoId` | `pendente → concluída` |
| `Produto` | `id`, `nome`, `precoCentavos`, `recorrencia` (`unico`/`mensal`/`anual`), `ativo` | ativo / inativo |
| `Proposta` | `id`, `negocioId`, `itens[]` (`produtoId`, `qtd`, `precoCentavos`), `status` (`rascunho`/`enviada`/`visualizada`/`aceita`/`recusada`), `validade`, `criadaEm` | ciclo próprio |
| `Ticket` | `id`, `assunto`, `pessoaId?`, `empresaId?`, `status` (`aberto`/`em_analise`/`aguardando`/`resolvido`), `prioridade` | ciclo próprio |
| `Fila` | `id`, `nome`, `regra` (critérios declarativos), `cor` | dinâmica (não guarda ids) |
| `Regra` | `id`, `nome`, `quando` (gatilho), `faca` (ação), `ativa` | ativa / inativa |
| `Evento` | ver ADR-03 | imutável |
| `Usuario` | `id`, `nome`, `papel` (`admin`/`membro`/`visualizador`), `email` | — |
| `ItemLixeira` | `{ entidade, id, excluidoEm, snapshot, autor }` | 30 dias |

### 4.2 Campos derivados (calculados, nunca persistidos)
- `proximaAtividade` → `{ em, tipo } | null`; `semaforo` → `verde` (futura) / `amarelo` (hoje ou esfriando) / `vermelho` (atrasada ou ausente).
- `diasParado` → dias desde o último evento de qualquer tipo ligado ao negócio.
- `saude` (0–100) → soma/subtração explicável: próxima atividade marcada (+), interação recente (+), dias parado (−), empurrões de data (−), proposta visualizada (+). Cada parcela é exibida na ficha.
- `janelaRestante` → horas até fechar a janela de 24h/7d da conversa.

### 4.3 Relacionamentos e integridade
- `Empresa 1:N Pessoa`; `Empresa 1:N Negocio`; `Pessoa N:N Negocio` (comitê); `Conversa N:1 Pessoa`; `Negocio 1:N Proposta`; `Ticket N:1 Pessoa`.
- Exclusão é **soft** (`excluidoEm`): vínculos permanecem resolvíveis enquanto o item está na lixeira, e o restore devolve o registro ao estado anterior com a timeline intacta.

---

## 5. Motor de higiene (implementação)

### 5.1 Telefone brasileiro (+55)
1. Remover tudo que não é dígito.
2. Descartar prefixo `55` duplicado (`5555...`).
3. Se o número tiver DDD + 8 dígitos e o primeiro dígito do assinante for `6–9`, inserir o nono dígito.
4. Se tiver DDD + 9 dígitos e o segundo dígito do assinante não for `9`, remover o nono dígito.
5. Formato canônico: `+55DDXXXXXXXXX` (celular) ou `+55DDXXXXXXXX` (fixo).
6. **Chave de deduplicação:** os 11 dígitos nacionais sem o `+55`, garantindo que `11 8765-4321` e `+55 11 98765-4321` colidam.

### 5.2 CPF / CNPJ
- CPF: 11 dígitos, rejeitar sequências repetidas, validar os dois dígitos verificadores (módulo 11).
- CNPJ: 14 dígitos, validar os dois dígitos verificadores com pesos 2–9.
- Entrada aceita máscara; saída formatada (`000.000.000-00`, `00.000.000/0000-00`).
- Valor inválido bloqueia o salvamento com mensagem específica (nunca silenciosa).

### 5.3 E-mail
- `trim` + minúsculas; regex pragmática; descarte de domínios descartáveis conhecidos; alerta (não bloqueio) para e-mail genérico (`contato@`, `info@`).

### 5.4 CEP e endereço
- 8 dígitos; preenchimento de cidade/UF por tabela local mínima (faixas de CEP por região) — sem chamada de rede, com indicação de que o preenchimento é aproximado quando o CEP não estiver na tabela.

### 5.5 Padronização de texto
- Nome próprio: capitalização por palavra, preservando conectores (`de`, `da`, `dos`, `e`) e siglas conhecidas.
- Cidade/UF: UF sempre maiúscula de 2 letras; cidade em Title Case.
- Título de negócio: capitaliza a primeira letra e mantém o restante como digitado.

### 5.6 Duplicatas na criação
- Comparar contra a base por: telefone normalizado, e-mail normalizado e CNPJ.
- Ao detectar: mostrar aviso bloqueante-suave com o registro existente e as opções **Abrir existente** ou **Criar mesmo assim** (decisão registrada em evento).

### 5.7 Importação CSV (Etapa 1)
- Parser próprio (sem dependência): detecta delimitador (`,`/`;`/`\t`), respeita aspas, mapeia colunas por heurística de cabeçalho (`nome`, `telefone`, `email`, `cnpj`, `empresa`, `valor`).
- Prévia obrigatória com contagem de linhas válidas, inválidas e duplicadas antes de confirmar.
- Importação aplica o mesmo pipeline de higiene; grava um `importId` que permite **desfazer em 1 clique**.

---

## 6. Kernel de estado, eventos, desfazer e lixeira

- **Store:** `{ schemaVersion, empresas, pessoas, negocios, conversas, mensagens, notas, atividades, produtos, propostas, tickets, filas, regras, eventos, lixeira, usuarioAtual, preferencias }`.
- **Ações nomeadas** (exemplos): `criarPessoa`, `atualizarNegocio`, `moverNegocio`, `enviarMensagem`, `transcreverAudio`, `concluirAtividade`, `adiarConversa`, `excluirRegistro`, `restaurarRegistro`, `desfazer`, `importarPessoas`.
- **Histórico de desfazer:** pilha de snapshots inversos com rótulo legível ("Mover negócio para Proposta"); limite de 20 passos; `Cmd/Ctrl+Z` executa o último.
- **Lixeira:** 30 dias, com snapshot completo e vínculos; restauração recoloca o registro no mesmo lugar da timeline.
- **Histórico campo a campo:** cada `atualizar*` grava eventos `campo_alterado` com valor anterior/novo/autor.
- **Persistência:** `localStorage` chave `crm.estado.v1`; gravação debounced; em falha de quota, degrada para memória e avisa na UI (nunca perde a sessão silenciosamente).
- **Semeadura:** primeira execução popula um workspace demonstrativo realista (empresas, pessoas, negócios em etapas diferentes, conversas com áudio, atividades de hoje, propostas, tickets) e oferece remoção em 1 clique.

---

## 7. Design system e padrões de UI

### 7.1 Tokens obrigatórios
`background`, `foreground`, `card`, `popover`, `primary` (citron), `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, `sidebar*`, `chart-1..5`, mais os semânticos de produto: `success`, `warning`, `danger`, `internal` (âmbar de nota interna), `sla` (gradiente de janela).

### 7.2 Componentes de produto (novos, em `src/components/crm/`)
`AppShell` (sidebar + topbar), `CommandPalette`, `NotificationsMenu`, `RecordDrawer` (ficha 360 em gaveta), `Timeline`, `EntityAvatar`, `StageBadge`, `SemaphoreDot`, `MoneyText`, `AudioBubble`, `InternalNote`, `EmptyState`, `PageHeader`, `DataList`, `HealthMeter`.

### 7.3 Regras de tela
- Nenhum estado vazio diz apenas "sem dados": uma linha de explicação + uma ação primária.
- Toda ação destrutiva é reversível (desfazer ou lixeira) e diz isso no toast.
- Feedback otimista: mutações refletem na UI no mesmo frame; nenhum spinner em ação local.
- Números alinhados à direita em tabelas e cartões; datas relativas com `title` absoluto.
- Ficha 360 abre em gaveta por cima da lista (nunca perde o contexto de origem).

---

## 8. Navegação, atalhos e paleta de comandos

- **Sidebar:** Meu Dia · Conversas · Pipeline · Contatos · Filas · Agenda · Propostas · Relatórios · Configurações. Recolhível, com contadores apenas para urgência real.
- **Topbar:** busca/paleta (`Ctrl/Cmd+K`), `+ Novo`, alternador de tema, notificações, perfil.
- **Atalhos globais:** `J/K` navega na lista ativa · `R` responder · `I` nota interna · `N` novo · `S` mudar etapa · `E` concluir · `H` adiar · `Cmd/Ctrl+Z` desfazer · `G`+letra salta entre módulos (`G D`, `G C`, `G P`, `G F`).
- **Paleta:** busca tolerante a acentos em pessoas, empresas, negócios, telefones, e-mails e **texto de áudios transcritos**; resultados agrupados por entidade; ações no topo ("Criar negócio", "Abrir leads sem resposta", "Alternar tema").

---

## 9. Escopo por fase e critérios de aceite

### Fase 1 — Fundação visual e shell
Entregáveis: tokens claro/escuro em `styles.css`; `AppShell` com sidebar recolhível; topbar; roteamento de todos os módulos; `EmptyState`; `Toaster` montado; metadados `head()` próprios por rota.
Aceite: todas as rotas do menu existem e renderizam sem erro; tema alterna sem FOUC perceptível; nenhuma cor literal em componentes; navegação por teclado alcança todos os itens do menu.

### Fase 2 — Kernel de dados, higiene e segurança de registros
Entregáveis: tipos; store persistido; barramento de eventos; higiene (5.1–5.5); dedup na criação; lixeira; desfazer; histórico campo a campo; semeadura.
Aceite: criar pessoa com telefone `11 8765-4321` e outra com `+55 11 98765-4321` dispara aviso de duplicata; CPF/CNPJ inválido bloqueia com mensagem; excluir e restaurar preserva timeline; `Cmd+Z` reverte a última mutação.

### Fase 3 — Meu Dia
Entregáveis: mesa de execução com blocos Crítico / Aguardando retorno / Esfriando / Agenda de hoje / Ritmo do período; ações diretas (responder, ligar, abrir ficha).
Aceite: cada bloco deriva de dados reais do store; ações mudam o estado (responder muda status da conversa, concluir tarefa remove da agenda); nenhum bloco vazio sem ação.

### Fase 4 — Pipeline
Entregáveis: Kanban com colunas por etapa, somatório bruto, WIP, swimlanes por dono, semáforo de próxima atividade, alerta de rotting, arraste entre etapas; visão Lista; visão Calendário; gaveta da ficha.
Aceite: arrastar cartão move a etapa e grava evento + desfazer; somatórios batem com a soma dos cartões; cartão sem próxima atividade mostra vermelho.

### Fase 5 — Conversas (inbox)
Entregáveis: três colunas (filas/filtros, thread, ficha viva); bolha de áudio com player de velocidade e transcrição; nota interna âmbar com `@menção`; respostas rápidas `/atalho`; medidor de janela/franquia; snooze; envio de mensagem persistido.
Aceite: enviar mensagem aparece na thread e na timeline e grava evento; nota interna é visualmente distinta e marcada como "visível somente à equipe"; transcrição simulada preenche o texto e fica buscável na paleta.

### Fase 6 — Contatos e Empresas + ficha 360
Entregáveis: listas com busca/filtros; criação com higiene; vínculos matriz/filial; gaveta 360 com dados, vínculos, timeline filtrável e saúde explicável.
Aceite: criar empresa/pessoa com dados válidos aparece nas listas; ficha mostra timeline cronológica com filtros funcionando; vínculos navegam entre registros.

### Fase 7 — Filas inteligentes e regras simples
Entregáveis: até 3 filas com critérios declarativos e contagem ao vivo; 3 regras "quando X, faça Y" com execução local e log.
Aceite: fila "sem resposta há 2h" lista exatamente as conversas correspondentes; desativar regra impede a ação; execução gera evento.

### Fase 8 — Agenda e Tarefas
Entregáveis: calendário mensal próprio; lista de tarefas por dia; criação rápida; conclusão; vínculo a negócio/pessoa.
Aceite: tarefa criada hoje aparece na agenda e no Meu Dia; concluir reflete em ambos.

### Fase 9 — Catálogo e Propostas
Entregáveis: catálogo de produtos; criação de proposta a partir do negócio com itens e total; status; link/PDF visual (impressão do navegador).
Aceite: total calculado em centavos corretamente; proposta enviada muda status do negócio quando aceita; impressão gera documento legível.

### Fase 10 — Relatórios
Entregáveis: painel comercial com conversão por etapa, ganho/perdido, ciclo médio, motivos de perda e atividades; gráficos com `recharts` e tokens de cor.
Aceite: métricas derivam do store e reagem a mudanças; eixos e legendas legíveis nos dois temas.

### Fase 11 — Configurações, papéis e LGPD
Entregáveis: perfil/tema; papéis (Admin/Membro/Visualizador) com efeito real de leitura/escrita; consentimento por canal; opt-out por palavra-chave; exportação integral JSON/CSV; anonimização em 1 clique; importação CSV com prévia e desfazer.
Aceite: Visualizador não consegue mutar (controles desabilitados + guarda no store); exportação contém todas as entidades; importação mostra prévia e pode ser desfeita.

### Fase 12 — Gates de qualidade
Entregáveis: `tsc --noEmit` limpo; build de produção verde; testes Vitest cobrindo higiene, store e roteamento; verificação no preview.
Aceite: todos os gates verdes e app servido em `:3000` com fluxo principal exercido.

---

## 10. Escopo registrado das Etapas 2 e 3 (não executado neste remix)

- **Etapa 2 (Expansão):** múltiplos números WA + CTWA 7d + formulários no chat + IG/webchat; e-mail pro com SPF/DKIM; multi-funil com gates e métricas estruturais; automação visual com prévia, anti-loop e dead-letter; cadências multicanal; VoIP e discadores; proposta viva/CPQ/Sala/assinatura/PIX; gateway de IA + co-piloto; pós-venda com SLA/NPS/renovação; campo avançado; objetos customizados; RBAC granular; API completa/webhooks/MCP.
- **Etapa 3 (Refinamentos):** agentes autônomos governados com teto em R$ e kill switch; live call assist; grafo relacional e warm intros; Fit vs Intent; forecast anti-teatro; saúde em 5 pilares; QBR; analytics em linguagem natural; multi-CNPJ; SSO/SCIM; sandbox; auditoria imutável.

Cada bloco acima entra no roadmap como fase própria quando a Etapa 1 estiver concluída e verificada.

---

## 11. Permissões base (Etapa 1)

| Ação | Admin | Membro | Visualizador |
| --- | :---: | :---: | :---: |
| Ver todos os registros | Sim | Sim | Sim |
| Criar/editar negócios, pessoas, conversas | Sim | Sim | Não |
| Excluir/restaurar | Sim | Sim | Não |
| Exportar base | Sim | Sim | Não |
| Gerir usuários/LGPD | Sim | Não | Não |

Implementação: guarda central em `podeFazer(usuario, acao)` consultada pelo store **e** pela UI (botões desabilitados com motivo em `title`).

---

## 12. LGPD (Etapa 1)

- Consentimento granular por canal (`whatsapp`, `email`, `telefone`) por pessoa, com data e origem.
- Opt-out automático ao receber `SAIR`/`PARAR` (case-insensitive) → pessoa marcada como descadastrada naquele canal, com evento.
- Exportação do titular: JSON com todos os registros ligados à pessoa.
- Anonimização em 1 clique: substitui nome/e-mail/telefone/CNPJ por marcadores, preserva agregados, grava comprovante em evento.
- Lixeira e desfazer são parte da política de segurança de dados, não um extra.

---

## 13. Não-objetivos deste remix

- Conectar API oficial do WhatsApp, IMAP/OAuth ou provedores de transcrição reais.
- Multi-tenant, autenticação real, cobrança, app mobile nativo.
- Automação visual, agentes autônomos e IA generativa (Etapas 2/3).
- Qualquer alteração em `src/routeTree.gen.ts`, no wrapper SSR ou no middleware de `src/start.ts`.

---

## 14. Riscos e decisões abertas (registradas)

1. **Persistência local por aba/navegador** — dados não são compartilhados entre usuários. Mitigação: contrato `Repository` e exportação/importação JSON; decisão aceita para a Etapa 1.
2. **Volume do Kanban** — arraste HTML5 em listas longas pode ficar lento; limite prático de 200 cartões por visão, com filtro por dono.
3. **Transcrição simulada** — nunca apresentada como serviço real; rótulo "demonstração" na bolha de áudio.
4. **Fuso** — todos os cálculos de "hoje/atrasado" usam `America/Sao_Paulo`; datas fora do fuso podem divergir em 1 dia na borda.
5. **Sem teste E2E de browser** — a verificação de UI é feita por preview + testes de unidade; E2E entra na Fase 12 se houver tempo hábil.

---

## 15. Gates de qualidade (por fase)

1. `tsc --noEmit` sem erros.
2. `npm run build` verde.
3. `npm test` verde (higiene, store, roteamento).
4. Nenhuma cor literal em componente novo (`rg` de `#` e `bg-white`/`text-black`).
5. `src/routeTree.gen.ts` intocado.
6. Fluxo central da fase exercido no preview com dado real.
7. Nenhum segredo, nenhum `console.log` esquecido.
