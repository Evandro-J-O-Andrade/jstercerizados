# Chat IA, roteamento e comunicação humana Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar IA/LLM contextual para o site, chatbot institucional para triagem e chat humano interno persistente para comunicação autorizada dentro do sistema.

**Architecture:** O site público terá um roteador central que escolhe resposta determinística, IA contextual, handoff humano ou ação de negócio. O chat humano interno será uma superfície separada, com contratos próprios para salas, participantes, mensagens, presença e notificações, compartilhando apenas infraestrutura segura de identidade, tenant e transporte quando apropriado.

**Tech Stack:** React 19, TypeScript 5.9, Vite, Vitest, Supabase Edge Functions, Supabase Realtime, PostgreSQL/RLS, OpenRouter/Gemini via servidor.

**Spec:** `docs/superpowers/specs/2026-12-10-chat-ia-roteamento-humano-design.md`

## Global Constraints

- Nunca alterar o nome da empresa de `J&S Empregos LTDA`.
- Nunca alterar o conteúdo, layout, estrutura, cores, tipografia ou espaçamento dos footers.
- O módulo público de Vagas (`/vagas`, `/vagas/:slug` e arquivos diretamente responsáveis) permanece somente leitura.
- Supabase é a fonte de verdade; não criar tabelas, RPCs ou migrations sem reconciliar o schema e a documentação existentes.
- Nenhuma chave de LLM pode aparecer no bundle, em `VITE_*`, logs, manifests, CSVs ou documentação.
- Autenticação nunca substitui autorização: tenant, RBAC, RLS e autorização backend permanecem obrigatórios.
- Não fazer commit, push, deploy, release, merge ou alteração de produção sem autorização explícita separada.

## Review Focus

- Payload com mensagem vazia, enorme ou role inválida deve ser rejeitado sem chamada ao provedor — coberto na Task 2.
- Prompt injection tentando substituir o prompt de sistema não pode alterar regras do servidor — coberto na Task 2.
- Falha, timeout ou resposta vazia do LLM deve produzir erro recuperável sem promessa falsa de atendimento — coberto na Task 2.
- Conteúdo público não pode expor dado administrativo, candidato ou sala humana — coberto nas Tasks 3 e 5.
- Usuário autenticado não pode ler/escrever sala de outro tenant ou sem participação — coberto na Task 5.

## Mapa de arquivos

- Modificar `src/types/chat.ts`: contratos explícitos para modo, destino, ações e chat humano.
- Criar `src/lib/chat-router.ts`: decisão determinística de destino e contrato testável.
- Criar `src/lib/chat-knowledge-base.ts`: consulta somente a fontes públicas autorizadas.
- Modificar `src/lib/chat-client.ts`: enviar modo, contexto mínimo e contrato estruturado para a Edge Function.
- Modificar `src/components/ui/ChatWidget.tsx`: renderizar triagem, IA contextual e handoff sem misturar responsabilidades.
- Criar/ajustar testes em `src/lib/chat-router.test.ts`, `src/lib/chat-knowledge-base.test.ts` e `src/components/ui/ChatWidget.test.tsx`.
- Modificar `supabase/functions/chat/index.ts`: validar payload, roteamento server-side, contexto seguro, limites e resposta estruturada.
- Inspecionar antes de modificar `src/components/ui/HumanChatWidget.tsx`, `src/hooks/useRealtimeChat.ts` e `supabase/functions/create-chat-room/index.ts`.
- Criar ou modificar apenas os contratos/migrations de chat humano após a reconciliação do schema e RLS na Task 4.

### Task 1: Reconciliar contratos e schema sem escrita

**Files:**

- Read: `src/components/ui/HumanChatWidget.tsx`
- Read: `src/hooks/useRealtimeChat.ts`
- Read: `supabase/functions/create-chat-room/index.ts`
- Read: `supabase/migrations/**`
- Read: `supabase/specs/sql/41_chat_security.sql`
- Create: `docs/superpowers/evidence/2026-12-10-chat-schema-reconciliation.md`

**Interfaces:**

- Produces: inventário documentado de tabelas, colunas, RLS, funções e divergências; não altera banco.

- [ ] **Step 1: Levantar o uso atual**

  Mapear, sem editar, as chamadas de sala, mensagem, Realtime, criação de sala, participantes e permissões nos arquivos de chat.

- [ ] **Step 2: Comparar com migrations e specs**

  Registrar nomes e tipos reais de tabelas/colunas/policies e comparar com os contratos antigos documentados.

