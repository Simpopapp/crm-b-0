# Divisão Lógica de Desenvolvimento em 3 Etapas

> **Regra de dependência:** Fluxo estritamente linear **Etapa 1 (Base) → Etapa 2 (Expansão) → Etapa 3 (Refinamentos)**.
> - A **Etapa 1** funciona sozinha e não depende de nada da Etapa 2 ou 3.
> - A **Etapa 2** apoia-se na arquitetura da Etapa 1 e não depende de nada da Etapa 3.
> - A **Etapa 3** apoia-se nos dados, canais e motores construídos nas Etapas 1 e 2.
>
> **Tags de faixa preservadas:** `GRÁTIS` · `PRO` · `SCALE` · `ENTERPRISE`.
> **Sem pausas, sem ciclos de teste/validação e sem métricas:** apenas ordem lógica pura de construção.

---

## Grafo de Dependências

```text
+----------------------------------------------------------------------+
|  ETAPA 1 — BASE (Fundação Estrutural & Operação Determinística)      |
|  Modelo de dados • Higiene/ID • Barramento de eventos • Inbox WA     |
|  E-mail base • Pipeline base • Mobile offline • LGPD • API 1:1       |
+----------------------------------+-----------------------------------+
                                   |
            (fornece: entidades, eventos brutos, timeline,
             RBAC base, fila offline, áudio transcrito, API)
                                   v
+----------------------------------+-----------------------------------+
|  ETAPA 2 — EXPANSÃO (Motores Operacionais, Dinheiro & Co-Piloto IA)  |
|  Omnichannel + CTWA • Automação/Bots • Cadências • Enriquecimento    |
|  VoIP/Discadores • Sala Digital/Assinatura/PIX • Pós-Venda • Campo   |
|  Objetos Customizados • IA Co-Piloto (Nível 2) • MCP & Conectores    |
+----------------------------------+-----------------------------------+
                                   |
            (fornece: histórico rico, sinais multi-canal, streams
             VoIP, logs de Sala/PIX, gateway IA, RBAC granular)
                                   v
+----------------------------------+-----------------------------------+
|  ETAPA 3 — REFINAMENTOS (Inteligência, Autonomia & Escala Corporate) |
|  Agentes Autônomos 24/7 (Nível 3) • Live Call Assist • Voz Outbound  |
|  Grafo Relacional • Fit vs Intent • Forecast Anti-Teatro • QBR       |
|  Saúde 5 pilares • Analytics NL/BI • Multi-CNPJ • SSO/Sandbox/Audit  |
+----------------------------------------------------------------------+
```

---

## Etapa 1 — Base (Fundação & Núcleo Operável)

**Papel lógico:** Construir toda a espinha dorsal determinística do sistema. É um CRM completo, rápido e inteiramente utilizável sem depender de nenhum motor da Etapa 2 ou da Etapa 3.

### 1.1 Núcleo de Dados, Identidade e Segurança de Registros
- **Entidades canônicas e relacionamentos base (`GRÁTIS`):** Empresa (com auto-relação *Matriz / Filiais*), Pessoa (com *Núcleo Familiar B2C* opcional e papéis no comitê), Negócio (ciclo `Aberto → Ganho / Perdido / Pausado / Reaberto`), Conversa, Atividade, Produto/Serviço (catálogo simples), Proposta simples, Ticket leve, Nota/Comentário interno.
- **Campos nativos e validados BR (`GRÁTIS`):** tipos básicos + até 15 campos customizados + validação de dígito verificador de CPF, CNPJ, Inscrição Estadual e busca automática de endereço por CEP.
- **Camada de Higiene Base (`GRÁTIS`):**
  - Validação na entrada (formato de e-mail, descarte de e-mail inválido).
  - Normalização brasileira de telefones (**+55 reconciliando 8 e 9 dígitos**).
  - Padronização básica de capitalização, cidade e UF.
  - Alerta de duplicatas exatas na criação (telefone, e-mail, CNPJ).
- **Rede de Segurança (`GRÁTIS`):** Lixeira reversível (30 dias) preservando vínculos, histórico campo a campo (30 dias) e desfazer importação/edição em massa.
- **Barramento Único de Eventos + Camadas de Captura e Identidade da IA:** todo evento bruto (mensagem, áudio, e-mail, ligação, mudança de campo) é gravado de forma imutável com origem, data/hora e vínculo resolvido — preparando o terreno exato para automações e IA nas etapas seguintes.
- **Pilha de Precedência Estrutural (esqueleto):** ordem fixa já desenhada no núcleo (1. Validação → 2. Estado → 3. Automação → 4. Agentes).

### 1.2 Interface Global e Produtividade Core
- **Shell Global (`GRÁTIS`):** barra lateral recolhível, modos claro e escuro, acessibilidade/contraste AA, atualização otimista (`< 50 ms`).
- **Paleta de Comandos (`Cmd/Ctrl + K`) e Mapa de Atalhos (`GRÁTIS`):** busca tolerante a erros (incluindo texto de áudios transcritos), ações globais e navegação completa por teclado (`J/K`, `R`, `I`, `N`, `C`, `S`, `E`, `H`, `Cmd/Ctrl + Z`, `G + letra`).
- **Tela "Meu Dia" (`GRÁTIS`):** alertas críticos, conversas aguardando, negócios esfriando, tarefas e agenda do dia.
- **Ficha 360° em Gaveta (*Split-View*) (`GRÁTIS`):** coluna de dados/vínculos + linha do tempo unificada filtrável com itens fixáveis e agrupamento.
- **Visões Core (`GRÁTIS`):** Kanban (1 funil, limite WIP visual, *swimlanes*, selo semântico verde/amarelo/vermelho de próxima atividade, alerta de *rotting*, somatórios em tempo real), Lista compacta e Calendário próprio.
- **Comentários Internos e `@menções` (`GRÁTIS`):** balão âmbar isolado com cadeado dentro da conversa e do negócio.
- **Central de Notificações (estrutura P0 / P1 / P2 / Resumo) (`GRÁTIS`):** horário silencioso, modo "Em reunião" e agrupamento anti-ruído.

### 1.3 Canais Nucleares e Áudio Base
- **WhatsApp API Oficial + Modo de Coexistência (`GRÁTIS` 1 nº / `PRO+` estrutura multi-número):**
  - Tratamento nativo de **eco do celular** (não cobra tarifa, não abre/renova janela de 24h e não dispara gatilhos inbound).
  - Medidor da franquia mensal de **1.000 mensagens de serviço gratuitas/número** + estimativa unitária em R$ + alerta de 80%/100%.
  - Alerta visual de **anti-fragmentação** para atendentes humanos.
  - Gestor básico de templates oficiais, cronômetro de janela de 24h, indicador de colisão em tempo real, *snooze* condicional e biblioteca de mídia/respostas rápidas (`/atalho`).
- **Pipeline Próprio de Transcrição de Áudio (`GRÁTIS` 60 min/mês):** download de mídia OPUS → transcrição PT-BR (`< 5 s`) indexada na busca global + player `1x / 1.5x / 2x`.
- **E-mail Bidirecional Core (`GRÁTIS` 1 conta/usuário):** OAuth/IMAP, threading automático, bloqueio de domínios internos/pessoais, supressão global (bounce/opt-out), rastreamento básico de abertura/clique e envio agendado / retorno "se não responder".
- **Calendário Bidirecional (`GRÁTIS`):** sincronização automática de reuniões e vínculo por e-mail/domínio.

### 1.4 Operação Comercial, Captação e Pós-Venda Mínimos
- **Proposta Simples PDF/Link (`GRÁTIS`):** gerada a partir do catálogo simples de produtos com marca discreta.
- **Motivos de Perda Simples (`GRÁTIS`)** e **Handoff Manual Venda → Pós-Venda (`GRÁTIS`)**.
- **Tickets Leves Básicos (`GRÁTIS`):** fila vinculada ao cliente.
- **Filas Inteligentes Dinâmicas (`GRÁTIS` até 3 filas)** e **Regras Simples "Quando X, faça Y" (`GRÁTIS` até 3 regras)**.
- **Captação Base (`GRÁTIS`):** 1 formulário embutível (captura UTM), 1 link de agendamento, extensão de navegador (1 clique) e importador inteligente CSV/XLSX com detecção de colunas, normalização +55, prévia de duplicatas e desfazer em 7 dias.
- **Dashboard Padrão Comercial (`GRÁTIS`):** conversão por etapa, ganho/perdido, ciclo médio, motivos de perda e atividades.

### 1.5 Aplicativo Móvel Nativo (*Offline-First*) Core
- **5 abas inferiores + sincronização local completa (`GRÁTIS`):** leitura, edição e criação offline com fila local e resolução segura de conflito.
- **Ditado bruto de áudio** (transcrito pelo pipeline de áudio da Etapa 1), **scanner de cartão/crachá (OCR)**, **identificador de chamadas + registro pós-ligação** e **notificações acionáveis**.

### 1.6 Entrada, Modelos, LGPD, API e Base de Acesso
- **Primeiro Acesso Guiado (`GRÁTIS`):** 3 perguntas de 1 clique, 6 arquétipos prontos de fábrica (Vendas Rápidas WA, B2B Consultivo, Campo, Serviços Recorrentes, Clínicas/Educação, Imobiliário), 10 exemplos removíveis, estados vazios acionáveis e assistente de configuração por objetivo.
- **Segurança Base e LGPD (`GRÁTIS`):** 2FA, gestão de sessões, papéis base (Admin e Membro), consentimento granular por canal (opt-in), opt-out automático por palavra-chave (*"SAIR"/"PARAR"*), relatório do titular e anonimização em 1 clique.
- **API REST Base (Paridade 1:1 com o núcleo) (`GRÁTIS` leitura / `PRO+` escrita plena):** chaves com escopo mínimo, paginação e exportação integral CSV/JSON.

> **Contratos estruturais congelados pela Etapa 1 (para plugar a Etapa 2 sem refatoração):** esquema de entidades extensível, IDs globais/imutáveis, barramento de eventos tipado, pipeline de transcrição, fila offline móvel, estrutura de permissões interceptando UI e API no mesmo ponto.

---

## Etapa 2 — Expansão (Motores Operacionais, Dinheiro & Co-Piloto IA)

**Papel lógico:** Multiplicar canais, automatizar a execução repetitiva, modelar negócios complexos, fechar contratos/pagamentos dentro do aplicativo, adicionar telefonia e ligar a IA assistiva/co-piloto. **Depende da Etapa 1; não depende de nada da Etapa 3.**

### 2.1 Extensão do Modelo de Dados e Higiene Avançada
- **Renomeação de Objetos do Sistema (`PRO+`):** menus, filtros, relatórios, API e prompts acompanham o vocabulário do cliente.
- **Campos Avançados (`PRO+` / `SCALE+`):** campos customizados ilimitados (`PRO+`), campos em cascata/dependentes (`PRO+`), fórmulas (`PRO+`), multi-moeda com câmbio histórico (`PRO+`) e *rollups* entre vínculos (`SCALE+`).
- **Objetos Customizados Relacionáveis (`SCALE+` até 15):** relações 1:1, 1:N e N:N com visões Kanban/Tabela, automações, permissões e relatórios próprios.
- **Tabela Editável (Planilha) e Calendário de Equipe (`PRO+`)** + **Editor Visual de Layout de Ficha por perfil (`SCALE+`)**.
- **Histórico Campo a Campo Ilimitado (`PRO+`)**.
- **Deduplicação Aproximada (*Fuzzy*) + Mesclagem Assistida/Auto (`PRO+`)**.
- **Enriquecimento em Cascata (*Waterfall*) (`PRO+`):** consulta ordenada por custo (CNPJ/Receita primeiro → provedores secundários de contato/domínio/setor → para no primeiro dado verificado com fonte e data).
- **Arquivamento/Resfriamento Automático de Inativos (`PRO+`)**.

### 2.2 Omnichannel Completo e Inteligência de Custos de Mensageria
- **Múltiplos Números de WhatsApp API Oficial + Auto Anti-Fragmentação (`PRO+`):** agrupamento automático de linhas consecutivas em bots/IA.
- **Janela Gratuita CTWA (até 7 dias) (`PRO+`):** priorização automática `< 24h`, selo regressivo verde e alerta 48h antes de fechar.
- **Formulários Interativos Nativos no WhatsApp (`PRO+`):** botões, listas, carrosséis e mini-formulários sem sair do chat.
- **Instagram Direct, Mensageiro Social e Webchat (`PRO+`):** identidade unificada na mesma caixa.
- **Gestor Avançado de Templates + Monitor de Saúde do Número (`PRO+`):** pausa preventiva se a reputação cair.
- **Roteamento, Turnos, Feriados Nacionais/Regionais e SLA (`PRO+`)** + **Resumo Automático na Transferência (`PRO+`)**.
- **Transcrição Ilimitada de Áudio (`PRO+`)**.
- **E-mail Pro (`PRO+`):** múltiplas contas, caixas compartilhadas, compartilhamento seletivo (metadados vs corpo), diagnóstico SPF/DKIM/DMARC, aquecimento/limites/espaçamento e alertas ao vivo/gatilhos.

