# Central de Ajuda Contextual — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **User's explicit governance overrides the skill's default commit steps: NO commit, push, deploy, remote DB access or migrations without separate authorization.**

**Goal:** Implantar ajuda contextual híbrida no CHECK BOULER 24H: painel interno sem perda de formulário, tutorial longo com retorno seguro e conteúdo por célula/rota/formulário/campo/ação.

**Architecture:** `src/platform/help` resolve contexto estável a partir da navegação canônica; `src/components/help` mostra trigger/drawer independente dos formulários; `src/shell/AdminShell` disponibiliza o provedor e `AdminHeader` mostra `CircleHelp`. Tutoriais longos continuam na célula AVA. Persistência editorial multi-tenant fica em fase separada condicionada à reconciliação de banco e aprovação.

**Tech Stack:** React 19, TypeScript, React Router, Tailwind v4/tokens existentes, Lucide, React Hook Form/Zod quando já usados, Vitest/Testing Library, Supabase (somente após gate de banco).

**Spec:** `docs/superpowers/specs/2026-11-11-ajuda-contextual-design.md`

## Global Constraints

- `CellRegistry`/`DispatcherMaster`/`useCellNavigation`, 26 células, RBAC/RLS/Auth, rotas autorizadas e single sidebar preservados.
- Não tocar no site público e em `FloatingHelpWidgets`/`ChatWidget` existentes; não hijack do sino `Bell`.
- Preservar mudanças concorrentes, inclusive worktree de Operações, Empresas, sidebar e UTF-8. **Não fazer commit, push ou deploy nesta execução.**
- Nunca inventar tabela, policy, permissão, conteúdo publicado, tutorial, rota, schema/enum ou runtime de Supabase.
- Não instalar novas dependências sem justificativa; usar componentes/tokens e Zod/ARIA existentes.
- Ajuda não pode salvar/submeter formulário; valores sensíveis não podem vazar para URLs/logs/localStorage.
- Plano baseado no `main` publicado `bc505959`; **confirmar caminhos e interfaces no worktree efetivo antes da primeira edição**.

## Review Focus

1. **Formulário não salvo:** abrir/fechar ajuda não desmonta RHF nem perde campos. Teste na Task 3 e Task 4.
2. **Troca de tenant/role com painel aberto:** ajuda antiga é invalidada imediatamente, sem dados cross-tenant. Teste na Task 2 e Task 4.
3. **Permissão negada/sem conteúdo:** painel não vaza metadados restritos e apresenta erro/empty honesto. Teste na Task 2 e Task 3.
4. **Mobile/a11y:** foco, Escape, teclado, scroll e rótulos acessíveis permanecem corretos. Teste na Task 3.
5. **Tutorial em outra aba/retorno:** origem mantém formulário, link não permite redirect externo nem passa PII. Teste na Task 6.

---

## FASE A — Interface local, sem migrations

### Task 0: Baseline do worktree e descoberta das interfaces

**Files:** sem edição nesta tarefa. Inspecionar `src/shell/AdminShell.tsx`, `AdminHeader.tsx`, `src/components/ui/FormField.tsx`, as duas versões `ModulePage`, `src/modules/ava/routes/AvaRoutes.tsx`, `AvaTutorialPage.tsx`, `src/contexts/AuthContext.tsx` e navegação canônica.

**Interfaces:** registrar, no relatório, onde `AdminShell` monta `AdminHeader`/`Outlet`, qual hook entrega tenant/papel, como a rota canônica é exposta e como os formulários se mantêm montados.

- [ ] **Step 1:** rodar `git status --short`, `git log -1 --oneline`, `rg --files src/shell src/platform src/modules/ava` e comparar arquivos alterados vs HEAD. Guardar saída.
- [ ] **Step 2:** ler AGENTS.md e regras de autorização específicas do site público e migrações.
- [ ] **Step 3:** rodar `npm run typecheck` e testes pertinentes existentes, registrando baseline real sem mascarar falhas.
- [ ] **Step 4:** escrever a lista de arquivos a tocar; se um deles estiver em alteração concorrente, revisar diff e preservar contribuições.
- [ ] **Step 5:** checkpoint do relatório, sem commit.

