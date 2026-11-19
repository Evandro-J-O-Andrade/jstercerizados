# Job WhatsApp Share Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enviar uma vaga pública ao WhatsApp validado da empresa contratante.

**Architecture:** O mapper público transporta o contato validado do metadata para `Vaga`. Um utilitário puro normaliza o número e monta a URL do WhatsApp com mensagem canônica. `VagaDetalhe` renderiza o CTA somente quando o destino é válido.

**Tech Stack:** React, TypeScript, Vitest, Supabase.

**Spec:** `docs/superpowers/specs/2026-11-19-job-whatsapp-share-design.md`

## Global Constraints

- Manter “J&S Empregos LTDA”.
- Não alterar footer, Auth, RBAC/RLS, migrations, commit, push ou deploy.
- Não inventar contatos nem usar fallback silencioso.

## Review Focus

- Número brasileiro com e sem DDI.
- Número ausente ou inválido.
- URL canônica com slug real.
- Mensagem sem identificadores internos.
- CTA não abre WhatsApp quando o banco não fornece destino válido.

---

### Task 1: Contrato e utilitário puro

**Files:**

- Modify: `src/types/common.ts`
- Modify: `src/hooks/useJobs.ts`
- Modify: `src/utils/message-builder.ts`
- Create: `src/utils/job-whatsapp.ts`
- Test: `src/utils/job-whatsapp.test.ts`

- [ ] Escrever testes falhando para normalização, mensagem e ausência de contato.
- [ ] Implementar o menor contrato/utilitário capaz de passar os testes.
- [ ] Executar os testes direcionados.

### Task 2: CTA na página pública

**Files:**

- Modify: `src/pages/VagaDetalhe.tsx`
- Test: `src/pages/VagaDetalhe.whatsapp.test.tsx`

- [ ] Escrever teste falhando para CTA com contato válido e indisponível sem contato.
- [ ] Integrar o CTA sem alterar o formulário de candidatura.
- [ ] Executar testes, ESLint, TypeScript e build.

### Task 3: Dados reais

**Files:** Supabase remoto, somente registros existentes.

- [ ] Registrar o WhatsApp oficial da Abarca em `companies.metadata` e na vaga.
- [ ] Verificar o registro público e a URL `wa.me` resultante.