### 2.3 Motores de Pipeline, Automação e Cadências
- **Múltiplos Funis + Processos Guiados por Transição (*Gates*) (`PRO+`)**.
- **Métricas Estruturais do Funil (`PRO+`):** contador de empurrões de data de fechamento, detector de pulo e tempo exato por estágio.
- **Produtos Completos (`PRO+`):** itens únicos + recorrência (TCV/MRR/ARR) + marcos de faturamento + submotivos de perda com reativação programada.
- **Equipes de Negócio (*Deal Teams*) e Rateio de Comissão (`SCALE+`)**.
- **Macros de 1 Clique (`PRO+`)** e **Modo Mural/TV (`PRO+`)**.
- **Filas Inteligentes Ilimitadas (`PRO+`)**.
- **Construtor Visual Unificado — Automações + Bots (`PRO+`):** canvas único sem taxa por passo, condicionais, esperas por evento/prazo, teste A/B, sub-fluxos, blocos HTTP, **Modo Prévia (*dry-run*)**, proteção anti-loop, versionamento com *rollback* e fila de falhas (*dead-letter*) com retentativa.
- **Cadências Multicanal (`PRO+` / `SCALE+`):** e-mail + WhatsApp + ligação + rede social, respeitando feriados BR, **parada automática *cross-channel***, teste A/B, personalização IA em lote e ramificação por desfecho de ligação (`SCALE+`).

### 2.4 Telefonia VoIP Nativa e Discadores
- **Clique-para-Ligar Web/Mobile + Números por DDD + Portabilidade (`PRO+`)**.
- **Identificador Local Dinâmico (DDD correspondente) (`SCALE+`)**.
- **Discador Sequencial (*Power Dialer*) e Discador Preditivo + Correio de Voz 1 clique (`SCALE+`)**.
- **URA de Retorno + Pop-up Imediato de Ficha (`SCALE+`)**.
- **Gravação e Transcrição Diarizada de Chamadas (`SCALE+`)** *(fornece o stream/arquivo bruto de áudio e texto que a Etapa 3 consumirá em tempo real e em analytics)*.

### 2.5 Máquina de Fechamento (Propostas, CPQ, Sala Digital, Assinatura & PIX)
- **Proposta Web Interativa Viva + White-Label (`PRO+`):** opções comparáveis (Essencial / Recomendado / Completo), adicionais selecionáveis ao vivo e edição pós-envio sem arquivos *"v2/v3"*.
- **Resumo Tributário BR (ICMS/IPI/ISS/ST informativo) (`PRO+`)**.
- **CPQ Leve e Alçadas de Aprovação de Desconto/Prazo (`SCALE+`)**.
- **Sala de Vendas Digital (`PRO+`):** vídeo curto do vendedor, descoberta, proposta viva, anexos/dossiê LGPD, FAQ, **Plano de Ação Mútuo (MAP) colaborativo**, **comentários na cláusula**, segurança de link (validade, verificação por e-mail, restrição por domínio, revogação por usuário) e descoberta automática de novos leitores/encaminhamentos com analytics de tempo por página.
- **Assinatura Eletrônica Jurídica Nativa (`PRO+`):** ordem sequencial, autenticação, hash/IP/timestamp e certificado consolidado.
- **Checkout PIX (QR + Copia e Cola), Boleto e Cartão Avulso/Recorrente (`PRO+`):** baixa automática → *Ganho* → gatilho webhook ERP/NF-e → criação automática do onboarding.

### 2.6 Camada de IA Assistiva e Co-Piloto (Níveis 1 e 2)
- **Gateway de IA com Roteamento Inteligente de Modelos + Abstenção Obrigatória + Memória Factual Datada** *(infraestrutura compartilhada pela Etapa 3)*.
- **Camada 3 (Proposta com Fonte Clicável) e Camada 4 (Escrita Autorizada com Desfazer e Proteção de Campos Manuais)**.
- **Resumo em 4 Blocos (`GRÁTIS` cota / `PRO+` incluso)** e **Assistente Conversacional do Workspace (`GRÁTIS` cota / `PRO+` incluso)**.
- **Copiloto de Resposta na Inbox (`PRO+`)** alimentado por base de conhecimento.
- **Briefing Pré-Reunião Automático (30 min antes) (`PRO+`)**.
- **Bot de Reunião + Ditado Pós-Visita Estruturado → Cartão de Revisão 1 Clique (`PRO+`)**.
- **Atributos IA em Tabela + *Backfill* com Amostra Prévia (`PRO+`)**.

### 2.7 Pós-Venda, Captação Avançada e Operações de Campo
- **Pós-Venda Completo (`PRO+` / `SCALE+`):** handoff automático com dossiê IA, Plano de Sucesso compartilhado, tickets com SLA, NPS/CSAT no WhatsApp/e-mail com playbook de detratores, alertas 90/60/30 dias, negócio filho de renovação/upsell e **Portal do Cliente White-Label (`SCALE+`)**.
- **Captação e Atribuição (`PRO+`):** formulários ilimitados condicionais/white-label, agendamento *round-robin* ponderado/coletivo com buffers, sequência **anti-falta (24h/1h/10min)**, atribuição CTWA com **devolução de conversão offline** e atribuição de receita (1º, último toque e linear).
- **Campo Avançado (`SCALE+`):** pedidos offline (catálogo/tabela/pedido mínimo), mapa geográfico com *clusters*, mapa de calor, polígonos de território, rotas multi-parada, alerta de cliente Curva A e check-in/out com geocerca, foto carimbada e KM/despesa.

### 2.8 Relatórios Customizados, Ecossistema, RBAC & Administração
- **Analytics Operacional (`PRO+`):** construtor visual com *drill-down*, painéis de SLA/economia WA/ROAS, base auditável de comissões (cruzando baixa financeira e *Deal Team*) e envio executivo semanal automático (com **assentos *Visualizador* grátis ilimitados**).
- **Ecossistema (`PRO+`):** API REST completa (escrita e leitura), webhooks assinados com log/replay, **Servidor MCP + Cliente MCP** e conectores nativos (ERPs/NF-e, gateways/PIX, anúncios, chat corporativo externo, videoconferência e ferramentas externas de automação).
- **Migração por Conectores de Outros CRMs (`PRO+`)**.
- **Governança Operacional e Admin (`PRO+`):** RBAC granular (7 papéis padrão editáveis, permissão por funil/time/campo, bloqueio de exportação), protocolo anti-perda no desligamento em 1 clique, Painel de Saúde da Operação e modo *"Ver como este usuário"*.
- **Motor Comercial de Cobrança (`PRO` / `SCALE`):** faturamento em R$, gestão de assentos ativos vs *Visualizadores* gratuitos e painel transparente de custos variáveis de terceiros (WA/VoIP).

> **Base pronta que a Etapa 2 entrega para a Etapa 3:** histórico completo de conversas, áudios e reuniões; logs de engajamento da Sala Digital; eventos de pagamento e pós-venda; streams VoIP; motor de automação unificado; gateway de IA + camadas 1–4; RBAC granular e MCP.

---

## Etapa 3 — Refinamentos (Inteligência Preditiva, Autonomia & Escala Corporativa)

**Papel lógico:** Camada superior de inteligência, autonomia operacional, assistência em tempo real, análises de rede e governança de grandes organizações. **Depende das Etapas 1 e 2 já construídas.**

### 3.1 Agentes Autônomos Governados (Nível 3) e Voz Outbound
- **Agente Autônomo 24/7 (`SCALE+`):** qualificação e agendamento real no WhatsApp/Webchat (protegendo janela CTWA de 7d), consulta de ferramentas externas via Cliente MCP e transbordo automático em alta intenção, reclamação ou exceção.
- **Agente de Higiene e Pesquisa Contínua (`SCALE+`):** detecta sinais públicos, duplicatas latentes e contradições entre conversas e etapa declarada.
- **Construtor de Fluxos/Agentes em Linguagem Natural (`SCALE+`)** gerando canvas e simulação.
- **Console de Observabilidade e Sandbox de Agentes (`SCALE+`):** resolução autônoma, motivos de transbordo, custo real em R$ por resultado, flags de erro, **teto máximo mensal rígido em R$** (80% aviso / 100% pausa), *Kill Switch* global e teste de prompt antes de publicar.
- **Agente de Voz Outbound (`ENTERPRISE`):** triagem em `< 60 s` ou confirmação de reunião respeitando consentimento e horários legais.

### 3.2 Assistência ao Vivo em Chamada e Coaching Avançado
- **Assistência ao Vivo (*Live Call Assist*) (`SCALE+`):** *battlecards* instantâneos por palavra-chave (preço, prazo, concorrente), alerta suave de monólogo (`> 90 s`), medidor fala/escuta em tempo real e checklist de discovery auto-marcado durante a chamada.
- **Scorecards de Coaching por Competência (`SCALE+`):** compara desempenho individual ao padrão dos melhores vendedores do time.
- **Escuta Silenciosa, Sussurro e Intervenção ao Vivo (`ENTERPRISE`)**.

### 3.3 Grafo de Relacionamento e Sinais de Compra (Fit vs Intent)
- **Grafo de Inteligência Relacional (`SCALE+`):** força 0–100 calculada exclusivamente por metadados, decaimento temporal automático, descoberta de apresentações quentes (*Warm Intros*) em 1 clique e blindagem privada.
- **Pontuação em Dois Eixos (`SCALE+`):** **Fit Score** (perfil estático ideal) separado de **Signal/Intent Score** (urgência atual de compra).
- **Catálogo Completo de Sinais de Compra (`SCALE+`):** troca de cargo de decisor, reabertura de proposta antiga, pico de visitas a preços, novas vagas relacionadas, abertura de filial/mudança societária (CNPJ), queda de uso, renovação próxima e menção a concorrentes.

### 3.4 Inteligência de Receita, Previsibilidade e Retenção Preditiva
- **Score de Saúde do Negócio (0–100) Explicável (`SCALE+`):** soma/subtração transparente sobre evidências reais.
- **Mapa Automático do Comitê de Compra (`SCALE+`):** consolida e-mails, reuniões e acessos à Sala Digital apontando lacunas de decisor/financeiro/jurídico.
- **Delta Semanal de Pipeline (`SCALE+`):** novos, avanços, retrocessos, mudanças de valor, empurrões de data, ganhos e perdas.
- **Previsibilidade (*Forecast*) Anti-Teatro (`SCALE+`):** *Commit declarado* vs *Risco ajustado pelas evidências das conversas (IA)* vs *Ritmo pelos dias úteis restantes*, com consolidação vendedor → gerente → diretor.
- **Análise Automatizada de Ganhos, Perdas e Concorrentes (`SCALE+`)**.
- **Saúde do Cliente em 5 Pilares (`SCALE+`):** une adoção/uso, engajamento, suporte, comercial/inadimplência e **sentimento qualitativo das conversas, e-mails e pesquisas**.
- **Gerador Automático de QBR / Revisão Executiva (`SCALE+`)**.

### 3.5 Analytics Avançado e Extensibilidade de Código
- **Análises por Pergunta em Linguagem Natural (`SCALE+`):** geração instantânea de gráficos e tabelas comparativas.
- **Scripts em Nuvem Isolados (`SCALE+`)** dentro do motor de automação.
- **Conector Incremental para BI / Data Warehouse (`ENTERPRISE`)**.

### 3.6 Escala Corporativa, Compliance e Isolamento (`ENTERPRISE`)
- **Objetos Customizados Ilimitados (`ENTERPRISE`)**.
- **Territórios, Multi-Unidade e Multi-CNPJ / Franquias (`ENTERPRISE`):** isolamento lógico de carteiras, números de WhatsApp, templates e marca com visão consolidada para a holding.
- **Aprovações em Cascata Multi-Nível (`ENTERPRISE`)** e **Auditoria Avançada de Campo (`ENTERPRISE`)**.
- **Governança de IA e Mascaramento PII (`SCALE+` / `ENTERPRISE`):** escopo explícito por agente e ocultação de dados sensíveis (CPF, cartão, saúde) antes da inferência.
- **SSO/SAML, Provisionamento SCIM e Restrição por IP (`ENTERPRISE`)**.
- **Ambiente de Sandbox Isolado (`ENTERPRISE`):** espelho completo para configurar objetos, automações e agentes antes de publicar.
- **Trilha de Auditoria Imutável + Residência de Dados Garantida no Brasil (`ENTERPRISE`)**.

---

## Quadro-Resumo de Alocação por Etapa