### Task 1: Contratos e resolução de ajuda determinística

**Files:**
- Create: `src/platform/help/contracts.ts`
- Create: `src/platform/help/resolveHelp.ts`
- Create: `src/platform/help/resolveHelp.test.ts`
- Create: `src/platform/help/index.ts`

**Interfaces:**
- `HelpTarget` e `HelpSessionContext`: contratos do design (cellId/routePattern/viewKey/formKey/fieldKey/actionKey, tenant/locale/roles/permissions).
- `HelpEntry` e `HelpBlock`: título, summary, blocks tipados, versão, ID e slug de tutorial opcional.
- `resolveHelpEntry(entries: readonly HelpEntryBinding[], context: HelpSessionContext): HelpEntry | null` — função pura; chaves estáveis, precisão e permissão.
- `HelpEntryBinding` associa entrada, target, tenant/scope, requiredPermissionKeys, published e locale. Se não houver autorização, retornar `null` sem metadados.

- [ ] **Step 1:** escrever testes: field > action > form > page > cell; global fallback; tenant override; role/permission fail-closed; ausência de entrada publicada = null; mudança de contexto não mistura resultado.
- [ ] **Step 2:** rodar `npx vitest run src/platform/help/resolveHelp.test.ts` e confirmar falha pelos módulos ausentes.
- [ ] **Step 3:** implementar apenas os tipos e a função pura; não consultar Supabase nem criar mocks em runtime.
- [ ] **Step 4:** executar testes e `npm run typecheck`; expectativa: novos testes passam sem alterar autorização existente.
- [ ] **Step 5:** checkpoint, sem commit.

### Task 2: Provider de sessão de ajuda e origem do conteúdo

**Files:**
- Create: `src/platform/help/ContextualHelpProvider.tsx`
- Create: `src/platform/help/ContextualHelpProvider.test.tsx`
- Modify: `src/platform/help/index.ts`

**Interfaces:**
- `useContextualHelp(): { currentTarget: HelpTarget | null; isOpen: boolean; openHelp(target?: Partial<HelpTarget>): void; closeHelp(): void; activeEntry: HelpEntry | null; status: 'ready'|'empty'|'error'|'loading' }`.
- O provider deriva `cellId`/rota canônica da navegação/rotas existentes; campos/ações sobrescrevem somente o target opcional. O mapa de conteúdos locais é fonte **editorial documentada** e não backend simulado.
- Um adapter `HelpContentSource` poderá virar repository mais tarde, mas não deve retornar respostas falsamente publicadas.

- [ ] **Step 1:** testes de abertura/fechamento, contexto por rota, troca de tenant/role invalidando `activeEntry`, ausência de instrução e falha de fonte sem afetar UI operacional.
- [ ] **Step 2:** confirmar falha dos testes novos.
- [ ] **Step 3:** implementar provider e hook usando autenticação/navegação canônicas verificadas na Task 0; não adicionar segunda sidebar.
- [ ] **Step 4:** testes direcionados e typecheck.
- [ ] **Step 5:** checkpoint, sem commit.

### Task 3: Drawer responsivo e componentes de ajuda

**Files:**
- Create: `src/components/help/ContextualHelpDrawer.tsx`
- Create: `src/components/help/HelpTrigger.tsx`
- Create: `src/components/help/ContextualHelpDrawer.test.tsx`

**Interfaces:**
- `<ContextualHelpDrawer />` consome o provider; mostra `HelpEntry` ou loading/empty/error; não navega nem remonta o formulário.
- `<HelpTrigger target?: Partial<HelpTarget> label?: string />` abre ajuda da página ou campo, `type="button"`, nunca `submit`.
- Links de tutorial usam rota canônica AVA com permissão confirmada e `target="_blank" rel="noopener noreferrer"` até existir autosave verificado.

