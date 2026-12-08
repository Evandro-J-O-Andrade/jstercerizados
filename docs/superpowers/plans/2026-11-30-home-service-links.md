# Home Service Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to execute this plan.

**Goal:** Corrigir exclusivamente os destinos dos cinco cards de Serviços da Home, fazendo o card Limpeza apontar para o slug canônico publicado `faxina-diarista` e preservando os quatro destinos já válidos.

**Architecture:** A Home continuará usando sua lista estática de destaques, mas cada card receberá um slug canônico comprovado no Supabase. O `ServiceCard` continuará responsável por formar `/servicos/:slug`; não haverá consulta em runtime, alteração visual ou refatoração da página premium de Serviços.

**Tech Stack:** React 18, TypeScript, React Router, Playwright, ESLint, Vite.

**Spec:** `docs/superpowers/specs/2026-11-30-home-service-links-vagas-cta-design.md`

## Global Constraints

- Manter o nome **J&S Empregos LTDA** e não alterar o footer.
- Não modificar o módulo público de Vagas nesta tarefa.
- Não alterar imagens, textos, layout ou registros do Supabase.
- Preservar alterações concorrentes existentes em `src/pages/Home.tsx`.
- Não executar commit, push, deploy ou migration.

## Review Focus

- O diff funcional deve trocar somente o slug do card Limpeza de `facilities` para `faxina-diarista`.
- Controlador de Acesso, Portaria, Zeladoria e Jardinagem devem permanecer com os slugs atuais.
- Os testes devem provar clique e acesso direto, sem aceitar 404 ou fallback genérico.

---

### Task 1: Fixar o contrato de navegação dos cinco cards

**Files:**

- Modify: `e2e/home-service-links.spec.ts`
- Test: `e2e/home-service-links.spec.ts`

- [ ] Atualizar a expectativa de Limpeza para `/servicos/faxina-diarista` e para o título real do detalhe.
- [ ] Manter expectativas explícitas para `controle-acesso`, `portaria`, `zeladoria-manutencao` e `jardinagem`.
- [ ] Executar o teste Playwright focado e confirmar RED porque a Home ainda aponta Limpeza para `facilities`.

### Task 2: Aplicar a correção mínima na Home

**Files:**

- Modify: `src/pages/Home.tsx`
- Test: `e2e/home-service-links.spec.ts`

- [ ] Revalidar o diff concorrente antes da edição.
- [ ] Alterar somente `slug: 'facilities'` do card Limpeza para `slug: 'faxina-diarista'`.
- [ ] Executar o teste Playwright focado e confirmar GREEN para os cinco cards.
- [ ] Validar acesso direto às cinco URLs canônicas.

### Task 3: Homologar sem ampliar o escopo

**Files:**

- Verify: `src/pages/Home.tsx`
- Verify: `e2e/home-service-links.spec.ts`

- [ ] Executar ESLint somente nos arquivos afetados.
- [ ] Executar TypeScript.
- [ ] Executar o build Vite da aplicação.
- [ ] Inspecionar o diff final e confirmar ausência de alterações visuais, premium, de footer ou Vagas.
- [ ] Produzir a matriz `Card | Slug Supabase | URL anterior | URL corrigida | Resultado`.