| Módulo | Etapa 1 (Base) | Etapa 2 (Expansão) | Etapa 3 (Refinamentos) |
| :--- | :--- | :--- | :--- |
| **Dados & Higiene** | Canônicos, Matriz/Filial, B2C, +55, CPF/CNPJ/CEP, dedup alerta, lixeira/desfazer | Renomeação, 15 objetos custom., fórmulas/cascata/rollups, tabela, layout, dedup auto, cascata | Objetos ilimitados, agente contínuo de higiene |
| **Inbox & E-mail** | WA oficial + coexistência/eco + medidor 1.000 + alerta anti-frag. + transcrição OPUS + e-mail base | Auto anti-frag., CTWA 7d, forms no chat, IG/Webchat, SLA/turnos/feriados, SPF/DKIM/warm-up | Roteamento orientado por agentes autônomos |
| **Pipeline & Automação** | Kanban/Lista, atividade, *rotting*, 3 filas, 3 regras, pilha de precedência | Multi-funil, gates, empurrões, MRR/TCV, macros, TV, *Deal Teams*, canvas visual + prévia, cadências | Scripts em nuvem, construtor em linguagem natural |
| **Telefonia & Voz** | *(Identificador móvel nativo)* | VoIP, DDD local, Power/Preditivo, URA, gravação/transcrição diarizada | *Live Call Assist*, scorecards, escuta/sussurro, voz outbound |
| **Fechamento** | Proposta PDF/link simples | Proposta viva, CPQ/alçada, Sala Digital, MAP, comentários na cláusula, assinatura, PIX/Boleto/Cartão | Aprovações em cascata multi-nível |
| **IA & Inteligência** | Captura bruta + Identidade + Transcrição + OCR | Gateway IA, Co-piloto (resumo, chat, briefing, bot reunião, atributos/backfill) | Agentes 24/7, observabilidade, *Warm Intros*, Fit/Intent, Forecast, Comitê |
| **Pós-Venda & Captação** | Handoff manual, tickets básicos, 1 form/agenda, extensão, CSV | Handoff IA, SLA, NPS, renovação, portal, forms/agenda equipe, anti-no-show, atribuição CTWA | Saúde 5 pilares (sentimento), QBR automática |
| **Mobile & Campo** | App offline-first, ditado bruto, cartão, notificações | Pedidos offline, mapa/rotas/Curva A, geocerca/foto/KM | Auditoria avançada de campo |
| **Relatórios & API** | Painel padrão, API REST base, exportação CSV/JSON | Construtor + *drill-down*, comissões, API plena, webhooks, MCP, conectores | Consultas em linguagem natural, conector BI |
| **Segurança & Admin** | 2FA, LGPD por canal, P0–P2, onboarding, 6 modelos | RBAC granular (7 papéis), desligamento seguro, saúde admin, "ver como", cobrança BRL | Multi-CNPJ/territórios, SSO/SCIM, IP, sandbox, auditoria imutável, PII IA, dados BR |

---

*Divisão lógica em 3 etapas concluída.*

# Mapa Completo de Produto — Plataforma Unificada de CRM

> **Natureza do documento:** Desenho integral e definitivo do produto pronto (*Product Blueprint*) — **não é PRD técnico, não é roadmap e não contém plano de produção ou validação**.
> **Escopo:** Descreve o aplicativo inteiro como uma única plataforma acabada: identidade, telas, dados, módulos, fluxos, permissões, notificações, inteligência artificial, fronteiras e separação exata entre recursos **Grátis** e **Premium**.
> **Diretriz:** Toda decisão está tomada. Nenhuma marca de concorrente ou fornecedor comercial é citada; o sistema é referido sempre como **a plataforma** ou **o CRM**.

---

## Índice