- [ ] **Step 1:** escrever testes de foco restaurado, Escape, teclado, texto acessível, loading/empty/error, links seguros e clique que não submete formulário.
- [ ] **Step 2:** adicionar teste de RHF controlado com valor digitado; abrir/fechar ajuda; verificar valor intacto e `onSubmit` não chamado.
- [ ] **Step 3:** rodar os testes e confirmar falha.
- [ ] **Step 4:** implementar drawer com tokens `bg-background`, `bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`, `primary`, `ring-primary`; mobile full overlay; sem hardcoded blue/slate.
- [ ] **Step 5:** executar teste, typecheck e validação a11y manual; checkpoint sem commit.

### Task 4: Integração no shell e header (sem afetar sino)

**Files:**
- Modify: `src/shell/AdminShell.tsx`
- Modify: `src/shell/AdminHeader.tsx`
- Test: `src/shell/AdminShell.contextual-help.test.tsx`

**Interfaces:** `AdminShell` monta o provider e drawer uma vez por sessão/layout, cobrindo rotas de dashboard; `AdminHeader` mostra `HelpTrigger` com ícone `CircleHelp`, label `Ajuda desta página` e botão acessível. `Bell` permanece presente e semanticamente destinado a notificações.

- [ ] **Step 1:** testes que confirmam `CircleHelp` e `Bell` distintos, conteúdo do drawer por rota e ausência de widgets públicos no dashboard.
- [ ] **Step 2:** confirmar falha dos testes.
- [ ] **Step 3:** integrar os componentes sem mudar `DispatcherMaster`, navbar pública, `ContextualCellSidebar` ou links do catálogo.
- [ ] **Step 4:** rodar testes antigos de shell/mobile, `FloatingHelpWidgets.test.tsx` e novos testes.
- [ ] **Step 5:** registrar screenshots desktop/mobile dark/light em revisão local, sem commit.

### Task 5: Ajuda em formulários/CRUDs de alto atrito

**Files:**
- Modify (se compatível com props existentes): `src/components/ui/FormField.tsx`
- Modify (apenas após revisar composição efetiva): `src/shared/crud/ModulePage.tsx` OU `src/components/modules/ModulePage.tsx`, evitando edição duplicada.
- Test: `src/components/help/HelpTrigger.form.test.tsx`
- Seed local tipado e verificável: `src/platform/help/defaultHelpEntries.ts`

**Interfaces:** prop opcional `helpTarget?: Partial<HelpTarget>` em campo/CRUD; compatível com consumidores existentes. A versão sem ajuda não modifica renderização anterior. Conteúdo inicial restrito a passos comprovados no código e base institucional; sem textos "botão salva" quando a operação não estiver implementada.

- [ ] **Step 1:** testes de fieldKey/formKey, botão `type=button`, permissão, estado do formulário e fallback no contexto da célula.
- [ ] **Step 2:** confirmar falha; escolher apenas o wrapper CRUD que realmente é consumido.
- [ ] **Step 3:** implementar prop opcional + triggers específicos (match candidato, upload documento, cadastro empresa, OS/orçamento), após verificar campos/rotas efetivos.
- [ ] **Step 4:** rodar testes da página e wrapper afetados, typecheck, ESLint de escopo e busca por rotas/links quebrados.
- [ ] **Step 5:** checkpoint, sem commit.

### Task 6: Tutorial longo com AVA e retorno sem perda de rascunho

**Files:**
- Review/Modify only if necessary: `src/modules/ava/pages/AvaTutorialPage.tsx`
- Review: `src/modules/ava/routes/AvaRoutes.tsx`, `src/modules/ava/repositories/tutorials.repository.ts`
- Test: `src/components/help/ContextualHelpDrawer.ava-navigation.test.tsx`

**Interfaces:** botão `Ver tutorial completo` abre tutorial existente e permitido em outra aba; não navega fora do formulário original. O tutorial tem `Voltar`, mas não usa retorno externo arbitrário. Se se desejar uma mini-landing própria, criar rota filha protegida **somente quando o contrato de conteúdo e permissão estiver confirmado**.

