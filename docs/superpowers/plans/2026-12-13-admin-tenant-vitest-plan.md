# Admin Tenant and Vitest Stabilization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Align regional CMS permissions with the final `service_areas.*` contract, make focused Vitest execution observable, and deliver the first real-data Admin Tenant management journey without changing Supabase remotely.

**Architecture:** Preserve the existing module router, CellRegistry, DispatcherMaster, AppShell and repository patterns. Regional permissions will be isolated from the existing `services.*` catalog permissions. The Admin Tenant slice will consume existing tenant-scoped repositories/hooks and render explicit loading, empty, error and forbidden states; no mock KPIs or new authorization layer will be introduced.

**Tech Stack:** React, TypeScript, Vitest, React Testing Library, Supabase client, existing Tailwind/design tokens.

**Spec:** `04_documentacao/MATRIZ_26_CELULAS.md`, `04_documentacao/REACT_TECNICO.md`, `INSTRUCOES_KILO_DASHBOARDS_JS.md`, and the final `supabase/proposals/20261212000002_service_areas.sql` contract.

## Global Constraints

- Preserve the company name `J&S Empregos LTDA` and the existing footer.
- Do not modify the frozen public Vagas module.
- Do not edit Kilo-owned migrations or apply remote Supabase changes.
- Do not use mock data, fixed KPIs or localStorage as production data sources.
- Preserve CORE, CellRegistry, DispatcherMaster, Central Global and Admin Master boundaries.
- Keep `services.*` for service-catalog operations; use `service_areas.*` only for regional-area operations.

## Review Focus

- Regional create/edit/delete/publish must use only `service_areas.*`; covered by permission and route contract tests.
- A missing `service_areas` table must render explicit unavailability; covered by repository/page tests.
- Vitest must terminate with an observable exit status; covered by the focused runner command and test configuration diagnostics.
- Admin Tenant KPIs must not relabel cell counts as tenant/user counts; covered by repository/page assertions against real query results.
- Unauthorized or cross-tenant access must render forbidden/error rather than fabricated data; covered by authorization-state tests.

### Task 1: Regional permission alignment

**Files:**

- Modify: `src/modules/servicos/permissions/index.ts`
- Modify: `src/modules/servicos/routes/index.ts`
- Modify: `src/modules/servicos/pages/ServiceAreasPage.tsx`
- Test: existing regional route/repository tests or a focused contract test beside the module

- [ ] Write a failing contract test proving the regional route and page use `service_areas.create/update/delete/publish`, not `services.create/update/delete`.
- [ ] Run the focused test and observe the expected failure.
- [ ] Add named regional permission constants and wire only the regional route/page to them.
- [ ] Run the focused test, typecheck and existing service-module tests.

### Task 2: Vitest termination diagnosis

**Files:**

- Inspect/modify only the minimal Vitest setup/runner files after evidence identifies the open handle.
- Test: focused regional and repository suites.

- [ ] Reproduce with a bounded focused command and capture process/worker behavior.
- [ ] Identify the open handle or worker configuration causing the missing summary.
- [ ] Add the smallest regression-safe configuration or cleanup needed.
- [ ] Run focused tests and the full project test command with exit codes.

### Task 3: Admin Tenant first journey

**Files:**

- Inspect existing `src/modules/admin-tenant/**`, repositories, hooks and routes first.
- Modify only the existing Admin Tenant page/repository/hook files needed for the first journey.
- Test: colocated Admin Tenant tests.

- [ ] Map existing tenant/user/unit contracts and identify reusable real-data sources.
- [ ] Write failing tests for loading, empty, error, forbidden and authorized tenant-scoped states.
- [ ] Implement the smallest dashboard/list/detail/edit flow using existing contracts and canonical navigation.
- [ ] Verify typecheck, focused tests, full tests and build without changing migrations or production.