1. [Identidade e Essência do Produto](#1-identidade-e-essência-do-produto)
2. [Os 8 Princípios de Design e Comportamento](#2-os-8-princípios-de-design-e-comportamento)
3. [Arquitetura Visual e Mapa Completo de Telas](#3-arquitetura-visual-e-mapa-completo-de-telas)
4. [Dicionário de Dados, Ciclos de Vida e Motor de Higiene](#4-dicionário-de-dados-ciclos-de-vida-e-motor-de-higiene)
5. [Catálogo Integral de Módulos e Recursos (16 Módulos)](#5-catálogo-integral-de-módulos-e-recursos-16-módulos)
6. [Central de Notificações, Alertas e Controle de Atenção](#6-central-de-notificações-alertas-e-controle-de-atenção)
7. [Matriz de Papéis e Permissões Padrão](#7-matriz-de-papéis-e-permissões-padrão)
8. [Biblioteca de Modelos Prontos de Fábrica](#8-biblioteca-de-modelos-prontos-de-fábrica)
9. [Fluxos Operacionais Ponta a Ponta (8 Jornadas)](#9-fluxos-operacionais-ponta-a-ponta-8-jornadas)
10. [Funcionamento da Camada de Inteligência Artificial](#10-funcionamento-da-camada-de-inteligência-artificial)
11. [Arquitetura Grátis vs. Premium e Transparência Financeira](#11-arquitetura-grátis-vs-premium-e-transparência-financeira)
12. [Fronteiras Definitivas e Anti-Padrões Eliminados](#12-fronteiras-definitivas-e-anti-padrões-eliminados)

---

## 1. Identidade e Essência do Produto

A plataforma é **um único sistema operacional de relacionamento e receita**. Ela elimina a divisão artificial entre ferramentas de conversa, pipeline de vendas, telefonia, propostas/contratos, cobrança, pós-venda e inteligência artificial.

### A Dor Que Ela Resolve
Em sistemas convencionais, o vendedor trabalha em canais externos e depois precisa alimentar manualmente um arquivo digital feito para agradar relatórios da diretoria. Quando o volume aumenta, o dado apodrece, o histórico some entre aparelhos pessoais, propostas viram anexos mortos e previsões de receita viram chutes.

### Como a Plataforma Funciona
- **A interação real é a fonte da verdade.** WhatsApp, Instagram, e-mail, calendário, ligações, reuniões, áudios de campo e ações do comprador na proposta alimentam e atualizam automaticamente os registros.
- **Conversa e funil vivem na mesma tela.** Atender e negociar acontecem sobre o mesmo objeto, sem alternar entre aplicativos.
- **O dinheiro fecha dentro do fluxo.** Da proposta interativa à assinatura jurídica, pagamento via PIX/Boleto/Cartão, gatilho fiscal para o ERP e passagem estruturada para implantação, tudo ocorre de forma contínua.
- **Humanos e agentes operam o mesmo sistema.** A interface visual, a API aberta e os agentes de IA enxergam exatamente a mesma estrutura de dados e respeitam exatamente as mesmas permissões.

### Quem Opera a Plataforma
Times comerciais e de relacionamento de 1 a 300+ usuários ativos — de autônomos e microempresas no plano gratuito até operações complexas com vendas internas, vendas externas (campo), pré-venda, sucesso do cliente, múltiplas unidades/CNPJs e compliance corporativo — em vendas B2B consultivas, vendas rápidas por mensageria e vendas B2C de médio/alto ticket.

---

## 2. Os 8 Princípios de Design e Comportamento

1. **Zero Digitação como Padrão:** Nenhuma pessoa digita algo que já existe em um e-mail, agenda, áudio recebido, transcrição de reunião, CNPJ público, CEP, formulário ou proposta.
2. **Entrada com Mínimo Atrito:** Criar um contato ou negócio exige **apenas 1 identificador** (nome, telefone ou e-mail). Campos obrigatórios vivem somente nas *setas de transição* entre etapas ativadas pelo gestor — nunca na abertura do registro.
3. **Ação Antes de Navegação:** Responder, ligar, transcrever, avançar etapa, criar tarefa e emitir proposta acontecem no mesmo contexto visual em até dois cliques ou um atalho.
4. **Complexidade Progressiva:** O sistema nasce limpo, exibindo apenas o essencial. Objetos customizados, processos guiados, alçadas de desconto, territórios e permissões granulares só aparecem quando habilitados.
5. **Evidência e Reversibilidade:** Toda escrita sugerida ou feita por IA exibe a fonte clicável que a comprovou, nunca sobrescreve silenciosamente um dado preenchido por humano e oferece **Desfazer**. Exclusões e ações em lote são reversíveis por 30 dias.
6. **Economia Ativa de Mensageria:** A plataforma protege o cliente contra custos desnecessários na API oficial (agrupando mensagens picadas automaticamente, aproveitando janelas gratuitas de anúncios e exibindo o custo antes de cada envio).
7. **Previsibilidade Financeira em Reais (R$):** Zero taxa obrigatória de implantação, zero moeda virtual de créditos, assentos de visualização sempre gratuitos nos planos pagos e teto máximo rígido configurável para qualquer consumo variável.
8. **Propriedade Total dos Dados:** Importação, exportação integral, API aberta e protocolo aberto para agentes externos (MCP) garantem portabilidade sem aprisionamento.

### Padrões de Fluidez da Interface
- **Busca global e paleta de comandos:** resposta instantânea (`< 150 ms`).
- **Abertura do funil e troca de visões:** carregamento fluido (`< 500 ms` para até 500 cartões visíveis).
- **Transcrição de áudio do WhatsApp (até 3 min):** entregue em texto logo abaixo do player em `< 5 s`.
- **Feedback otimista:** marcar tarefa, mover cartão ou enviar nota atualiza visualmente na hora (`< 50 ms`), sincronizando em segundo plano com aviso claro e reversão em caso de falha.
- **Acessibilidade e ergonomia:** navegação integral por teclado, foco visível, contraste mínimo AA e modos claro e escuro nativos.

---

## 3. Arquitetura Visual e Mapa Completo de Telas

### 3.1 Navegação Global, Paleta de Comandos e Atalhos

```text
+----+------------------------------------------------------------------+
|    | [Buscar ou comando... (Ctrl+K)]   [+Novo]  [IA]  [Notif.] [Perfil]|
+----+------------------------------------------------------------------+
| 1  |                                                                  |
| 2  |                                                                  |
| 3  |                     ÁREA DE TRABALHO PRINCIPAL                   |
| 4  |        (Muda conforme o módulo, sem recarregar a janela)         |
| 5  |                                                                  |
| 6  |                                                                  |
| 7  |                                                                  |
| 8  |                                                                  |
| 9  |                                                                  |
+----+------------------------------------------------------------------+
  Barra lateral recolhível (contadores vermelhos apenas para urgência):
  1. Meu Dia       4. Contatos & Empresas   7. Salas & Propostas
  2. Conversas     5. Filas Inteligentes    8. Relatórios & Forecast
  3. Pipeline      6. Agenda & Tarefas      9. Configurações (só Admin)
```

- **Paleta de Comandos Universal (`Cmd/Ctrl + K`) — `GRÁTIS`:** Busca tolerante a erros em pessoas, empresas, negócios, CNPJs, e-mails, conversas, **conteúdo de áudios transcritos** e propostas; executa ações diretas (*"Criar negócio"*, *"Abrir leads sem resposta"*, *"Emitir proposta"*, *"Perguntar à IA sobre [conta]"*, *"Alternar tema"*).
- **Botão Rápido `[+Novo]` — `GRÁTIS`:** Cria Pessoa, Empresa, Negócio, Tarefa, Nota por voz ou Proposta de qualquer tela.
- **Mapa de Atalhos — `GRÁTIS`:** `J`/`K` próximo/anterior · `R` responder · `I` nota interna · `N` nota rápida/ditado · `C` ligar · `S` mudar etapa · `E` concluir/resolver · `H` adiar (*snooze*) · `Cmd/Ctrl + Z` desfazer · `G + letra` salto rápido entre módulos (`G D` Meu Dia, `G C` Conversas, `G P` Pipeline, `G F` Filas).

---

### 3.2 Tela Inicial ("Meu Dia") — `GRÁTIS`

Mesa de execução priorizada por urgência e impacto financeiro — nunca um painel passivo de gráficos.

```text
+------------------------------------------+----------------------------+
| BOM DIA, RAFAEL  •  Meta do mês: 68%     | AGENDA DE HOJE (3 reuniões)|
+------------------------------------------+----------------------------+
| [!] CRÍTICO — AGIR AGORA (2)             | 10:00  Grupo Alfa          |
|  • Maria (Beta Tech) • Anúncio CTWA      |   [Briefing IA] [Entrar]   |
|    Janela grátis 7d • há 3 min           | 14:30  Clínica Sol         |
|    [Responder]  [Ligar]                  |   [Briefing IA]            |
|                                          |                            |
| [●] AGUARDANDO RETORNO (5)               | REVISÃO RÁPIDA DE IA (4)   |
|  • Áudio 1m42s: "...preciso validar com  |  • Campos extraídos de     |
|    o sócio até sexta..."                 |    reunião + etapa nova    |
|    [Aprovar resposta IA]  [Abrir]        |   [Revisar tudo (1 clique)]|
|                                          |                            |
| [●] NEGÓCIOS ESFRIANDO (3)               | RITMO DO PERÍODO           |
|  • Logística Norte • R$ 48k • 9d parado  |  Resposta < 5 min:  92%    |
|    Proposta aberta 4x pelo financeiro    |  Com próximo passo: 96%    |
|    [Ligar]  [Abrir Sala]                 |                            |
+------------------------------------------+----------------------------+
```

---

### 3.3 Central de Conversas Omnichannel (3 Colunas)

```text
+------------------+----------------------------+-----------------------+
| FILAS            | [WA] João — Alfa Ltda      | FICHA VIVA            |
| ▸ Não atribuídas | Janela: [CTWA 6d 14h R$0]  | R$ 36.000 • Proposta  |
| ▸ Minhas (6)     | Dono: Ana  SLA: ✓ 2m10s    | Saúde: 78/100 (▲)     |
| ▸ Aguardando (9) |----------------------------+-----------------------|
| ▸ Risco SLA (1)  | [Cliente - 14:02]          | RESUMO IA (3 linhas)  |
| ▸ Menções (2)    |  ▶ ●━━━━ 01:48  [1.5x]     | • Quer 15 licenças    |
|                  |  Texto: "Gostei do escopo, | • Objeção: prazo      |
| [Filtros: Canal, |  mas o financeiro paga em  | • Retorno na quinta   |
|  Tag, Janela]    |  2x no PIX..."             |                       |
|                  |  IA: [Condição: 2x PIX]    | PRÓXIMO PASSO         |
| • João — Alfa 2m |      [Aplicar no negócio]  | [ ] Atualizar Sala    |
|   "Áudio 1:48"   |                            |                       |
| • Carla — Sol 18m| [Nota Interna - Âmbar]     | DADOS E ATIVIDADE     |
|   "Pode mandar!" |  @marcos libera 2x PIX?    | CNPJ: 12.345... [Ver] |
| • Pedro — Sul 1h |----------------------------+ Decisor: João (CEO)   |
|   [E-mail] Aberto| [Texto] [Interno] [Templ.] | Sala: Vista 3x (14:20)|
|                  | Escreva aqui (/atalho)...  |                       |
|                  | [Agrupar linhas: LIGADO]   | [Ligar] [Sala] [Ganho]|
|                  | [Anexo][Voz][PIX][Enviar]  |                       |
+------------------+----------------------------+-----------------------+
```

**Regras visuais da Inbox:**
- **Nota interna inconfundível:** fundo âmbar, ícone de cadeado e legenda fixa *"Visível somente à equipe"*, impossibilitando envio acidental ao cliente.
- **Cabeçalho de janela e tarifa:** exibe em tempo real se a conversa está em **Janela Gratuita CTWA (até 7 dias, R$ 0,00)**, **Franquia mensal de serviço (saldo das 1.000 grátis/mês do número)**, **Tarifa unitária de serviço/utilidade em R$** ou **Janela fechada (exige template aprovado com prévia de custo)**.
- **Aviso de colisão:** iniciais/avatar pulsando quando outro colega visualiza ou digita na mesma conversa.
- **Adiar condicional (*Snooze*):** retira a conversa da fila e a devolve no horário escolhido **apenas se o cliente não responder antes**.
- **Eco do celular sinalizado:** mensagens enviadas diretamente pelo app do WhatsApp Business no modo Coexistência aparecem com selo `[Celular]` discreto.

---

### 3.4 Ficha 360° do Registro (Gaveta Lateral ou Tela Cheia)

- **Abertura em Gaveta (*Split-View*) — `GRÁTIS`:** clicar em qualquer linha, conversa ou cartão abre a ficha sem perder a lista ou o funil de fundo.
- **Coluna Esquerda (Estrutura fixa):** avatar/logotipo enriquecido, saúde explicável (0–100), barra de etapa clicável, campos agrupados em seções recolhíveis e vínculos (Empresa ↔ Pessoas ↔ Papéis no Comitê ↔ Negócios ↔ Objetos Customizados).
- **Coluna Central (Linha do Tempo Unificada):** filtros (*Tudo | Conversas | Áudios | E-mails | Ligações | Reuniões | Notas | Alterações*), busca dentro do histórico, **itens fixáveis no topo** (contrato assinado, decisão crítica, objeção principal) e agrupamento automático de eventos repetitivos.
- **Coluna Direita (Inteligência & Rede):** resumo vivo da IA, sugestões pendentes em 1 clique, sinais de compra recentes, **Grafo de Relacionamento** (*melhor colega para apresentação quente*) e acesso direto à Sala de Vendas Digital.
- **Editor Visual de Layout de Ficha — `PREMIUM (Scale+)`:** permite montar visões diferentes por perfil (ex.: SDR enxerga qualificação e sinais; Financeiro enxerga CNPJ, condições, parcelas e status de pagamento).

---

### 3.5 Modos de Visualização Sobre os Mesmos Dados

| Visão | Faixa | Comportamento Visual e Controles |
| :--- | :---: | :--- |
| **Kanban (Pipeline)** | `GRÁTIS` (1 funil) / `PRO+` (múltiplos) | Colunas com contagem, valor bruto e ponderado; **limite visual de WIP** por etapa; **raias horizontais (*swimlanes*)** por vendedor, origem ou prioridade; selo de próxima atividade (**Verde** futura / **Amarelo** hoje ou esfriando / **Vermelho** atrasada ou sem passo); edição inline de valor e data. |
| **Lista Compacta** | `GRÁTIS` | Varredura densa com filtros combinados e seleção múltipla. |
| **Tabela Editável (Planilha)** | `PRO+` | Colunas congeláveis, redimensionáveis, **edição célula a célula**, preenchimento por arraste, fórmulas, agrupamento por qualquer campo, ações em lote reversíveis e visões salvas. |
| **Calendário** | `GRÁTIS` (próprio) / `PRO+` (equipe + fechamentos) | Reuniões, tarefas, previsões de fechamento e renovações com reagendamento por arraste. |
| **Mapa Geográfico** | `SCALE+` | Pinos agrupados (*clusters*), mapa de calor de receita, busca por raio e desenho livre de polígonos de território. |

---

### 3.6 Visão do Comprador: Sala de Vendas Digital & Proposta Interativa — `PREMIUM (Pro+)`

Página web limpa, veloz, com domínio/marca próprios da empresa vendedora (sem login obrigatório para visualizar; código de e-mail opcional para documentos confidenciais):

```text
+----------------------------------------------------------------------+
| [LOGO DA EMPRESA VENDEDORA]      Proposta & Plano  •  Validade: 15d  |
+----------------------------------------------------------------------+
| [▶ Vídeo curto de 60s do vendedor resumindo o escopo]                |
|                                                                      |
| ABAS: [Proposta]  [Plano de Ação Mútuo]  [Documentos]  [Dúvidas]     |
|                                                                      |
| Compare as opções:                                                   |
| +-----------------+   +------------------+   +--------------------+  |
| | ESSENCIAL       |   | ★ RECOMENDADO    |   | COMPLETO           |  |
| | R$ 2.400/mês    |   | R$ 4.100/mês     |   | R$ 6.800/mês       |  |
| | [Selecionar]    |   | [Selecionado ✓]  |   | [Selecionar]       |  |
| +-----------------+   +------------------+   +--------------------+  |
| [x] Adicional opcional: Treinamento presencial (+ R$ 1.800 único)    |
|                                                                      |
| Total: R$ 4.100/mês + R$ 1.800 único  •  Comentários na cláusula (2) |
|                                                                      |
| [✓ Aprovar e Assinar Eletronicamente]  ->  [Pagar Entrada via PIX]   |
+----------------------------------------------------------------------+
```

---

### 3.7 Visão do Cliente: Portal Pós-Venda — `PREMIUM (Scale+)`

Usa a mesma base visual da Sala de Vendas, protegida por login leve ou link mágico autenticado: exibe andamento do Onboarding e marcos concluídos, contratos assinados, faturas/boletos/comprovantes, materiais de apoio/treinamento e abertura/acompanhamento de solicitações.

---

### 3.8 Arquitetura do Aplicativo Móvel Nativo (*Offline-First*)

Cinco abas inferiores operáveis com uma mão, sem recarregar telas nem depender de sinal de rede:

| Aba | Conteúdo e Ação Principal | Faixa |
| :--- | :--- | :---: |
| **1. Hoje** | Alertas urgentes, reuniões do dia com briefing rápido, tarefas e botão flutuante central **`[Ditar Pós-Visita]`**. | `GRÁTIS` |
| **2. Inbox** | WhatsApp, Instagram, áudios transcritos (1x/1.5x/2x), notas internas e respostas rápidas. | `GRÁTIS` (WA) / `PRO+` (omni) |
| **3. Funil** | Visão otimizada em colunas deslizáveis ou lista priorizada com mudança de etapa em 1 toque. | `GRÁTIS` |
| **4. Campo / Mapa** | Carteira próxima no mapa, rota otimizada do dia, check-in/out por geocerca, foto carimbada, pedidos offline e registro de KM/despesa. | `SCALE+` |
| **5. Buscar / Mais** | Busca global offline, scanner de cartão de visita/crachá, indicador de fila de sincronização (`"4 ações offline prontas"`) e configurações. | `GRÁTIS` |

---

### 3.9 Experiência de Entrada no Aplicativo (Primeiro Acesso e Migração)

- **Configuração Instantânea por Perfil — `GRÁTIS`:** Ao criar a conta (sem cartão), o usuário responde 3 perguntas rápidas de 1 clique (*como vende*, *tamanho do time*, *origem dos dados*). O aplicativo monta imediatamente o funil, etapas, motivos de perda, respostas rápidas e vocabulário correspondente ao negócio.
- **Conjunto de Demonstração Removível — `GRÁTIS`:** 10 registros de exemplo permitem explorar todas as telas imediatamente e podem ser apagados com 1 clique.
- **Estados Vazios Acionáveis — `GRÁTIS`:** Nenhuma tela exibe apenas *"Sem dados"*. Todo vazio explica em uma linha o que viverá ali e oferece um único botão primário de preenchimento.
- **Assistente de Migração — `GRÁTIS` (CSV/XLSX) / `PRO+` (conectores de outros CRMs):** preserva proprietários, notas, anexos, datas originais de criação/fechamento, histórico de etapas e vínculos Empresa ↔ Pessoa ↔ Negócio, com prévia de reconciliação e **reversão integral por 7 dias**.

---

## 4. Dicionário de Dados, Ciclos de Vida e Motor de Higiene

### 4.1 Diagrama de Entidades Canônicas + Camada Extensível

```text
+--------------------+    Matriz / Filiais / Holding (auto-relação)
|      EMPRESA       |<----------------------------------+
| CNPJ, Razão, CNAE, |-----------------------------------+
| Porte, Setor, Dom. |
+---------+----------+
          | 1:N (ou N:N para sócios/consultores multi-empresa)
+---------v----------+     Núcleo Familiar B2C (opcional)
|       PESSOA       |-----+
| Tel(+55), E-mail,  |     |  Papéis no Comitê (N:N):
| Cargo, Consentim.  |     |  Decisor | Financeiro | Técnico |
+---------+----------+     |  Influenciador | Champion | Bloqueador
          |                v
          |      +--------------------+     +-----------------------+
          +----->|      NEGÓCIO       |---->| PROPOSTA / CPQ / SALA |
                 | Valor, Moeda, TCV, |     | ASSINATURA / CHECKOUT |
                 | MRR/ARR, Etapa,    |     +-----------+-----------+
                 | Saúde, Empurrões   |                 |
                 +---------+----------+                 v
                           |                +-----------------------+
          +----------------+--------------->| CONTRATO / PÓS-VENDA  |
          |                                 | Saúde 5 pilares, QBR, |
          v                                 | Tickets, Renovações   |
+--------------------+                      +-----------------------+
|  LINHA DO TEMPO    |
| Conversas, Áudios, |   +------------------------------------------+
| E-mails, Ligações, |   |  OBJETOS CUSTOMIZADOS (Scale: 15 | Ent.: |
| Reuniões, Notas,   |   |  ilimitados) — Relações 1:1, 1:N e N:N   |
| Sinais, Tarefas,   |   |  Ex.: Imóveis, Veículos, Projetos,       |
| Mudanças de Campo  |   |  Turmas, Equipamentos, Visitas, Apólices |
+--------------------+   +------------------------------------------+
```

- **Renomeação Nativa de Entidades — `PRO+`:** O administrador adapta os rótulos de todo o aplicativo (*Empresas → Clínicas*, *Pessoas → Pacientes*, *Negócios → Tratamentos*). Menus, filtros, relatórios, API e prompts da IA refletem a nova nomenclatura automaticamente.
- **Unidade de Negócio / Núcleo Familiar B2C — `GRÁTIS`:** Agrupa pessoas físicas relacionadas sem exigir criação artificial de "empresa".

### 4.2 Tipos de Campo e Ciclos de Estado Nativos

**Tipos de campo suportados:**
- **Básicos (`GRÁTIS`):** texto curto/longo, número, moeda, data/hora, seleção única/múltipla, caixa booleana, URL, telefone, e-mail, anexo.
- **Validados BR (`GRÁTIS`):** CPF, CNPJ, CEP (autocompleta endereço) e Inscrição Estadual, com validação automática de dígito verificador.
- **Campos em Cascata / Dependentes (`PRO+`):** o valor do campo pai filtra as opções do filho (ex.: *Estado → Cidade*; *Motivo de Perda → Submotivo*).
- **Fórmulas (`PRO+`):** cálculos em tempo real (ex.: *Valor líquido*, *Margem*, *Dias sem interação*).
- **Rollups (`SCALE+`):** agregações automáticas entre vínculos (ex.: na Empresa, soma *MRR ativo*, conta *tickets abertos*, exibe *data da última reunião*).
- **Multi-Moeda com Câmbio Histórico (`PRO+`):** registra o negócio na moeda negociada (BRL/USD/EUR) e converte para a moeda base pela cotação da data de fechamento, preservando relatórios passados imutáveis.
- **Atributos IA (`PRO+`):** campos definidos em português natural preenchidos a partir das conversas/fontes, exibindo sempre a citação clicável.

**Estados canônicos por objeto:**
- **Negócio:** `Aberto` (em etapas customizáveis) → `Ganho` · `Perdido` (com motivo obrigatório) · `Pausado / Nutrição` (com data de retomada) · `Reaberto` (preservando histórico).
- **Conversa:** `Nova` → `Em atendimento` → `Aguardando cliente` → `Adiada (Snooze)` → `Resolvida` (reabre automaticamente se o cliente mandar nova mensagem).
- **Proposta / Sala:** `Rascunho` → `Aguardando aprovação interna` → `Enviada` → `Visualizada` → `Em revisão (comentários)` → `Assinada` → `Paga` · `Expirada` · `Recusada`.
- **Ticket Pós-Venda:** `Aberto` → `Em análise` → `Aguardando cliente` → `Resolvido` → `Fechado` (dispara NPS/CSAT).
- **Contrato:** `Em implantação` → `Ativo` → `Em renovação` → `Renovado` · `Em risco` · `Cancelado`.

### 4.3 Grafo de Inteligência Relacional — `PREMIUM (Scale+)`

- **Força de Relacionamento (0–100):** calculada **exclusivamente por metadados** (recência, frequência, bilateralidade de resposta, reuniões conjuntas e tempo médio de retorno), sem exigir leitura do corpo de e-mails privados.
- **Decaimento Temporal:** relações antigas sem contato perdem força gradualmente, impedindo falsas recomendações de "contato quente".
- **Apresentações Quentes (*Warm Intros*):** ao abrir qualquer conta alvo, aponta qual colega possui o vínculo mais forte atualmente e permite solicitar apresentação interna em 1 clique.
- **Blindagem Privada e Continuidade:** bloqueio automático de contatos pessoais/colegas internos e preservação institucional completa do grafo quando um vendedor deixa a empresa.

### 4.4 Pipeline Permanente de Higiene em 6 Etapas

**Regra arquitetural absoluta:** nenhum registro é enriquecido antes de ser validado e deduplicado.

```text
[1. VALIDAR] ─> [2. DEDUPLICAR] ─> [3. PADRONIZAR] ─> [4. ENRIQUECER] ─> [5. PONTUAR] ─> [6. ARQUIVAR]
```

1. **Validar (`GRÁTIS`):** e-mail válido/não descartável, dígito de CPF/CNPJ, origem rastreada e bloqueio de endereços em lista de bounce.
2. **Deduplicar (`GRÁTIS` alerta / `PRO+` mesclagem assistida/automática):** correspondência exata (telefone, e-mail, CNPJ) e aproximada (*fuzzy*: nome semelhante + domínio/cidade). Mescla mantendo toda a linha do tempo e conversas intactas.
3. **Padronizar (`GRÁTIS` básico / `PRO+` regras):**
   - **Normalização Brasileira de Telefones (+55):** reconcilia automaticamente celulares com **8 e 9 dígitos** (ex.: `+55 11 98765-4321` e `11 8765-4321` são reconhecidos como o mesmo contato).
   - Padronização de capitalização, cargos, cidades e UF.
4. **Enriquecer em Cascata (*Waterfall*) (`PRO+`):** encadeia múltiplos provedores em ordem crescente de custo por acerto — começa pela base pública de CNPJ/Receita (razão social, CNAE, porte, situação cadastral, capital social, quadro societário) e só consulta bases secundárias para dados faltantes (e-mail/telefone direto, setor, tamanho, domínio), parando no **primeiro dado verificado** e exibindo fonte + data da verificação.
5. **Pontuar em Dois Eixos Separados (`SCALE+`):**
   - **Fit Score (0–100):** aderência estática ao perfil de cliente ideal.
   - **Signal / Intent Score (0–100):** urgência comportamental de compra agora.
6. **Arquivar / Resfriar (`PRO+`):** contatos inativos por prazo configurável saem das filas e disparos ativos sem serem excluídos, protegendo entregabilidade e nitidez dos relatórios.

**Rede de Segurança (`GRÁTIS` / `PRO+`):**
- **Lixeira reversível de 30 dias** (`GRÁTIS`) preservando todos os vínculos.
- **Histórico campo a campo** (valor anterior, novo valor, autor — humano, automação, importação ou IA — data/hora): 30 dias (`GRÁTIS`) / ilimitado (`PRO+`).
- **Desfazer importação e edição em massa** (`GRÁTIS`).

### 4.5 Paridade Estrita Interface ↔ API ↔ Agentes MCP
Existe **um único modelo de dados e uma única camada de permissão**. Tudo o que aparece na interface é acessível exatamente com os mesmos nomes, relações e regras via API REST, Webhooks e servidor MCP.

---

## 5. Catálogo Integral de Módulos e Recursos (16 Módulos)

> **Faixas:** `GRÁTIS` · `PRO` *(Premium)* · `SCALE` *(Premium)* · `ENTERPRISE` *(Premium)*

---

### Módulo 1 — Central de Conversas Omnichannel e Mensageria Oficial

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **WhatsApp API Oficial + Modo de Coexistência** | `GRÁTIS` (1 nº) / `PRO+` (múltiplos) | Conexão oficial homologada (zero risco de banimento). Mantém o app do celular funcionando simultaneamente no mesmo número enquanto o CRM opera filas, automações e IA. |
| **Tratamento Nativo de Eco na Coexistência** | `GRÁTIS` | Mensagens enviadas pelo celular entram marcadas como `[Celular]`: **não** consomem tarifa da API, **não** abrem/renovam janela de 24h e **não** disparam bots/automações em loop. Exibe aviso transparente das limitações oficiais (grupos, listas de transmissão, localização ao vivo e visualização única não sincronizam; vazão máxima de 20 msg/s). |
| **Medidor de Franquia e Tarifas em Tempo Real** | `GRÁTIS` | Painel por número exibindo o saldo das **1.000 mensagens de serviço gratuitas/mês**, custo unitário estimado em R$ (serviço, utilidade, marketing, autenticação) e alertas em 80% / 100% da franquia (além de alerta preventivo se houver problema no meio de pagamento da conta oficial). |
| **Anti-Fragmentação de Mensagens** | `GRÁTIS` (alerta) / `PRO+` (auto) | Agrupa automaticamente frases consecutivas de agentes de IA e fluxos em um único balão limpo e avisa atendentes humanos que picam frases em vários envios — reduzindo o custo por conversa. |
| **Janela Gratuita CTWA (até 7 dias)** | `PRO+` | Reconhece leads vindos de anúncios Click-to-WhatsApp, prioriza primeira resposta **dentro de 24h** (destravando até 7 dias com R$ 0,00 em todas as categorias, renováveis a cada resposta do cliente), exibe cronômetro regressivo verde e avisa 48h antes do encerramento. |
| **Transcrição Própria de Áudio (OPUS → PT-BR)** | `GRÁTIS` (60 min/mês) / `PRO+` (ilimitada) | Baixa e transcreve automaticamente áudios do WhatsApp em `< 5 s`, com texto pesquisável na busca global, resumo para áudios > 2 min e player **1x / 1.5x / 2x**. |
| **Formulários Interativos Nativos no WhatsApp** | `PRO+` | Botões, listas selecionáveis, carrossel de catálogo e mini-formulários dentro do próprio chat (qualificação, agendamento, cadastro de endereço/CNPJ e NPS) sem expulsar o cliente da conversa. |
| **Instagram Direct, Mensageiro Social e Webchat** | `PRO+` | Convergem para a mesma fila preservando identidade unificada quando o cliente muda de canal. |
| **Gestor de Templates Oficiais + Saúde do Número** | `GRÁTIS` (básico) / `PRO+` (completo) | Criação, submissão, aprovação, prévia de custo e monitor de qualidade/limite diário do número com pausa preventiva de disparos caso a reputação caia. |
| **Roteamento, Turnos, Feriados e SLA** | `PRO+` | Filas por setor, *round-robin* ponderado, limite de conversas simultâneas, calendário de **feriados nacionais/regionais** e escalonamento automático por SLA estourado. |
| **Colisão, Menções, Snooze e Resumo de Transferência** | `GRÁTIS` (colisão + notas) / `PRO+` (resumo IA) | Transfere atendimento entre áreas anexando automaticamente um resumo de 3 linhas do histórico. |
| **Biblioteca de Mídia e Respostas Rápidas (`/atalho`)** | `GRÁTIS` | Snippets com variáveis dinâmicas, PDFs, vídeos curtos e áudios padrão acessíveis em 1 toque. |

---

### Módulo 2 — E-mail de Alta Produtividade e Entregabilidade

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Sincronização Bidirecional (OAuth/IMAP)** | `GRÁTIS` (1 conta/usuário) / `PRO+` (múltiplas + compartilhadas) | Threads agrupadas e vinculadas automaticamente às pessoas, empresas e negócios correspondentes. |
| **Compartilhamento Seletivo (Metadados vs Corpo)** | `PRO+` | Permite exibir *"e-mail trocado há 2 dias"* sem expor conteúdo confidencial de assuntos restritos. |
| **Bloqueio de Domínios Internos e Pessoais** | `GRÁTIS` | Mantém conversas internas da empresa e vida pessoal fora do banco do CRM. |
| **Rastreamento de Abertura e Clique** | `GRÁTIS` (histórico) / `PRO+` (alerta ao vivo + gatilho) | Notifica o vendedor no instante em que uma proposta ou e-mail antigo é reaberto. |
| **Diagnóstico de Entregabilidade (SPF/DKIM/DMARC)** | `PRO+` | Valida registros do domínio antes de liberar cadências, evitando queda na caixa de spam. |
| **Aquecimento Guiado, Limites e Espaçamento** | `PRO+` | Envios distribuídos com intervalo aleatório e pausa automática se bounce/reclamação subir. |
| **Supressão Global (Bounce / Opt-out)** | `GRÁTIS` | Impede qualquer usuário de disparar novamente para e-mails inválidos ou descadastrados. |
| **Envio Agendado + Retorno "Se Não Responder"** | `GRÁTIS` | Respeita horário comercial do fuso do destinatário e devolve a thread à fila se não houver resposta. |

---

### Módulo 3 — Gestão de Pipeline, Negócios Complexos e Processos Guiados

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Venda Orientada à Próxima Atividade + *Rotting*** | `GRÁTIS` (1 funil) / `PRO+` (múltiplos) | Indicador visual verde/amarelo/vermelho em todo cartão e alerta de negócio parado configurável por etapa. |
| **Processos Guiados por Transição (*Gates*)** | `PRO+` | Micro-modal exigindo campos ou evidências apenas ao clicar em avançar de etapa; bloqueia pulos proibidos e dispara aprovações/automações. |
| **Contador de Empurrões da Data de Fechamento** | `PRO+` | Expõe automaticamente quantas vezes o prazo estimado foi adiado (*"Empurrado 3x"*). |
| **Detector de Pulo e Tempo em Cada Etapa** | `PRO+` | Registra permanência exata por estágio para revelar gargalos reais de conversão. |
| **Produtos, Recorrência, Marcos e Multi-Moeda** | `GRÁTIS` (simples) / `PRO+` (completo) | Combina itens avulsos + assinaturas (TCV, MRR, ARR) + parcelas por marco (ex.: 40% entrada / 60% go-live). |
| **Equipes de Negócio (*Deal Teams*) e Rateio** | `SCALE+` | Atribui percentuais de receita e comissão entre SDR, Executivo, Técnico e Parceiro somando 100%. |
| **Macros de 1 Clique** | `PRO+` | Dispara pacote repetitivo de ações (mover etapa + enviar template + criar tarefa + notificar). |
| **Motivos/Submotivos de Perda + Reativação** | `GRÁTIS` (simples) / `PRO+` (estruturado + retorno) | Motivo *"Sem verba agora"* agenda automaticamente reativação em prazo definido. |
| **Metas Visuais e Modo Mural/TV** | `PRO+` | Tela cheia com ritmo de meta vs dias úteis, comemoração de vendas fechadas e *streaks* de SLA. |

---

### Módulo 4 — Filas Inteligentes, Sinais de Compra e Cadências Multicanal

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Filas Inteligentes Dinâmicas** | `GRÁTIS` (3) / `PRO+` (ilimitadas) | Listas auto-atualizáveis por critérios combinados; ao concluir a ação, o registro sai sozinho da fila. |
| **Catálogo de Sinais de Compra (*Intent Signals*)** | `SCALE+` | Mudança de cargo de decisor, reabertura de proposta antiga, visita a página de preço, contratação de vagas relacionadas, abertura de filial/mudança societária (CNPJ), queda de uso, renovação próxima e menção a concorrente. |
| **Cadências / Sequências Multicanal** | `PRO+` | E-mail, WhatsApp (template fora da janela / texto dentro), tarefa de ligação e etapa manual social, respeitando fuso e **feriados nacionais/regionais**. |
| **Parada Automática *Cross-Channel*** | `PRO+` | Resposta em **qualquer** canal (WhatsApp, e-mail, ligação, reunião ou assinatura) pausa toda a cadência nos demais canais instantaneamente. |
| **Cadência por Desfecho da Ligação** | `SCALE+` | Botões como *"Não atendeu"* ou *"Caixa postal"* avançam imediatamente para a próxima etapa (ex.: WhatsApp contextual). |
| **Teste A/B Nativo** | `PRO+` | Divide automaticamente leads entre variantes de texto/assunto e mede taxa de resposta positiva. |
| **Personalização em Lote com IA** | `PRO+` | Ajusta a abertura de cada mensagem com base no site, setor, vaga aberta ou conversa anterior. |

---

### Módulo 5 — Telefonia VoIP Nativa, Discadores e Assistência ao Vivo

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Clique-para-Ligar (Web e Mobile) + Registro Automático** | `PRO+` *(uso transparente)* | Chamada direta da ficha/fila com duração e desfecho salvos automaticamente. |
| **Números Locais por DDD e Portabilidade** | `PRO+` | Aquisição rápida de números regionais ou portabilidade do número atual. |
| **Identificador Local Dinâmico (DDD Correspondente)** | `SCALE+` | Seleciona o DDD compatível com a região do prospect (ou o último número pelo qual ele já atendeu). |
| **Discador Sequencial (*Power Dialer*)** | `SCALE+` | Percorre automaticamente uma Fila Inteligente sem busca nem discagem manual. |
| **Discador Preditivo + Correio de Voz em 1 Clique** | `SCALE+` | Discagem paralela conectando o vendedor apenas ao humano que atender + recado gravado instantâneo. |
| **URA de Retorno + Pop-up de Ficha** | `SCALE+` | Retorno do cliente cai no dono da oportunidade já com histórico e resumo IA abertos antes do "alô". |
| **Assistência ao Vivo em Chamada (*Live Call Assist*)** | `SCALE+` | **Battlecards de objeção** disparados ao vivo por palavra-chave (preço, prazo, concorrente), alerta suave de monólogo (`> 90 s`), medidor fala/escuta em tempo real e checklist de discovery auto-marcado conforme a conversa evolui. |
| **Gravação, Transcrição Diarizada e Scorecard** | `SCALE+` | Aviso legal configurável, separação de falantes, marcação de objeções/compromissos e avaliação por metodologia. |
| **Escuta Silenciosa, Sussurro e Intervenção** | `ENTERPRISE` | Orientação ao vivo para vendedores em treinamento sem o cliente ouvir. |

---

### Módulo 6 — Propostas Interativas, CPQ Leve, Sala Digital, Assinatura e Pagamentos

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Proposta Simples (PDF + Link)** | `GRÁTIS` (marca discreta) | Gerada em segundos com os itens do negócio. |
| **Proposta Web Interativa + Edição Viva Pós-Envio** | `PRO+` | Marca própria (*white-label*), cenários comparáveis (Essencial / Recomendado / Completo), adicionais selecionáveis recalculando total em tempo real e edição ao vivo sem arquivos *"v2/v3"*. |
| **Resumo Tributário e Condições Comerciais BR** | `PRO+` | Descontos por item/total, entrada + recorrência, parcelamento e resumo informativo de impostos/retenções (ICMS/IPI/ISS/ST) vindos da tabela ou ERP. |
| **Alçadas de Aprovação (CPQ Leve)** | `SCALE+` | Ex.: até 10% livre; 11–20% aprovação do gestor em 1 clique; >20% ou prazo fora da política escala em cascata (`ENTERPRISE`). |
| **Sala de Vendas Digital** | `PRO+` | Link único reunindo vídeo curto do vendedor, descoberta, proposta viva, caso de sucesso, dossiê de segurança/LGPD, FAQ e contrato. |
| **Plano de Ação Mútuo (MAP) Colaborativo** | `PRO+` | Marcos, datas e responsáveis compartilhados entre vendedor e comprador, com lembretes automáticos e permissão de edição pelo cliente. |
| **Comentários na Cláusula / Seção** | `PRO+` | Jurídico e financeiro comentam exatamente ao lado da cláusula ou item dentro da sala. |
| **Segurança da Sala + Descoberta do Comitê** | `PRO+` | Expiração de link, verificação por e-mail, restrição por domínio e revogação por usuário. Encaminhamentos revelam novos decisores com alerta ao vivo do tempo gasto em cada página. |
| **Assinatura Eletrônica Jurídica Nativa** | `PRO+` | Ordem sequencial de signatários, autenticação por e-mail/WhatsApp/SMS, hash, IP, data/hora e certificado de evidências consolidado. |
| **Checkout Integrado: PIX, Boleto e Cartão** | `PRO+` | Pós-assinatura imediato na mesma tela ou link no WhatsApp: **PIX (QR + Copia e Cola com baixa automática)**, Boleto registrado e Cartão parcelado/recorrente. Baixa move para *Ganho*, aciona NF-e no ERP e abre o onboarding. |

---

### Módulo 7 — Inteligência Artificial Nativa, Memória e Agentes Governados

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Transcrição + Resumo em 4 Blocos** | `GRÁTIS` (cota) / `PRO+` (incluso) | Contexto, Dúvidas/Objeções, Compromissos e Próximo Passo. |
| **Assistente Conversacional do Workspace** | `GRÁTIS` (cota) / `PRO+` (incluso) | Consultas em português natural sobre todo o histórico (com citações clicáveis) e entrada por voz. |
| **Copiloto de Resposta na Caixa de Entrada** | `PRO+` | Rascunhos alinhados ao tom da marca, histórico completo e base de conhecimento (PDFs, preços, políticas). |
| **Briefing Pré-Reunião Automático** | `PRO+` | Gerado 30 min antes: contexto da conta, participantes, últimas trocas, riscos e 3 perguntas sugeridas. |
| **Bot de Reunião e Ditado Pós-Visita → Revisão 1 Clique** | `PRO+` | Transcreve reuniões online ou áudios de campo, extrai tarefas, sugere etapa, preenche campos e redige o follow-up para aprovação única. |
| **Atributos IA em Tabela + *Backfill* com Amostra** | `PRO+` | Preenche colunas em linguagem natural mostrando prévia em 10 registros antes de rodar na base. |
| **Agente Autônomo 24/7 (Qualificação + Agenda)** | `SCALE+` | Responde em `< 10 s` no WhatsApp/Webchat (garantindo janela CTWA de 7d), consulta agenda real, qualifica, preenche ficha e transborda ao humano diante de alta intenção, reclamação ou exceção. |
| **Agente de Higiene e Pesquisa de Contas** | `SCALE+` | Rastreia sinais públicos, duplicatas latentes e incoerências entre conversa e etapa do funil. |
| **Construtor de Fluxos/Agentes em Linguagem Natural** | `SCALE+` | Descreve a regra em português; gera o fluxo visual e simulação de teste para revisão. |
| **Console de Observabilidade e Sandbox de Agentes** | `SCALE+` | Conversas resolvidas, taxa e motivo de transbordo, custo real em R$ por resultado, flags de erro reportadas pelo time e ambiente de teste antes de publicar novo prompt. |
| **Agente de Voz Outbound** | `ENTERPRISE` | Triagem imediata (`< 60 s`) de formulários ou confirmação de reuniões, estritamente dentro de consentimento e horários legais. |

---

### Módulo 8 — Inteligência de Receita, Comitê de Compra e Previsibilidade

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Score de Saúde do Negócio (0–100) Explicável** | `SCALE+` | Combina evidências reais e lista exatamente o que somou e o que descontou pontos. |
| **Mapa Automático do Comitê de Compra** | `SCALE+` | Reconhece envolvidos via e-mail, reuniões e acessos à Sala, alertando lacunas (ex.: falta financeiro/jurídico em proposta alta). |
| **Delta Semanal de Pipeline** | `SCALE+` | Compara semana vs semana: novos, avançaram, retrocederam, alteraram valor, empurraram data, ganhos e perdidos. |
| **Previsibilidade (*Forecast*) Anti-Teatro** | `SCALE+` | Três colunas: *Commit declarado* vs *Risco ajustado pelas evidências das conversas (IA)* vs *Ritmo necessário pelos dias úteis restantes* — com consolidação vendedor → gerente → diretor. |
| **Análise de Ganhos, Perdas e Concorrentes** | `SCALE+` | Agrupa automaticamente objeções recorrentes e menções a concorrentes com taxa de vitória associada. |
| **Scorecards de Coaching por Competência** | `SCALE+` | Compara discovery, contorno de objeções, fala/escuta e SLA por vendedor contra o padrão de alta performance da própria equipe. |

---

### Módulo 9 — Pós-Venda, Sucesso do Cliente, Suporte Leve e Expansão

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Handoff Venda → Implantação (com Dossiê IA)** | `GRÁTIS` (manual) / `PRO+` (auto) | Ao ganhar, abre cartão de Onboarding já preenchido com escopo, dores, promessas, prazos, riscos e contatos-chave. |
| **Plano de Sucesso Compartilhado** | `PRO+` | Marcos trimestrais compartilhados na Sala/Portal. |
| **Tickets Leves Integrados** | `GRÁTIS` (básico) / `PRO+` (SLA + auto) | Solicitações de suporte ficam visíveis no histórico do cliente (vendas nunca liga cobrando renovação sem saber de um problema aberto). |
| **Saúde do Cliente em 5 Pilares** | `SCALE+` | (1) Adoção/Uso via API, (2) Engajamento/Reuniões, (3) Suporte/Tickets, (4) Comercial/Inadimplência e (5) **Sentimento qualitativo das conversas, e-mails e pesquisas**. |
| **Gerador Automático de QBR / Revisão Executiva** | `SCALE+` | Página/apresentação com entregas, uso, chamados resolvidos, resultados e oportunidades de expansão. |
| **Alertas 90/60/30 Dias + Negócio Filho de Renovação** | `PRO+` | Cria oportunidades de renovação/upsell automaticamente no funil dedicado. |
| **NPS / CSAT Nativo (WhatsApp e E-mail)** | `PRO+` | Botões interativos gravando nota na ficha e acionando playbook de recuperação para detratores (0–6). |
| **Portal do Cliente White-Label** | `SCALE+` | Acompanhamento de implantação, contratos, faturas, treinamentos e solicitações. |

---

### Módulo 10 — Captação de Leads, Agendamento e Atribuição

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Formulários Embutíveis com Roteamento** | `GRÁTIS` (1, marca) / `PRO+` (ilimitados, condicional, white-label) | Captura UTMs e redireciona automaticamente ao agendamento conforme perfil. |
| **Agendamento (*Round-Robin* Ponderado e Coletivo)** | `GRÁTIS` (1 tipo) / `PRO+` (múltiplos + equipe + buffers) | Respeita tempo de respiro, limite diário e agenda reuniões conjuntas (Executivo + Técnico). |
| **Sequência Anti-Falta (*Anti-No-Show*)** | `PRO+` | Lembretes automáticos 24h, 1h e 10 min antes via WhatsApp/e-mail/SMS com confirmação ou remarcação em 1 toque. |
| **Extensão de Navegador (1 Clique)** | `GRÁTIS` | Captura contatos e empresas de sites, redes profissionais ou e-mails abertos. |
| **Importador Inteligente (CSV/XLSX) com Desfazer** | `GRÁTIS` | Detecta colunas, normaliza +55, valida CPF/CNPJ, mostra prévia de duplicatas e reverte tudo por 7 dias. |
| **Atribuição CTWA + Devolução de Conversão Offline** | `PRO+` | Vincula anúncio/campanha e devolve eventos de *Lead Qualificado* e *Venda Fechada (R$)* à plataforma de anúncios. |
| **Atribuição de Receita (1º, Último Toque e Linear)** | `PRO+` | Liga cada origem e campanha diretamente ao valor efetivamente recebido. |

---

### Módulo 11 — Operações de Campo e Experiência Mobile (*Offline-First*)

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Leitura, Edição e Criação *Offline-First*** | `GRÁTIS` | Carteira sincronizada localmente; fila de envio com resolução segura de conflito ao reconectar. |
| **Ditado Pós-Visita (Áudio → CRM)** | `GRÁTIS` (cota) / `PRO+` (ilimitado) | Transcrição limpa, extração de campos, etapa e lembrete em 1 toque. |
| **Scanner de Cartão de Visita / Crachá** | `GRÁTIS` | Cria contato + empresa pela câmera com opção de enviar apresentação no WhatsApp imediatamente. |
| **Identificador de Chamadas + Pós-Ligação** | `GRÁTIS` | Reconhece quem está ligando e sugere registro ao encerrar. |
| **Notificações Acionáveis** | `GRÁTIS` | Responder, aprovar desconto ou concluir tarefa direto da tela bloqueada. |
| **Pedidos Offline em Campo** | `SCALE+` | Catálogo com tabela do cliente, desconto permitido e regra de pedido mínimo; envia ao reconectar. |
| **Mapa, Rotas Multi-Parada e Alerta Curva A** | `SCALE+` | Sugere clientes próximos para encaixar em buracos de agenda, otimiza 8–15 visitas e alerta contas importantes sem visita recente. |
| **Check-in / Check-out (Geocerca, Foto e KM)** | `SCALE+` | Validação por raio, foto carimbada com data/hora e registro rápido de quilometragem/despesa. |

---

### Módulo 12 — Motor Unificado de Automação e Ordem de Precedência

Para impedir conflitos, loops infinitos ou mensagens duplicadas entre regras distintas, o motor impõe uma **única pilha estrita de autoridade**:

1. **Camada 1 — Validação e Higiene** (impede duplicatas e lixo antes de qualquer ação).
2. **Camada 2 — Processos Guiados por Transição** (autorizam e governam a mudança de etapa).
3. **Camada 3 — Fluxos de Automação / Reação** (disparam tarefas, mensagens, webhooks e bots).
4. **Camada 4 — Agentes Autônomos** (agem apenas quando não existe bloqueio humano ativo ou colisão).

*Cada campo ou ação tem uma única autoridade primária; o editor aponta visualmente qualquer conflito antes de publicar.*

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Regras Simples ("Quando X, faça Y")** | `GRÁTIS` (até 3) | Gatilhos essenciais de entrada e lembrete. |
| **Construtor Visual Unificado (Automações + Bots)** | `PRO+` | Um só canvas sem cobrança por passo: condicionais, *"esperar até evento ou prazo"*, teste A/B, sub-fluxos reutilizáveis, blocos IA e chamadas HTTP. |
| **Modo Prévia (*Dry-Run*) e Escada de Ativação** | `PRO+` | Simula o efeito sobre registros reais gerando relatório **sem alterar nenhum dado** antes de ativar em lote ou em tempo real. |
| **Anti-Loop, Versionamento e Fila de Falhas** | `PRO+` | Trava contra ciclos infinitos, histórico com *rollback* em 1 clique e fila de execuções falhas (*dead-letter*) com retentativa manual. |
| **Scripts em Nuvem Isolados** | `SCALE+` | Executa lógica customizada leve (cálculos e integrações) sem servidor externo. |

---

### Módulo 13 — Relatórios, Dashboards Executivos e Comissões

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Painel Padrão Comercial** | `GRÁTIS` | Conversão por etapa, receita ganha/perdida, ciclo médio, motivos de perda e atividades. |
| **Construtor Visual com *Drill-Down*** | `PRO+` | Arrastar-e-soltar sobre qualquer objeto/campo; clicar em qualquer métrica abre os registros subjacentes. |
| **Painéis de SLA, Economia WA e Retorno por Campanha** | `PRO+` | Tempo de resposta por canal/turno, aproveitamento de janelas gratuitas CTWA e ROAS real. |
| **Base Auditável de Comissões** | `PRO+` | Cruza ganhos, baixa financeira efetiva, estornos e rateios de *Deal Team*. |
| **Envio Executivo Automático** | `PRO+` | Resumo semanal por e-mail/WhatsApp para diretores (com assentos *Visualizador* grátis). |
| **Análises em Linguagem Natural** | `SCALE+` | Gera gráficos e comparações instantaneamente a partir de perguntas em português. |
| **Conector Incremental para BI / Data Warehouse** | `ENTERPRISE` | Sincronização de alto volume com ferramentas analíticas externas. |

---

### Módulo 14 — Integrações Nativas, API Aberta e Protocolo MCP

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **API REST Completa (Paridade 1:1 com a UI)** | `GRÁTIS` (leitura básica) / `PRO+` (completa) | Chaves por escopo mínimo, paginação rápida e documentação clara. |
| **Webhooks Assinados com Log e Replay** | `PRO+` | Histórico de entregas com status e reenvio imediato de falhas. |
| **Servidor MCP + Cliente MCP** | `PRO+` | Expõe o CRM a IAs externas (respeitando RBAC) **e** permite que nossos agentes consultem ferramentas externas do cliente (ex.: estoque ou pedido no ERP em tempo real). |
| **Conectores Nativos** | `PRO+` | E-mail/calendário corporativo, videoconferência, **ERPs e emissores de NF-e/NFS-e**, gateways financeiros/PIX, plataformas de anúncios, chat corporativo externo e ferramentas externas de automação via webhooks. |

---

### Módulo 15 — Governança, Segurança, Permissões e LGPD Brasileira

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **2FA, Sessões Ativas e Papéis Básicos** | `GRÁTIS` | Administrador e Membro (ver tudo ou próprios registros). |
| **Central Operacional LGPD** | `GRÁTIS` | Consentimento granular **por canal** (opt-in), opt-out automático por palavra-chave (*"SAIR"/"PARAR"*), relatório do titular e anonimização em 1 clique com comprovante. |
| **RBAC Granular (Papel, Time, Funil e Campo)** | `PRO+` | Oculta campos sensíveis (margem, comissão, CPF) e bloqueia exportação em massa. |
| **Protocolo Anti-Perda no Desligamento** | `PRO+` | 1 clique revoga sessões/tokens, trava exportação e redistribui carteira, conversas e tarefas preservando todo o histórico. |
| **Governança de IA e Mascaramento PII** | `SCALE+` | Escopo explícito por agente, zero treinamento externo e mascaramento opcional de CPF/cartão/dados sensíveis antes da inferência. |
| **Territórios e Multi-Unidade / Multi-CNPJ** | `ENTERPRISE` | Isolamento lógico por filial/franquia/marca (números, templates e identidade próprios) com visão consolidada para a holding. |
| **SSO/SAML, SCIM e Restrição de IP** | `ENTERPRISE` | Provisionamento e desligamento centralizados pela TI. |
| **Sandbox Isolado + Auditoria Imutável + Dados no Brasil** | `ENTERPRISE` | Ambiente espelho para testar alterações/agentes, trilha imutável de visualização/alteração/exclusão com retenção configurável e residência garantida em território nacional. |

---

### Módulo 16 — Administração Simples e Diagnóstico Contínuo

| Recurso | Faixa | Especificação Completa |
| :--- | :---: | :--- |
| **Painel de Saúde da Operação** | `PRO+` | Lista duplicatas pendentes, campos nunca preenchidos (candidatos à limpeza), automações com erro e economia gerada em mensageria oficial. |
| **Modo "Ver Como Este Usuário"** | `PRO+` | Administrador simula a visão exata de qualquer perfil para conferir permissões. |
| **Assistente de Configuração por Objetivo** | `GRÁTIS` | Traduz intenções diretas (*"Quero dividir leads entre 4 vendedores"*) em telas já pré-configuradas. |

---

## 6. Central de Notificações, Alertas e Controle de Atenção

Para evitar fadiga e desativação de notificações pela equipe, **todo alerta pertence a um de quatro níveis fixos**, respeitando **horário silencioso configurável** por usuário:

| Nível | Eventos Cobertos | Canal Padrão | Comportamento |
| :--- | :--- | :--- | :--- |
| **P0 — Urgente (Receita/SLA)** | Novo lead CTWA sem resposta (janela 7d), SLA estourado, cliente abriu tabela de preços na Sala agora, pedido de aprovação de desconto, transferência de conversa urgente, erro crítico de agente/número WA. | Push sonoro + banner in-app (+ WhatsApp opcional fora da tela) | Imediato, com botão de ação direta na notificação. |
| **P1 — Ação Rápida** | Menção `@usuario`, cliente respondeu conversa aguardando, tarefa vencendo em 15 min, briefing pré-reunião (30 min antes), cartão de revisão pós-reunião. | Push silencioso + badge in-app | Agrupa mensagens seguidas da mesma conversa em 1 único alerta. |
| **P2 — Informativo** | Tarefa concluída por colega, comentário secundário, alteração em negócio seguido, importação finalizada. | Apenas caixa in-app | Zero som, zero push. |
| **Resumo Inteligente (Digest)** | Negócios esfriando, duplicatas detectadas, saldo da franquia de mensagens, resumo semanal executivo. | E-mail / WhatsApp em horário fixo (ex.: 08h ou segunda) | Consolidado em 1 mensagem escaneável. |

*Regra anti-ruído:* o usuário marca **"Em reunião"** (ou o calendário ativa automaticamente) e recebe apenas alertas P0 que exijam escalonamento.

---

## 7. Matriz de Papéis e Permissões Padrão

Sete papéis prontos de fábrica (totalmente editáveis no `PRO+`):

| Ação / Escopo | Admin | Diretor / Gestor | Executivo de Vendas | Pré-Vendas (SDR) | CS / Suporte | Financeiro | Visualizador *(grátis)* |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Ver registros e conversas | Tudo | Time / Unidade | Próprios + Time* | Próprios + Filas | Carteira + Tickets | Ganhos / Contratos | Escopo liberado |
| Editar campos e etapas | Tudo | Time | Próprios | Qualificação | Pós-venda / Tickets | Campos financeiros | — |
| Excluir / Restaurar | Sim | Time (lixeira) | — | — | — | — | — |
| Exportar base em massa | Sim | Configurável | **Não** | **Não** | **Não** | Contratos | — |
| Aprovar descontos acima da alçada | Sim | Até sua faixa | — | — | — | Valida condição | — |
| Emitir Sala / Proposta / PIX | Sim | Sim | Sim | — | Renovação / Upsell | Cobrança | — |
| Comentar internamente (`@menção`) | Sim | Sim | Sim | Sim | Sim | Sim | Sim |
| Criar automações / Bots / Agentes | Sim | Configurável | — | — | — | — | — |
| Acessar relatórios e *Forecast* | Tudo | Time / Unidade | Próprio | Próprio | CS / SLA | Faturamento / Comissões | Painéis liberados |
| Gerir usuários / LGPD / Billing | Sim | — | — | — | — | Billing opcional | — |

*\*Totalmente ajustável por visibilidade de carteira (restrita, compartilhada por time ou aberta).*

---

## 8. Biblioteca de Modelos Prontos de Fábrica

Ao escolher seu perfil no primeiro acesso, a plataforma entrega um workspace inteiro já desenhado (`GRÁTIS`):

| Arquétipo | Funil(s) e Vocabulário | Campos e Motivos-Chave | Automações/Snippets Prontos |
| :--- | :--- | :--- | :--- |
| **Vendas Rápidas por WhatsApp** | *Novo → Qualificando → Orçamento → Fechamento → Ganho* | Origem anúncio, produto desejado, forma de pagamento (PIX/Cartão). | Respostas `/preco`, `/pix`, `/endereco`, lembrete de retorno em 24h. |
| **B2B Consultivo (Ticket Alto)** | *Prospecção → Diagnóstico → Demo → Proposta → Negociação → Jurídico → Ganho* + *Onboarding* | CNPJ enriquecido, porte, decisor, concorrente atual, orçamento, prazo. | Briefing pré-reunião, gate de proposta, handoff para implantação. |
| **Vendas Externas / Campo** | *Prospecção → Visita Agendada → Visitado → Cotação → Pedido → Recorrência* | Endereço/CEP, curva (A/B/C), tabela de preço, frequência de visita. | Registro pós-visita por voz, alerta de cliente sem visita há 30 dias. |
| **Serviços Recorrentes (Agências / SaaS)** | *Inbound → Qualificação → Reunião → Proposta → Ganho* + *Onboarding* + *Renovação* | MRR, setups, escopo, data de renovação, saúde em 5 pilares. | Alertas 90/60/30 dias de renovação, NPS pós-implantação. |
| **Clínicas / Educação (B2C Consultivo)** | *Interesse → Atendimento → Avaliação/Aula → Matrícula/Plano → Ativo* | Núcleo familiar, unidade, turno/especialidade, consentimento LGPD. | Lembretes anti-falta 24h/1h, confirmação em 1 toque no WhatsApp. |
| **Imobiliário / Ativos de Alto Valor** | *Lead → Perfil → Visita → Proposta → Análise → Escritura/Contrato* *(+ Objeto Imóveis no Scale)* | Faixa de valor, região, financiamento, entrada/permuta, proprietário. | Envio de seleção, acompanhamento pós-visita, lembrete de documentação. |

---

## 9. Fluxos Operacionais Ponta a Ponta (8 Jornadas)

### Fluxo 1 — Anúncio Click-to-WhatsApp → Janela Gratuita 7d → Agendamento
```text
[Clique no anúncio no celular]
  └─> Grava campanha/anúncio + deduplica (+55 com/sem 9º dígito)
      └─> Resposta obrigatória < 24h (Agente IA em < 10s ou alerta P0 humano)
          └─> [JANELA GRATUITA DE ATÉ 7 DIAS ATIVA — R$ 0,00/msg]
              └─> Qualificação com mensagem agrupada / formulário nativo no chat
                  └─> Agendamento real (buffers + lembretes 24h/1h/10min)
                      └─> Devolve "Lead Qualificado" p/ otimizar anúncios
  [Dia 5 sem avanço]: alerta "48h para encerrar janela gratuita"
```

### Fluxo 2 — Coexistência (App no Celular + CRM) Sem Cobrança ou Loop
```text
[Resposta enviada direto no app do celular]
  └─> Chega como ECO -> Exibe na timeline com selo [Celular]
      ├─> Não gera cobrança na API Oficial
      ├─> Não abre/renova janela de 24h para envios da API
      ├─> Não aciona gatilho inbound nem acorda bot/IA
      └─> Atualiza status "Aguardando cliente" e limpa alerta de SLA
```

### Fluxo 3 — Sessão de Alta Velocidade Inside Sales + Assistência ao Vivo
```text
[Abre Fila "Fit > 70 • Contato Hoje"] -> [Iniciar Sessão]
  └─> Discador liga com DDD local correspondente
      ├─> [Não atendeu]: 1 clique "Recado + WhatsApp curto" -> próximo
      └─> [Atendeu]:
            • Transcrição ao vivo + checklist de discovery auto-marcado
            • Cliente cita concorrente -> battlecard surge em 1s
            • Vendedor fala > 90s -> alerta discreto "Faça uma pergunta"
            • Ao desligar: IA preenche campos + agenda próximo passo
```

### Fluxo 4 — Reunião (Vídeo ou Presencial) → Revisão em 1 Clique
```text
[Reunião termina] ──(Vídeo: bot transcreve)──┐
                  ──(Campo: dita 30s)────────┼─> [Card Único de Revisão]
                                             │   • Resumo em 4 blocos
                                             │   • Campos + fonte clicável
                                             │   • Etapa sugerida
                                             │   • Tarefas + datas extraídas
                                             │   • Rascunho de follow-up
                                             └─> [Aprovar e Enviar (1 clique)]
```

### Fluxo 5 — Fechamento Completo (CPQ → Sala → Assinatura → PIX → ERP → CS)
```text
[Avança p/ Proposta] -> (Gate pede decisor/itens) -> [Desconto 15%]
  └─> Acima da alçada (10%) -> Aprovação em 1 clique pelo gestor no CRM
      └─> Sala Digital (vídeo + opções A/B/C + MAP + contrato vivo)
          └─> Jurídico comenta na cláusula -> ajuste ao vivo (zero PDF v2/v3)
          └─> Financeiro abre tabela -> alerta P0 + adicionado ao comitê
          └─> Assinatura sequencial jurídica
              └─> Checkout PIX (QR/Copia e Cola) / Boleto / Cartão
                  └─> Baixa automática -> Status GANHO
                      ├─> Devolve venda (R$) p/ plataforma de anúncios
                      ├─> Dispara webhook ERP emitir NF-e
                      └─> Cria Onboarding com dossiê completo pela IA
```

### Fluxo 6 — Prevenção de Churn e Renovação
```text
[Uso alto, MAS 3 tickets tensos em 10 dias]
  └─> Pilar "Sentimento Qualitativo" derruba Health Score (82 -> 54)
      └─> Playbook cria contato proativo de CS + bloqueia abordagem cega de upsell
          └─> Após recuperação + 60 dias p/ vencimento:
              └─> Gera QBR automática + negócio filho no funil de Renovação
```

### Fluxo 7 — Venda Externa (Campo) Sem Sinal
```text
[Wi-Fi matinal]: baixa carteira, catálogo e tabelas de preço
  └─> [Sem sinal]: check-in geocerca -> foto carimbada -> pedido offline
      (respeitando pedido mínimo) -> ditado 30s
  └─> [Selo discreto: "4 ações salvas offline"]
  └─> [Reconecta]: sync silencioso -> envia pedido -> transcreve ditado
      -> atualiza ficha -> envia resumo ao cliente no WhatsApp
```

### Fluxo 8 — Desligamento de Vendedor Sem Perda de Receita
```text
[Admin clica "Desligar Usuário"]
  └─> Revoga sessões web/mobile/API imediatamente + bloqueia exportação
  └─> Lista: 18 negócios | 6 conversas abertas | 11 tarefas
  └─> Redistribui em lote ou round-robin preservando 100% do histórico,
      áudios, grafo de relacionamento e Salas Digitais ativas
```

---

## 10. Funcionamento da Camada de Inteligência Artificial

### Arquitetura de Escrita Segura em 4 Camadas
```text
[1. CAPTURA]    -> Guarda evento bruto imutável (ID, origem, data, áudio/texto)
      │
[2. IDENTIDADE] -> Resolve pessoa/empresa/negócio (se ambíguo, não inventa)
      │
[3. PROPOSTA]   -> Extrai fatos, tarefas e rascunhos com citação-fonte clicável
      │
[4. ESCRITA]    -> Aplica apenas conforme nível de autonomia + RBAC do usuário
                   (protege campos manuais, grava auditoria e oferece Desfazer)
```

### Escada de Autonomia Governada
| Nível | Modo | Faixa | Proteções |
| :---: | :--- | :---: | :--- |
| **1. Assistivo** | Lê, transcreve, resume e sugere | Todas | Zero escrita automática. |
| **2. Co-Piloto** | Prepara campos, etapas, tarefas e respostas | `PRO+` | Fonte clicável + aprovação em 1 clique. |
| **3. Agente Autônomo** | Responde, qualifica, agenda, pesquisa e higieniza 24/7 | `SCALE+` | Cercas explícitas, sandbox prévio, console de observabilidade, teto rígido em R$, transbordo automático, *Kill Switch* global e Desfazer. |

### Garantias Internas
- **Memória factual com data e decaimento:** armazena fatos datados (*"Prefere pagar dia 15 — dito em 12/09"*), sobrepondo automaticamente fatos antigos contraditórios.
- **Abstenção obrigatória:** sem evidência clara na fonte, o campo fica vazio ou sinalizado para revisão humana.
- **Privacidade absoluta:** zero uso de dados, áudios ou conversas de clientes para treinamento de modelos externos.
- **Roteamento inteligente de capacidade:** tarefas simples (transcrição, extração, classificação) usam modelos ultrarrápidos; raciocínio de qualificação, negociação e diagnóstico usa modelos de alta capacidade.

---

## 11. Arquitetura Grátis vs. Premium e Transparência Financeira

### Regras Comerciais
- **Cobrança em Reais (R$)**, sem taxa obrigatória de implantação e sem mínimo artificial de licenças no Pro.
- **Assentos *Visualizador* grátis e ilimitados** em todas as faixas pagas (diretoria, financeiro e sócios acompanham gráficos e aprovações sem custo).
- **Zero moeda virtual de créditos.** Automações, bots determinísticos, transcrição no Pro+, cadências e IA assistiva cotidiana **não** descontam créditos extras.
- **Consumo variável apenas em dois itens (exibidos sempre em R$):**
  1. **Ações de Agentes Autônomos** acima da franquia mensal do Scale/Enterprise — com **teto máximo mensal rígido configurável** (avisa em 80% e pausa excedente em 100%, transferindo para humanos).
  2. **Infraestrutura de terceiros a custo transparente:** mensagens tarifadas da API Oficial do WhatsApp (pagas direto ou repassadas sem ágio oculto) e minutos VoIP / números locais.

### Matriz Definitiva: Grátis vs. Premium

| Recurso / Limite | **GRÁTIS** | **PRO** *(Premium)* | **SCALE** *(Premium)* | **ENTERPRISE** *(Premium)* |
| :--- | :---: | :---: | :---: | :---: |
| **Preço / Modelo** | R$ 0 / sempre *(sem cartão)* | Por usuário ativo / mês | Por usuário ativo / mês | Contrato anual dedicado |
| **Usuários ativos** | Até 3 | Ilimitados | Ilimitados | Ilimitados |
| **Assentos *Visualizador*** | — | **Grátis ilimitados** | **Grátis ilimitados** | **Grátis ilimitados** |
| **Contatos / Empresas** | 2.500 / 1.000 | 100.000 *(expansível)* | 500.000 *(expansível)* | Ilimitados |
| **Funis** | 1 | Ilimitados | Ilimitados | Ilimitados |
| **Campos customizados** | 15 | Ilimitados | Ilimitados | Ilimitados |
| **Objetos customizados + Renomeação** | — | Renomeação | Até 15 + Renomeação | Ilimitados + Renomeação |
| **Fórmulas / Cascata / Rollups** | — | Fórmulas + Cascata | + Rollups | + Rollups |
| **WhatsApp API Oficial + Coexistência** | 1 número | Múltiplos | Múltiplos | Multi-unidade / Multi-CNPJ |
| **Anti-fragmentação + Medidor 1.000/mês** | Alerta | Automático | Automático | Automático |
| **Janela CTWA 7d + Formulários no chat** | — | Incluso | Incluso | Incluso |
| **Instagram / Social / Webchat** | — | Incluso | Incluso | Incluso |
| **Transcrição própria de áudio (PT-BR)** | 60 min/mês | **Ilimitada** | **Ilimitada** | **Ilimitada** |
| **E-mail bidirecional + Entregabilidade** | 1 conta/usuário | Múltiplas + SPF/DKIM/warm-up | Completo | Completo |
| **Filas Inteligentes Dinâmicas** | 3 | Ilimitadas | Ilimitadas | Ilimitadas |
| **Visões** | Kanban + Lista | + Tabela + Calendário | + Mapa e Polígonos | Completo |
| **Gates de Transição + Macros 1 clique** | — | Incluso | Incluso | Incluso |
| **Higiene / Enriquecimento cascata** | Validação + alerta | Dedup auto + Cascata | + Agente contínuo | Completo |
| **Cadências multicanal (pausa cruzada)** | — | Incluso + A/B | + Por resultado ligação | Completo |
| **Telefonia VoIP + Discadores + Live Assist** | — | Clique-para-ligar + DDD | + Power/Preditivo + Battlecards | + Escuta/Sussurro/URA |
| **Propostas** | PDF/link *(marca)* | Interativa + viva + white-label | + CPQ e alçadas | + Cascata multi-nível |
| **Sala Digital + MAP + Assinatura + PIX** | — | **Incluso** | **Incluso** | **Incluso** |
| **IA Assistiva (resumos, copiloto, briefing)** | Cota mensal fixa | **Inclusa** | **Inclusa** | **Inclusa** |
| **Bot de Reunião + Ditado pós-visita** | Ditado (cota) | **Ilimitado** | **Ilimitado** | **Ilimitado** |
| **Atributos IA em tabela** | — | Incluso | + Backfill contínuo | Completo |
| **Agentes Autônomos 24/7 + Observabilidade** | — | — | **Franquia + teto R$** | + Agente Voz Outbound |
| **Grafo Relacional (*Warm Intros*)** | — | — | **Incluso** | **Incluso** |
| **Sinais de Compra (Fit vs Intent)** | — | — | **Incluso** | **Incluso** |
| **Inteligência de Receita + Forecast + QBR** | — | — | **Incluso** | **Incluso** |
| **Pós-Venda / Tickets / NPS / Renovação** | Manual / básico | Completo | + Saúde 5 pilares + Portal | Multi-área |
| **Formulários / Agendamento** | 1 cada *(marca)* | Ilimitados + anti-falta | Completo | Completo |
| **Mobile *Offline-First* + Cartão** | Incluso | Incluso | + Pedidos/Rotas/Geocerca | + Auditoria avançada |
| **Automação Visual + Bots *(zero taxa/passo)*** | 3 regras simples | Ilimitados + Prévia | + Scripts | + Sandbox |
| **API + Webhooks + MCP (Serv./Cliente)** | Leitura básica | Completo + MCP | + Funções | Volume dedicado |
| **Segurança / LGPD / Governança** | 2FA + LGPD básica | RBAC + Anti-perda saída | + Governança/PII IA | Territórios, Multi-CNPJ, SSO/SCIM, IP, Sandbox, Auditoria imutável, Dados no BR |

### Fronteira Natural Entre as Faixas
- **Grátis → Pro:** 4º usuário, mais de 2.500 contatos, múltiplos funis/números, Instagram/Webchat, Sala Digital + Assinatura + PIX, cadências ou remoção da marca discreta.
- **Pro → Scale:** discadores e *battlecards* ao vivo, agentes autônomos 24/7, inteligência de receita/*forecast*, *warm intros*, sinais de compra, rotas/pedidos de campo, portal do cliente ou objetos customizados.
- **Scale → Enterprise:** múltiplas unidades/CNPJs/franquias, requisitos formais de TI e auditoria (SSO/SCIM, sandbox, residência no Brasil, auditoria imutável) ou agente de voz outbound.

---

## 12. Fronteiras Definitivas e Anti-Padrões Eliminados

### O Que Não Faz Parte do Produto (10 Exclusões Deliberadas)
1. **Suíte pesada de marketing** (CMS de blog, construtor completo de landing pages, SEO e gestor de redes sociais).
2. **API não oficial de WhatsApp** (QR Code não homologado ou scraping).
3. **ERP financeiro e fiscal completo** (estoque complexo, contas a pagar/receber integral, emissão direta de NF-e/NFS-e ou folha).
4. **Gestão pesada de projetos** (Gantt, sprints, apontamento de horas).
5. **Central telefônica/helpdesk massiva** (call center receptivo de centenas de operadores ou catálogo ITIL).
6. **Moeda virtual de créditos** ou cobrança por passo de automação comum.
7. **Taxa obrigatória de implantação.**
8. **Construtor de sites ou loja virtual (e-commerce).**
9. **Uso de dados de clientes para treinamento externo** ou scraping invasivo de conversas privadas.
10. **Modelos separados para interface e API** (a paridade é única).

### Anti-Padrões do Mercado Eliminados por Design

| # | Anti-Padrão Eliminado | Solução Definitiva do Aplicativo |
| :-: | :--- | :--- |
| 1 | 30 campos obrigatórios na abertura do negócio | Apenas **1 identificador** na entrada; exigências só na transição. |
| 2 | Inbox de WhatsApp separada do pipeline | Conversa e funil integrados na mesma ficha e tela dividida. |
| 3 | Frases picadas no WhatsApp multiplicando tarifa | Anti-fragmentação automática + alerta humano + medidor de franquia. |
| 4 | Perder janela gratuita de 7d em anúncio CTWA | Prioridade `< 24h` + selo regressivo + aviso 48h antes de fechar. |
| 5 | Mensagem do celular acionando bot em loop | Tratamento nativo de eco na Coexistência (sem tarifa e sem gatilho). |
| 6 | Áudios longos travando o atendimento | Transcrição própria `< 5 s`, resumo e player 1.5x/2x. |
| 7 | E-mail de sequência após resposta no WhatsApp | Parada automática *cross-channel* em tempo real. |
| 8 | Duplicatas eternas com/sem 9º dígito no Brasil | Normalização +55 reconcilia ambos os formatos. |
| 9 | Enriquecer registro duplicado desperdiçando verba | Ordem fixa: validar → deduplicar → padronizar antes de enriquecer em cascata. |
| 10 | Propostas em PDF morto e versões *"v2_final"* | Proposta interativa viva + Sala Digital + comentários na cláusula + assinatura + PIX. |
| 11 | Análise de chamada só depois de perder a venda | *Battlecards*, alerta de monólogo e checklist **ao vivo** na ligação. |
| 12 | *Forecast* baseado em otimismo subjetivo | Commit declarado vs risco ajustado pela evidência + contador de empurrões. |
| 13 | Regras, estados e jornadas em conflito/loop | Pilha única de precedência em 4 camadas + modo prévia sem gravar. |
| 14 | Perder carteira na saída de um vendedor | Revogação instantânea + redistribuição assistida em 1 clique. |
| 15 | Cobrar licença cheia de quem só lê relatórios | Assentos *Visualizador* grátis e ilimitados em planos pagos. |
| 16 | Fatura surpresa com créditos invisíveis de IA | Cobrança em R$ somente para excedente de agentes autônomos com teto rígido. |

---

*Mapa Completo de Produto finalizado.*