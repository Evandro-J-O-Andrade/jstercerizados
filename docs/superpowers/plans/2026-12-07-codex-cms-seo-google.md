# J&S CMS, SEO and Google Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Consolidate the existing CMS, SEO and integration contracts into safe, reusable local code without changing the database schema, authentication, protected public modules, or production.

**Architecture:** Build on the existing publication registry, Supabase repositories, SEO types, and integration repository. Add only typed registries/resolvers that fail closed when data is not published, authorized, or verified. Keep external Google credentials and write operations behind backend-owned boundaries.

**Tech Stack:** React 19, TypeScript 5.9, Vite, Supabase JS, Vitest.

**Spec:** User-provided Codex prompt in the attached `Pasted text #1.txt`, plus `AGENTS.md` and `docs/architecture/organic-growth/MASTER_EXECUTION_PLAN.md`.

## Global Constraints

- Preserve `J&S Empregos LTDA`, the public footer, CORE, IAM, RBAC, RLS, DispatcherMaster, CellRegistry, and protected Vagas files.
- Do not access or modify `C:\n8n`; n8n remains Kilo-owned and NO-GO.
- Do not create or alter Supabase migrations, remote data, secrets, or production configuration.
- Reuse existing tables, repositories, registries, and contracts; no mock or invented business data.
- Never expose service credentials or private integration payloads to the frontend.
- Do not claim an external integration is homologated without runtime credentials and evidence.

## Review Focus

- Unpublished or incomplete content must never become public SEO data.
- Private tenant data must not cross a public or other-tenant boundary.
- Missing or malformed canonical URLs must fail closed rather than generate fictitious URLs.
- Google integration configuration must expose capability status only, never secrets.
- Existing dirty worktree changes and protected files must remain untouched.

### Task 1: Content and publication contracts

**Files:**

- Create: `src/modules/cms/contracts/content-registry.ts`
- Create: `src/modules/cms/contracts/content-registry.test.ts`

- [ ] Define typed content kinds, source tables, publication state, allowed fields, and a registry derived from existing database domains.
- [ ] Add fail-closed helpers for public eligibility and field allow-listing.
- [ ] Test published-only behavior, unknown content kinds, and private-field rejection.

### Task 2: SEO resolution and structured data helpers

**Files:**

- Create: `src/modules/seo/seo-engine.ts`
- Create: `src/modules/seo/seo-engine.test.ts`

- [ ] Implement canonical normalization, robots policy resolution, sitemap eligibility, and JSON-LD sanitization using existing `SeoMetadata` contracts.
- [ ] Support Organization, WebSite, BreadcrumbList, Service, Article, NewsArticle, Course, and JobPosting payloads only from supplied real records.
- [ ] Test invalid paths, draft records, private routes, and removal of unsafe JSON-LD fields.

### Task 3: Google Integration Hub capability contracts

**Files:**

- Create: `src/modules/integracoes/google/google-capabilities.ts`
- Create: `src/modules/integracoes/google/google-capabilities.test.ts`

- [ ] Define the supported Google capabilities and required backend-only scopes without storing values.
- [ ] Resolve capability status from safe connection metadata supplied by the existing integration repository.
- [ ] Ensure frontend-facing results contain status, scope names, and next action only; never tokens, secrets, or credential payloads.
- [ ] Test missing credentials, revoked connections, unsupported scopes, and healthy metadata.

### Task 4: Verification and evidence

- [ ] Run focused Vitest tests for all new contracts.
- [ ] Run TypeScript typecheck.
- [ ] Run the existing SEO safety and publication registry tests.
- [ ] Inspect the final diff and confirm no protected files, n8n files, migrations, or remote systems were changed.