- [ ] **Step 3: Escrever a evidência de reconciliação**

  Classificar cada item como `REAL`, `PARCIAL`, `CONFLITANTE`, `NÃO IMPLEMENTADO` ou `ÓRFÃO`, incluindo decisão de reutilização e blockers.

- [ ] **Step 4: Verificar ausência de escrita**

  Confirmar que a Task alterou somente o documento de evidência e nenhum arquivo protegido ou banco.

### Task 2: Extrair roteador e contrato seguro da IA pública

**Files:**

- Create: `src/lib/chat-router.ts`
- Test: `src/lib/chat-router.test.ts`
- Modify: `src/types/chat.ts`
- Modify: `src/lib/chat-client.ts`
- Test: `src/lib/chat-response-normalizer.test.ts` quando o contrato exigir ajuste

**Interfaces:**

- Consumes: mensagem do usuário, histórico limitado e contexto público.
- Produces: `routeChatMessage(input: RouteChatInput): RouteDecision`, com destinos `deterministic`, `ai`, `human` ou `action`.

- [ ] **Step 1: Escrever testes para intents e destinos**

  Cobrir pergunta conhecida, pergunta aberta, pedido explícito de humano, ação de navegação, baixa confiança e texto vazio.

- [ ] **Step 2: Rodar os testes para confirmar falha**

  Run: `npx vitest run src/lib/chat-router.test.ts`

  Expected: FAIL porque o roteador ainda não existe.

- [ ] **Step 3: Implementar `routeChatMessage`**

  Usar regras determinísticas para intents seguras e deixar perguntas abertas para `ai`; nunca inserir dados de Vagas ou administrativos no roteador.

- [ ] **Step 4: Atualizar tipos e cliente**

  Definir `ChatMode`, `ChatRoute`, `ChatAction`, payload validado e retorno compatível com `{ ok, reply, actions?, route? }`, preservando compatibilidade do transporte atual.

- [ ] **Step 5: Rodar testes focados**

  Run: `npx vitest run src/lib/chat-router.test.ts src/lib/chat-response-normalizer.test.ts`

  Expected: PASS.

### Task 3: Conectar base pública autorizada e IA contextual

**Files:**

- Create: `src/lib/chat-knowledge-base.ts`
- Test: `src/lib/chat-knowledge-base.test.ts`
- Modify: `supabase/functions/chat/index.ts`
- Test: adicionar testes de contrato da Edge Function no mecanismo de testes existente

**Interfaces:**

- Consumes: `RouteDecision` da Task 2 e fontes públicas existentes.
- Produces: contexto público limitado e resposta estruturada para o `ChatWidget`.

- [ ] **Step 1: Escrever testes da base de conhecimento**

  Verificar que serviços/FAQ institucionais retornam entradas públicas e que campos administrativos, candidatos, secrets e salas não entram no contexto.

- [ ] **Step 2: Implementar `searchPublicKnowledge(query)`**

  Consultar somente fontes já existentes e canônicas; não criar mock que substitua dados reais.

- [ ] **Step 3: Adicionar validação server-side da função `chat`**

  Validar método, origem allowlist, payload, roles permitidas, tamanho do histórico, timeout e limite de resposta antes do provedor.

- [ ] **Step 4: Construir prompt seguro no servidor**

  Manter o prompt de sistema no servidor, anexar apenas contexto público selecionado e instruir explicitamente a não inventar informações.

- [ ] **Step 5: Normalizar resposta estruturada**

  Retornar texto e ações permitidas; links devem ser allowlisted e nunca derivados de conteúdo arbitrário.

- [ ] **Step 6: Testar falhas e prompt injection**

  Run: `npx vitest run src/lib/chat-knowledge-base.test.ts src/lib/chat-router.test.ts`

  Expected: PASS, com falhas de entrada bloqueadas e fallback recuperável.

### Task 4: Integrar o roteador na interface pública

**Files:**

- Modify: `src/components/ui/ChatWidget.tsx`
- Test: `src/components/ui/ChatWidget.test.tsx`
- Modify: `src/components/ui/FloatingHelpWidgets.tsx` somente se o wiring atual exigir

**Interfaces:**

- Consumes: `RouteDecision` e resposta estruturada das Tasks 2–3.
- Produces: UI pública com estados claros de chatbot, IA, handoff e erro.

- [ ] **Step 1: Escrever testes de interação**

  Cobrir seleção de IA, pergunta livre, resposta com ação, pedido de humano, loading, timeout e retry sem duplicar a mensagem.

