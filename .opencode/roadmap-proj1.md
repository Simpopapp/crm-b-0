# Roadmap — projeto 1 (Plataforma Unificada de CRM)

> Fases em ordem de dependência. Só avança quando os gates da fase passarem.
> Escopo: `.opencode/project1.md` · Como: `.opencode/prd-project1.md`

## Etapa 1 — Base ✅ concluída neste remix (2026-12-31)

- [x] **F1 · Fundação visual e shell** — tokens Grafite & Citron (claro/escuro), `AppShell`, sidebar recolhível + navegação móvel, topbar, rotas de todos os módulos, `Toaster`, `EmptyState`, `head()` por rota.
  - Gates: build verde · `tsc --noEmit` limpo · 9 rotas renderizam (SSR 200 + `<title>` único por rota) · nenhuma cor literal (`rg` de `#hex`/`bg-white` = 0) · foco de teclado visível (token `--ring`).
- [x] **F2 · Kernel de dados, higiene e segurança de registros** — tipos, store persistido, barramento de eventos, higiene BR (+55/CPF/CNPJ/CEP), dedup na criação, lixeira 30 dias, desfazer, histórico campo a campo, semeadura.
  - Gates: `hygiene.test.ts` (9) + `store.test.ts` (8) verdes — `11 8765-4321` ≡ `+55 11 98765-4321`; CPF/CNPJ inválido bloqueia; excluir+restaurar preserva timeline; `desfazer()` reverte etapa.
- [x] **F3 · Meu Dia** — blocos Crítico / Aguardando retorno / Esfriando / Agenda de hoje / Ritmo, com ações diretas.
  - Gates: blocos derivam do store · concluir atividade e responder alteram estado real · verificado no preview (captura `shot_226a93075521`).
- [x] **F4 · Pipeline** — Kanban (etapas, somatórios, WIP, semáforo, rotting, arraste HTML5 + seletor acessível), Lista ordenável, Calendário e gaveta da ficha.
  - Gates: `moverNegocio` + `desfazer` cobertos em teste · somatórios conferem (R$ 314,3 mil = soma dos 6 abertos) · cartão sem próxima atividade em vermelho.
- [x] **F5 · Conversas (inbox)** — 3 colunas, áudio com transcrição e player de velocidade, nota interna âmbar com `@menção`, `/atalho`, medidor de janela/franquia, snooze, envio persistido.
  - Gates: `enviarMensagem`/`transcreverAudio` cobertos em teste · nota interna inconfundível (fundo `--internal` + legenda) · transcrição buscável na paleta.
- [x] **F6 · Contatos e Empresas + ficha 360** — listas com busca sem acento, criação com higiene, matriz/filial, gaveta com vínculos, timeline filtrável e saúde explicável.
  - Gates: criação real pelo formulário no preview (contato "Teste QA" apareceu na lista e foi excluído para a lixeira; registro de teste removido do armazenamento) · timeline filtra por tipo · vínculos navegam na gaveta.
- [x] **F7 · Filas inteligentes e regras simples** — 3 filas com critérios ao vivo e 3 regras "quando X, faça Y" com log de execução.
  - Gates: contagem por critério deriva do store · regra inativa não executa (erro tratado) · execução grava evento `regra_executada`.
- [x] **F8 · Agenda e Tarefas** — calendário mensal próprio, tarefas por dia, criação rápida, conclusão, vínculos.
  - Gates: tarefa criada aparece na agenda e no Meu Dia · concluir reflete em ambos (mesmo store).
- [x] **F9 · Catálogo e Propostas** — produtos, proposta a partir do negócio, totais em centavos, status, documento imprimível.
  - Gates: total em centavos (36×R$1.000 + R$4.500 = R$40.500) · aceite marca negócio como Ganho · documento legível + `window.print()`.
- [x] **F10 · Relatórios** — conversão por etapa, ganho/perdido, ciclo médio, motivos de perda, atividades e saúde da operação.
  - Gates: métricas reagem ao store · gráficos com tokens `--chart-1..5`, legíveis nos dois temas (captura `shot_f3ca1e285fb8`).
- [x] **F11 · Configurações, papéis e LGPD** — tema/perfil, papéis com efeito real, consentimento por canal, opt-out `SAIR/PARAR`, exportação JSON/CSV, anonimização, importação CSV com prévia e desfazer.
  - Gates: Visualizador bloqueado na UI e no store (teste "respeita perfil somente leitura") · exportação completa · importação reversível (captura `shot_ee23753aa435`).
- [x] **F12 · Gates de qualidade** — `tsc --noEmit` limpo, build de produção verde, 19 testes Vitest, lint sem erros, verificação no preview.
  - Gates: `npx tsc --noEmit` 0 erros · `npx vite build` OK · `npx vitest run` 19/19 · `npx eslint src` 0 erros · todas as rotas em HTTP 200 com metadados próprios.

## Etapa 2 — Expansão (pendente de novo remix)

- [ ] **F13 · Omnichannel pleno** (multi-número, CTWA 7d, IG/Webchat, e-mail pro, SLA/turnos/feriados).
- [ ] **F14 · Multi-funil, gates de transição e automação visual** (prévia, anti-loop, dead-letter).
- [ ] **F15 · Cadências multicanal e telefonia VoIP** (discadores, gravação/transcrição).
- [ ] **F16 · Máquina de fechamento** (proposta viva, CPQ, Sala Digital, assinatura, PIX/Boleto/Cartão).
- [ ] **F17 · Gateway de IA e co-piloto** (resumo, copiloto de resposta, briefing, bot de reunião).
- [ ] **F18 · Pós-venda, captação avançada e campo** (SLA, NPS, renovação, portal, rotas).
- [ ] **F19 · RBAC granular, API completa, webhooks e MCP**.

## Etapa 3 — Refinamentos (pendente de novo remix)

- [ ] **F20 · Agentes autônomos governados** (teto em R$, kill switch, observabilidade).
- [ ] **F21 · Inteligência de receita** (fit vs intent, grafo relacional, forecast, saúde em 5 pilares, QBR).
- [ ] **F22 · Escala corporate** (multi-CNPJ, SSO/SCIM, sandbox, auditoria imutável).

**Próximo remix:** F13 (Etapa 2). A Etapa 1 está pronta e verificada; os contratos congelados (entidades, barramento de eventos, pipeline de transcrição, pilha de precedência, guarda de permissões) já existem em `src/lib/crm/`.
