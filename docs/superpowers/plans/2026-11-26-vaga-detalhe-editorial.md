# Stage 1 — Vaga Detail Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild the visual presentation of `/vagas/:slug` with an isolated editorial component and CSS while preserving the existing real-data, media, SEO, application, and slug-resolution contracts.

**Architecture:** Keep `VagaDetalhe.tsx` as the route/controller for loading, redirects, derived vacancy data, SEO, auth, and actions. Extract only the successful-detail rendering into `VagaDetalheEditorial.tsx`, fed by an explicit view model, and scope all new styles to `.jse-vd` in `vaga-detalhe-editorial.css`. Do not touch the shared portal stylesheet or list page.

**Tech Stack:** React, TypeScript, React Router, lucide-react, existing Tailwind utility classes, Vitest/Testing Library, Vite.

**Spec:** `docs/superpowers/specs/2026-11-26-vaga-detalhe-editorial-design.md`

## Global Constraints

- Keep the work on local `main` at baseline `40b2ec93a053d7ca37b722a1e0bcddc90b1079cf`.
- Do not modify `src/components/vagas/vacancy-portal.css`, `src/components/vagas/VacancyCard.tsx`, `src/pages/Vagas.tsx`, or `src/index.css`.
- Preserve existing hooks, resolvers, manifests, slugs, real vacancy fields, SEO, application flow, Navbar, Footer, Home, Serviços, and approved media.
- Scope every new style under `.jse-vd`.
- Do not create branches, commits, push, deploy, database changes, or new media.

## Review Focus

- Missing banner media: render the approved fallback without a broken image or empty hero.
- Slug-specific media: `pintor-i` and `auxiliar-de-laminacao-poa` must resolve their own banner and gallery, never another profession's assets.
- Sparse real data: omit absent salary, benefits, company, expiry, and optional sections without placeholder facts.
- Long descriptions and narrow viewports: preserve readable flow, stable CTA geometry, and no horizontal overflow.
- Candidate action states: keep the existing authenticated form and unauthenticated WhatsApp fallback reachable and unchanged in behavior.

### Task 1: Freeze the detail-page view contract

**Files:**

- Create: `src/components/vagas/VagaDetalheEditorial.tsx`
- Test: `src/components/vagas/VagaDetalheEditorial.test.tsx`
- Modify: `src/pages/VagaDetalhe.tsx`

**Interfaces:**

- Consumes: the existing `vaga`, resolved `visual`, resolved `gallery`, labels, sharing links, authentication state, related jobs, and existing action callbacks from `VagaDetalhe.tsx`.
- Produces: a detail-only render component whose root element is `.jse-vd` and whose props contain no new data source or media lookup.

- [ ] **Step 1: Write the failing component contract tests**
  - Assert that the editorial view renders the supplied title, location, contract, CTA, description, and gallery image sources.
  - Assert that absent optional fields do not produce invented salary/company/benefit content.
  - Assert that the component uses the supplied gallery sources rather than deriving media itself.
- [ ] **Step 2: Run the focused test and verify the expected failure**
  - Run `npm.cmd test -- src/components/vagas/VagaDetalheEditorial.test.tsx` using the repository's configured test runner.
  - Expected: failure because the component and contract do not exist yet.
- [ ] **Step 3: Implement the minimal typed view model and rendering component**
  - Define props for the already-resolved values and callback/slot props needed for application, sharing, related jobs, and recent articles.
  - Move the successful-detail JSX from `VagaDetalhe.tsx` into the component without changing data names, resolver calls, or form props.
  - Replace detail-specific `jse-vp__detail-*` layout hooks with `.jse-vd` structure while leaving list-specific classes and shared CSS untouched.
- [ ] **Step 4: Run the focused tests and verify they pass**
  - Run the same focused command and expect all new contract assertions to pass.

### Task 2: Implement the isolated editorial visual system

**Files:**

- Create: `src/components/vagas/vaga-detalhe-editorial.css`
- Modify: `src/components/vagas/VagaDetalheEditorial.tsx`
- Test: `src/components/vagas/VagaDetalheEditorial.test.tsx`

**Interfaces:**