- [ ] **Step 2: Rodar teste para confirmar falha**

  Run: `npx vitest run src/components/ui/ChatWidget.test.tsx`

  Expected: FAIL nos comportamentos ainda não separados.

- [ ] **Step 3: Separar estado e renderização por destino**

  Extrair o mínimo necessário para não deixar o `ChatWidget` decidir regras de roteamento, mantendo o layout e o footer intactos.

- [ ] **Step 4: Implementar estados de erro e handoff**

  Exibir confirmação somente quando o encaminhamento humano retornar sucesso real; falha mantém retry e não inventa protocolo.

- [ ] **Step 5: Rodar typecheck e testes**

  Run: `npm run typecheck` e `npx vitest run src/components/ui/ChatWidget.test.tsx src/lib/chat-router.test.ts`

  Expected: PASS.

### Task 5: Consolidar chat humano interno

**Files:**

- Modify: `src/components/ui/HumanChatWidget.tsx`
- Modify: `src/hooks/useRealtimeChat.ts`
- Modify: `src/types/chat.ts`
- Modify: `supabase/functions/create-chat-room/index.ts` somente conforme a reconciliação da Task 1
- Create/Modify: migrations e specs de RLS somente se comprovadamente ausentes
- Test: `src/components/ui/HumanChatWidget.test.tsx` e testes de autorização correspondentes

**Interfaces:**

- Consumes: identidade autenticada, tenant ativo, permissões e schema reconciliado da Task 1.
- Produces: operações autorizadas para salas, participantes, mensagens, presença, notificações e histórico.

- [ ] **Step 1: Escrever testes de autorização negativos e positivos**

  Cobrir participante autorizado, usuário sem participação, tenant diferente, sala inexistente, mensagem vazia e retry após falha.

- [ ] **Step 2: Implementar o hook Realtime com estados reais**

  Modelar `connecting`, `waiting`, `active`, `closed` e `error`; não usar `localStorage` como autorização.

- [ ] **Step 3: Consolidar criação e carregamento de sala**

  Reutilizar tabelas/colunas reais; eliminar workaround em `status` apenas se o schema reconciliado comprovar o contrato correto.

- [ ] **Step 4: Garantir isolamento no backend/RLS**

  Rejeitar leitura e escrita fora do tenant ou sem participação; registrar auditoria conforme o contrato existente.

- [ ] **Step 5: Implementar presença, notificações e histórico mínimo**

  Entregar conversas diretas e por grupo/setor apenas onde houver suporte real no schema; deixar extensões sem suporte documentadas como pendentes.

- [ ] **Step 6: Rodar testes focados**

  Run: `npx vitest run src/components/ui/HumanChatWidget.test.tsx`

  Expected: PASS, incluindo testes negativos de isolamento.

### Task 6: Validação de segurança, build e evidências

**Files:**

- Modify: somente arquivos que falharem nas validações anteriores
- Create: `docs/superpowers/evidence/2026-12-10-chat-ia-validation.md`

- [ ] **Step 1: Executar typecheck e lint**

  Run: `npm run typecheck` e `npm run lint`

- [ ] **Step 2: Executar testes focados e suíte relacionada**

  Run: `npm run test:run -- src/lib/chat-router.test.ts src/lib/chat-knowledge-base.test.ts src/components/ui/ChatWidget.test.tsx src/components/ui/HumanChatWidget.test.tsx`

- [ ] **Step 3: Verificar build**

  Run: `npm run build:app`

- [ ] **Step 4: Auditar segredos e arquivos protegidos**

  Confirmar que não há chave em bundle/source público, nem diff em Vagas, assets de Vagas, CSS diretamente responsável, footer ou identidade da empresa.

- [ ] **Step 5: Registrar evidências e resultado**

  Documentar comandos, resultados, cenários positivos/negativos, limitações e qualquer `NO-GO`/`PENDENTE`.

## Self-review do plano

- A separação Bot/IA/Humano está coberta nas Tasks 2–4.
- A base de conhecimento pública e a proteção contra alucinação estão cobertas na Task 3.
- A comunicação humana interna e o isolamento por tenant estão cobertos na Task 5.
- A divergência entre documentação histórica e schema real é tratada antes de qualquer escrita na Task 1.
- Segurança, build, testes e evidências estão cobertos na Task 6.
- Vagas, footer, identidade, produção e commits têm restrições explícitas no cabeçalho e nos critérios de aceite.
