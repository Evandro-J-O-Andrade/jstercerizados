# Chat, Atendimento e Publicação — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fechar os comportamentos comprováveis do chat guiado e do atendimento humano sem alterar Vagas, footer, schema ou produção.

**Architecture:** Reutilizar o catálogo de intenções, as rotas públicas existentes, `useRealtimeChat` e o contrato de `handoff`. O fluxo guiado resolve intenções conhecidas localmente; o atendimento mantém o estado persistido vindo do Supabase e não normaliza texto humano como resposta de IA. A publicação continua no gerador/orquestrador existente, com evidência explícita de que a atualização depende de build/publicação autorizados.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, Supabase.

**Spec:** `jse-integracao-sitemap-chat-2026-12-09.md` e solicitação do usuário de 2026-12-09.

## Global Constraints

- Manter sempre `J&S Empregos LTDA`.
- Não alterar o footer.
- Não modificar o módulo público de Vagas nem seus arquivos, CSS ou ativos.
- Não criar migration, alterar RLS/Auth ou publicar/deployar sem contrato e autorização explícitos.
- Preservar o contrato canônico de identidade, cadastro, login e Welcome.

## Review Focus

- Opções de submenu devem exibir rótulo humano e conduzir a CTAs reais; teste de fluxo guiado.
- IA indisponível não pode bloquear cadastro; teste sem chamada de rede.
- Resposta atrasada não pode substituir uma conversa mais nova; teste de token/estado.
- Falha de envio deve preservar retry sem duplicar mensagem; teste de erro Supabase.
- Mensagem humana deve preservar conteúdo literal e erro de consulta; teste de normalização e estado.

### Task 1: Fluxo guiado do ChatWidget

**Files:**

- Modify: `src/components/ui/ChatWidget.tsx`
- Test: `src/components/ui/ChatWidget.test.tsx`
- Modify: `src/lib/chat-response-normalizer.ts` only if a missing approved reply is proven

- [ ] Write failing tests for candidate → cadastro, labels, real links, menu, human handoff, and IA unavailable.
- [ ] Run the focused tests and confirm failure.
- [ ] Implement a typed option catalog with local approved replies and route CTAs; call IA only for free text.
- [ ] Run focused tests and typecheck.

### Task 2: Estado e mensagens do atendimento humano

**Files:**

- Modify: `src/components/ui/HumanChatWidget.tsx`
- Modify: `src/hooks/useRealtimeChat.ts`
- Test: `src/hooks/useRealtimeChat.test.ts`

- [ ] Write failing tests for query errors, duplicate realtime inserts, sending lock, retry preservation, and truthful waiting/active labels.
- [ ] Run the focused tests and confirm failure.
- [ ] Implement minimal state/error/deduplication changes without changing database schema.
- [ ] Run focused tests and typecheck.

### Task 3: Validation and publication evidence

**Files:**

- Test/inspect: `src/lib/chat-schema.test.ts`, `src/lib/chat-response-normalizer.test.ts`, `scripts/seo-orchestrator.mjs`, `scripts/generate-seo-files.mjs`
- Document: `docs/superpowers/evidence/2026-12-09-chat-cms-validation.md`

- [ ] Run the focused Vitest command with supported options and capture exit code/counts.
- [ ] Run build/typecheck with a bounded command and capture the final revision tested.
- [ ] Run SEO artifact validation and record whether CMS publish is build-time only.
- [ ] Classify ticket↔conversation and CMS propagation as REAL, PARTIAL, or NÃO COMPROVADO based on source and test evidence.
