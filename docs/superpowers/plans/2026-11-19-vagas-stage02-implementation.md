# Portal de Vagas Stage 02 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Concluir a composição editorial aprovada de `/vagas`, `/vagas/:slug` e Vagas em Destaque da Home, usando somente dados e mídias publicáveis.

**Architecture:** Evolução incremental das superfícies canônicas existentes. Um manifesto local validado descreve finalidades e aprovação editorial; `vacancyVisual` resolve card/hero/Insider sem substituir repositories ou criar um CMS paralelo.

**Tech Stack:** React 19, TypeScript, CSS/Tailwind existente, Vitest, Playwright, Supabase read-only para validação.

**Spec:** `docs/superpowers/specs/2026-11-19-vagas-stage02-design.md`

## Global Constraints

- Preservar o nome J&S Empregos LTDA e não modificar o footer.
- Sem escrita no Supabase, migrations, RLS, push ou deploy.
- Não editar Auth, DispatcherMaster, P0.1, P0.2, OBS-01 ou outras células.
- Não publicar assets com `approved_for_publication=false`.
- Preservar alterações concorrentes; nenhuma restauração ou limpeza em massa.
- Todos os textos e métricas vêm do domínio real de vagas.

## Review Focus

- Vaga confidencial nunca revela empresa, logo ou fotografia empresarial.
- Falta de mídia aprovada produz fallback honesto, não preview ampliado.
- Card, hero e Insider não reutilizam automaticamente a mesma imagem.
- Filtros/página permanecem coerentes após busca, alteração e link compartilhado.
- Candidatura autenticada e WhatsApp visitante continuam funcionando.

---

### Task 1: Contrato editorial de mídia por finalidade

**Files:**
- Create: `src/components/vagas/vacancyMediaManifest.ts`
- Modify: `src/components/vagas/vacancyVisual.ts`
- Modify: `src/components/vagas/vacancyPhotos.ts`
- Test: `src/components/vagas/vacancyMediaManifest.test.ts`
- Test: `src/components/vagas/vacancyVisual.test.ts`

**Interfaces:**
- Produces: `resolveVacancyMedia(input, purpose): VacancyMedia | null`, com `purpose: 'card' | 'hero' | 'sidebar' | 'insider'`, aprovação, alt, dimensões, foco e indicação ilustrativa.

- [ ] Escrever testes falhando para aprovação editorial, confidencialidade, card diferente de hero e Insider ausente sem mídia distinta.
- [ ] Executar Vitest direcionado e confirmar falha.
- [ ] Implementar manifesto usando apenas assets físicos aprovados do Stage 01 e os cinco derivados administrativos publicáveis do Stage 02.
- [ ] Adaptar `vacancyVisual` sem mudar sua precedência de dados reais.
- [ ] Executar Vitest, ESLint e TypeScript direcionados.

### Task 2: Listagem `/vagas` completa e navegável

**Files:**
- Modify: `src/pages/Vagas.tsx`
- Modify: `src/components/vagas/VacancyCard.tsx`
- Modify: `src/components/vagas/vacancy-portal.css`
- Test: `src/__tests__/public/vagas-portal.test.tsx`

**Interfaces:**
- Consumes: `resolveVacancyMedia(..., 'card')`.
- Produces: filtros persistidos na URL e paginação explícita sobre a lista real já carregada.

- [ ] Escrever testes de URL, paginação, reset de página, clear de busca, sidebar e atributos responsivos de imagem.
- [ ] Confirmar falha dos novos testes.
- [ ] Implementar filtros sincronizados com `URLSearchParams`, paginação e controles sem inventar destaque.
- [ ] Reservar dimensões de imagens e aplicar `sizes`/loading adequado nos cards.
- [ ] Validar loading, erro, vazio, sem resultados e mobile.

### Task 3: Mini landing dinâmica `/vagas/:slug`

**Files:**
- Modify: `src/pages/VagaDetalhe.tsx`
- Modify: `src/components/vagas/vacancy-portal.css`
- Test: `src/__tests__/public/vaga-detalhe-stage02.test.tsx`

**Interfaces:**
- Consumes: hero/sidebar/Insider do contrato da Task 1 e candidatura existente.
- Produces: um template para todos os slugs com hero horizontal, corpo + sidebar e galeria condicional.

- [ ] Escrever testes para laminação, administrativo e confidencial.
- [ ] Confirmar falha sem hero horizontal/Insider.
- [ ] Substituir a composição de imagem ampliada por hero horizontal com dimensões e prioridade LCP.
- [ ] Reorganizar empresa autorizada, informações, compartilhamento e candidatura na sidebar sem duplicar ações.
- [ ] Renderizar Insider somente com duas ou mais mídias distintas e aprovadas; rotular acervo ilustrativo.
- [ ] Validar canonical/WhatsApp e estados de erro/not-found.

### Task 4: Vagas em Destaque da Home

**Files:**
- Modify: `src/pages/Home.tsx`
- Test: `src/__tests__/public/home-featured-jobs.test.tsx`

**Interfaces:**
- Consumes: dados, resolver e apresentação canônica de vagas.
- Produces: seção profession-first sem alterar o restante da Home.

- [ ] Escrever teste que congela seções cinematográficas e exige cargo como protagonista.
- [ ] Confirmar falha da apresentação bespoke atual.
- [ ] Reutilizar `VacancyCard` ou variante explícita baseada no mesmo contrato.
- [ ] Validar empresa pública secundária e confidencialidade.

### Task 5: SEO, navegador e gate final

**Files:**
- Create: `e2e/vagas-portal-stage02.spec.ts`
- Modify only if required by proven failure: SEO tests/scripts already owned by the portal.

**Interfaces:**
- Consumes: páginas das Tasks 2–4.
- Produces: evidências separadas de código, mídia, render e SEO.

- [ ] Criar E2E para `/vagas`, laminação, administrativo e confidencial em 390/768/1366/1920, light/dark.
- [ ] Verificar foco, teclado, overflow, `currentSrc`, `naturalWidth`, HTTP e CTAs.
- [ ] Executar Vitest direcionado, ESLint, `tsc --noEmit`, build, `seo:validate` e `seo:audit`.
- [ ] Executar o auditor premium em modo strict e classificar somente achados relativos aos arquivos alterados.
- [ ] Registrar screenshots e matriz das 20 vagas × finalidade, incluindo as 15 prévias bloqueadas.
- [ ] Não declarar Stage 02 homologado se qualquer evidência visual/HTTP permanecer pendente.
