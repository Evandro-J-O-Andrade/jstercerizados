# Navbar P0 Hotfix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Restaurar a navbar publica para somente dois modos: desktop com icones e textos, ou hamburger com drawer completo.

**Architecture:** Manter `Navbar.tsx` como componente canonico. Remover do CSS o modo intermediario somente com icones e alinhar o fechamento do drawer ao mesmo breakpoint medido do modo desktop completo.

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, CSS container queries, Playwright.

**Spec:** Solicitacao P0 do proprietario em 2026-11-22.

## Global Constraints

- Preservar J&S Empregos LTDA e o footer.
- Nao alterar Home ou outras paginas para compensar a navbar.
- Nao fazer commit, push, deploy ou alteracoes no Supabase.

## Review Focus

- 1024 px deve usar hamburger, sem modo icon-only.
- 1280 px deve mostrar os sete rotulos e ambas as acoes sem colisao.
- Drawer deve conter todos os itens e restaurar foco ao fechar.
- Dropdowns, tema e navegacao por teclado devem continuar funcionais.
- Nenhuma largura exigida pode criar overflow horizontal.

### Task 1: Contrato responsivo e regressao

**Files:**

- Modify: `e2e/navbar.spec.ts`
- Modify: `src/styles/navbar-modes.css`
- Modify: `src/components/layout/Navbar.tsx`

- [x] Atualizar o E2E para exigir hamburger em 390, 768 e 1024 px.
- [x] Executar o teste e observar falha no modo icon-only atual.
- [x] Remover o modo compacto e ativar menu completo somente com largura util suficiente.
- [x] Alinhar o `matchMedia` e a guarda visual do drawer ao novo breakpoint.
- [x] Executar Playwright nas sete larguras, dropdown, drawer, tema e overflow.
- [x] Gerar screenshots e medicoes do DOM.
- [x] Rodar typecheck, lint direcionado e build/testes proporcionais ao hotfix.
- [x] Validar header, dropdown e drawer com fundo computado totalmente opaco.
- [x] Validar fechamento por rota, Escape, botao Fechar e ampliacao para desktop.

## Update — 2026-12-19

DOCUMENTO
docs/superpowers/plans/2026-11-22-navbar-p0-hotfix.md

VERSÃO/CONTEXTO
O plano de 2026-11-22 descreve 1280 px como limiar desktop. O commit mais recente que alterou o contrato da navbar, 6e473d45 (2026-12-08), documenta e testa hamburger até 1366 px e desktop completo em 1440/1920 px; e2e/navbar.spec.ts contém essa matriz.

DECISÃO
Manter 1440 px como baseline atual por ser a implementação e evidência E2E mais recente; rebaselinar testes de fonte antigos para esse contrato. Não alterar o breakpoint de produção neste ajuste.

CONFLITO
O plano de 2026-11-22 ainda afirma 1280 px; testes de fonte de 2026-11-20 esperavam container queries de 772/950 px. Ambos não correspondem ao contrato E2E mais novo.

ESTADO ATUAL DO CÓDIGO
src/styles/navbar-modes.css e src/components/layout/Navbar.tsx usam viewport min-width: 1440px; a suíte focada rebaselinada passou 27/27 incluindo renderização do menu inferior compartilhado.