- [ ] **Step 1:** escrever testes: link com slug canônico, `noopener noreferrer`, sem PII na URL, ausência de `ava.read` oculta CTA e nenhum reset de form.
- [ ] **Step 2:** confirmar falha e implementar integração mínima sem duplicar player/FAQ do AVA.
- [ ] **Step 3:** conferir estado de rascunho ao abrir em nova aba e fechar ajuda.
- [ ] **Step 4:** testes direcionados, rota protegida e typecheck.
- [ ] **Step 5:** checkpoint, sem commit.

### Task 7: QA integrado da fase A

**Files:** não criar feature nova; eventualmente atualizar testes ou documentação de regressão.

- [ ] **Step 1:** `npm run lint` (inteiro) — registrar warnings e erros novos/preexistentes sem silenciar.
- [ ] **Step 2:** `npm run typecheck` e `npm run build` — registrar saída efetiva.
- [ ] **Step 3:** `npx vitest run src/platform/help src/components/help src/shell/AdminShell.contextual-help.test.tsx src/__tests__/layout/FloatingHelpWidgets.test.tsx` — todos novos testes e regressões direcionadas passando.
- [ ] **Step 4:** verificar desktop/mobile, light/dark, foco, Escape, Drawer não desmonta RHF, abrir AVA em outra aba, candidato não obtém ajuda admin.
- [ ] **Step 5:** registrar arquivos alterados, gaps, limitações e screenshots/evidências. **Não commitar nem publicar.**

---

## FASE B — Database-Driven e publicação (GATE SEPARADO)

### Task 8: Reconciliação somente leitura de modelos e permissões

**Files:**
- Review: `supabase/migrations/*`, `supabase/specs/sql/*`, `src/repositories/page-template.repository.ts`, `src/modules/ava/**`, `src/modules/media/**`
- Create: `docs/ajuda-contextual/CONTRATO_BANCO_RECONCILIACAO.md`

- [ ] **Step 1:** confirmar se existe tabela ou contrato semelhante para conteúdos, vínculos, versões e publicação; produzir matriz schema local × schema remoto **apenas com autorização expressa de leitura remota**.
- [ ] **Step 2:** propor tipos, FK, unique, política por tenant/role, grants, índices, auditoria e rollback em documento; evitar `page_templates` global como storage multi-tenant sem revisão.
- [ ] **Step 3:** revisão humana da especificação; **não criar migration ainda**.

### Task 9: Persistência editorial e editor, após aprovação adicional

**Files (candidatos, dependem da Task 8):**
- New versioned migration via `supabase migration new <name>` (CLI verificado por `--help`); não inventar nome antecipadamente.
- Create: `src/modules/configuracoes-saas/repositories/help.repository.ts` (ou ownership validado)
- Create: `src/modules/configuracoes-saas/pages/HelpContentManagementPage.tsx`
- Modify: `src/modules/configuracoes-saas/routes/ConfiguracoesSaasRoutes.tsx`
- Test: `src/modules/configuracoes-saas/repositories/help.repository.test.ts` e `HelpContentManagementPage.test.tsx`

- [ ] **Step 1:** pactuar ownership da gestão de ajuda entre Configurações SaaS e AVA, sem criar 27ª célula.
- [ ] **Step 2:** testes de repos com contratos reais: tenant override, publish/version, RLS negativo, read vs write, FK de AVA/mídia, rollback e sem vazamento cross-tenant.
- [ ] **Step 3:** criar migration apenas local após autorização específica e revisão de schema/policies/grants; executar em staging autorizado, verificar Data API, RLS, auditoria e segurança.
- [ ] **Step 4:** implementar editor de título, resumo, blocos, vínculos, mídia, AVA, preview, status e publicação real, sem CTA fictício.
- [ ] **Step 5:** testes CRUD/RLS/permission e build, aprovação para rollout remoto separada; sem commit/push/deploy nesta execução.

## Handoff

O checkout `jstercerizados` **não está montado** nesta sessão; a árvore publicada foi inspecionada em leitura. Este documento é um **plano de implementação**, não um relatório de código alterado/testado. Aplicar no worktree Windows/Kilo verdadeiro, onde residem edições concorrentes. Entregar evidências por task, sem rotular a Fase B como funcional antes de schema e testes de banco.