- Consumes: the Task 1 view model and the existing design tokens/utilities already present in the application.
- Produces: responsive `.jse-vd` layout with a 21:9 hero, editorial content/sidebar, Insider gallery, application section, and related-content sections.

- [ ] **Step 1: Add assertions for structural and accessibility invariants**
  - Assert the hero image has the supplied `src`, meaningful `alt`, and stable dimensions.
  - Assert the primary candidate action has an accessible name and points to the existing candidature anchor.
  - Assert gallery images expose supplied alt text and dimensions.
- [ ] **Step 2: Run the test to verify the new assertions fail or remain incomplete**
  - Run the focused test command and record the missing structure before styling.
- [ ] **Step 3: Add the scoped stylesheet and visual structure**
  - Use only `.jse-vd` descendants and state modifiers in the new CSS.
  - Build the hero with a reserved 21:9 frame, left-side contrast panel, right-side approved image presentation, metadata chips, and CTA.
  - Build the content/sidebar grid, real-data sections, Insider gallery, candidature block, and responsive mobile layout.
  - Add visible focus states, reduced-motion behavior, stable image geometry, and no global element selectors that could affect other pages.
- [ ] **Step 4: Run focused tests and static selector checks**
  - Run the focused test command.
  - Run `rg -n "jse-vp|:root|body|nav|footer" src/components/vagas/vaga-detalhe-editorial.css` and confirm no shared portal/global selectors were introduced.

### Task 3: Wire the page controller without changing its data contracts

**Files:**

- Modify: `src/pages/VagaDetalhe.tsx`
- Test: `src/pages/VagaDetalhe.test.tsx` if an existing route test harness is available; otherwise preserve and extend the component contract test.

**Interfaces:**

- Consumes: the existing loading, error, not-found, redirect, resolver, SEO, auth, share, and application logic.
- Produces: the same route behavior with the new editorial view rendered only after a real vacancy has loaded.

- [ ] **Step 1: Add a regression assertion for resolver-to-view wiring**
  - Verify the page passes the resolved hero URL and gallery URLs to the editorial component for a Pintor fixture.
- [ ] **Step 2: Run the regression test and verify the pre-wire failure**
  - Run the focused route/component test.
- [ ] **Step 3: Import the new component and replace only the successful-detail markup**
  - Keep loading, error, not-found, canonical slug redirect, SEO, and data derivation in `VagaDetalhe.tsx`.
  - Preserve `JobApplicationForm`, `JobApplicationWhatsAppFallback`, `JobCompanyReference`, and existing callback behavior.
  - Do not modify imports or markup in `Vagas.tsx`, `VacancyCard.tsx`, or the frozen CSS files.
- [ ] **Step 4: Run typecheck and focused tests**
  - Run `npm.cmd run typecheck`.
  - Run the focused Vaga detail tests and expect them to pass.

### Task 4: Validate the Stage 1 routes visually and technically

**Files:**

- Verify only: `src/components/vagas/VagaDetalheEditorial.tsx`, `src/components/vagas/vaga-detalhe-editorial.css`, `src/pages/VagaDetalhe.tsx`
- Preserve: `src/components/vagas/vacancy-portal.css`, `src/components/vagas/VacancyCard.tsx`, `src/pages/Vagas.tsx`, `src/index.css`

- [ ] **Step 1: Confirm frozen-file integrity**
  - Compare the four protected files against `HEAD` and confirm no bytes changed.
- [ ] **Step 2: Run repository checks**
  - Run `npm.cmd run typecheck`, the focused tests, `npm.cmd run verify:media-lock`, and `npm.cmd run build`.
  - Report external tenant/network failures separately from code failures.
- [ ] **Step 3: Start the local Vite app and exercise routes in a real browser**
  - Validate `/vagas/auxiliar-de-laminacao-poa`, `/vagas/pintor-i`, and one additional published slug on desktop and a narrow mobile viewport.
  - Record hero `currentSrc`, gallery image `currentSrc` values, loaded stylesheet, CTA presence, and absence of horizontal overflow.
- [ ] **Step 4: Capture screenshots for homologation**
  - Capture the list of validated route URLs and screenshots for the two required slugs.
  - Do not proceed to Stage 2 until the user reviews these results.
