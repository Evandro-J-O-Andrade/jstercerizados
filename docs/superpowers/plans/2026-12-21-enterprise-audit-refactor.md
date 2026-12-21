# J&S Enterprise Audit Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reconcile the existing J&S Empregos LTDA SaaS with the master audit F0–F11, preserving verified work and closing only contracts that can be proven against the real Supabase project.

**Architecture:** Keep the current React/TypeScript modules, repositories, RPCs, RLS and SEO orchestrator as canonical owners. Implement one independently verifiable slice at a time, using read-only catalog inspection before any migration and authenticated application flows for operational writes. Public UI must never replace server authorization or real data with mocks.

**Tech Stack:** React, TypeScript, Vite, Vitest, Supabase Postgres/RLS/RPC/Realtime, existing SEO/prerender scripts, GitHub Actions.

**Spec:** `JSE_AUDITORIA_MASTER_REFATORACAO_ENTERPRISE_20261221 (1).md` plus `AGENTS.md`, `JSE_ORDEM_RETOMADA_CHAT_INBOX_CMS_SEO_20261221.md`, `JSE_ORDEM_CODEX_EMAIL_INBOX_CELULAS_CMS_20261221.md`, and the current checkpoint at `589ece13`.

## Global Constraints

- Work directly on `main`; no branches or worktrees; preserve existing local changes.
- Never alter, expose, rotate, or delete keys, credentials, or `.env` files.
- Do not modify protected Vagas files or the public/footer identity outside explicit scope.
- Supabase is the source of truth; fixtures are test-only and no demo data is inserted into the real tenant.
- Every remote schema change must be a reviewed, non-destructive migration with before/after catalog, RLS/grant evidence, negative tests, and rollback notes.
- Never bypass RLS/RBAC/IAM with service-role in the browser, direct privileged SQL, or client-side hiding.
- Commit and push only the files of the validated slice; verify remote CI before the next slice.

## Current reconciliations and rulings

- The audit document references `7084e768`, but the live checkpoint is `589ece13`; live Git and Supabase evidence wins.
- The audit exists locally as `JSE_AUDITORIA_MASTER_REFATORACAO_ENTERPRISE_20261221 (1).md`; the filename mismatch is documentation-only and no duplicate private copy is required.
- Chat/Inbox first slice is already delivered. Preserve `ConnectInboxPage`, `connectRepository`, `claim_chat_room`, private Realtime and its tests.
- The real database has no public handoff RPC and blocks direct `chat_handoffs` inserts. Do not expose a transfer action until a server-side contract is authorized and verified.
- A blocked CMS login/Turnstile session must not block independent code, security, or documentation work.

## Review Focus

- Cross-tenant object access through IDs, filters, RPC parameters, downloads, and signed URLs must be denied.
- SECURITY DEFINER functions/views must preserve intended public behavior while removing unintended role execution.
- Concurrent queue claims, stale refreshes, duplicate messages, retries, and Realtime reconnects must not overwrite or duplicate state.
- Real forms must persist before confirmation; failure must not display false success or a fabricated protocol.
- Public SEO must never index drafts, private routes, PII, placeholder records, or URLs without real content.

---

### Task F0: Baseline and evidence ledger

**Files:**
- Read: `AGENTS.md`, `README.md`, master audit and prior JSE documents.
- Create/modify: this plan and `.superpowers/sdd/2026-12-21-enterprise-audit-refactor/progress.md`.

**Gate:** Capture HEAD/origin, worktree inventory, current CI, Security Advisor output, relevant schema/catalog queries, and redacted secret-scan status. No source or database mutation.

### Task F1: AppSec, views, grants, IDOR and storage policy

**Files:**
- Inspect: regional view definitions, `pg_proc` definitions/grants, policies, storage buckets/policies, and affected repositories.
- Modify: only the smallest migration/tests needed after catalog evidence proves the intended contract.

**Gate:** Advisor before/after, positive and negative authorization tests, regional SEO smoke, migration review, typecheck and focused tests.

### Task F2: Private uploads and documents

**Files:**
- `src/services/candidates.ts`, shared media/upload repositories/hooks, storage policy tests, relevant forms.

**Gate:** Use an existing private bucket, persist metadata/consent, deny cross-owner downloads, cover invalid MIME/size/retry/cleanup, and avoid PII in logs.

### Task F3: Inbox, Chat, departments, contacts and handoff

**Files:**
- `src/modules/connect/**`, contact directory/config, department/repository contracts, server-side handoff contract only if the real schema supports it.

**Gate:** Preserve the existing Inbox slice; add only verified departmental routing and official contacts. Handoff requires an authorized server RPC/function, idempotency, tenant checks and negative tests.

### Task F4: Public forms and durable protocols

**Files:**
- `Contato.tsx`, `Suporte.tsx`, `Parceiros.tsx`, `Fornecedores.tsx`, `DivulgarVagaForm.tsx`, `ServiceRequestForm.tsx`, shared form/repository contracts.

**Gate:** Persist first, issue server protocol, route to the authorized Inbox queue, handle errors/retry/rate limits, and keep WhatsApp as an optional channel rather than a false persistence claim.

### Task F5: Navigation, CTAs and 27-cell reconciliation

**Files:**
- `src/config/publicNavigation.ts`, cell registry/contracts/routes/sidebar/permission maps, orphan route components.

**Gate:** One canonical route per intent, explicit maturity states, route/registry/sidebar/permissions agreement, no protected Vagas changes, and focused route tests.

### Task F6: Talent pool, Clients, Companies and candidate workflows

**Files:**
- `Clientes.tsx`, talent-pool pages/repositories, company/candidate CRUDs and tests.

**Gate:** Remove active mock fallback, preserve approved media, implement real filters/detail/actions, consent and tenant/owner enforcement.

### Task F7: Enterprise visual refactor

**Files:**
- Only approved public/admin surfaces in the audit priority order; reuse `ServiceHeroShell`, `DESIGN_SYSTEM.md`, tokens and homologated media.

**Gate:** 390/768/1366/1920, light/dark, keyboard/reduced motion, no overflow/CLS, screenshots and regression tests; no indiscriminate `100vh`.

### Task F8: CMS, courses, Jornal and Super SEO

**Files:**
- Existing CMS importer/pages, course RPC consumers, editorial routes, SEO generator/prerender/manifest/CSV.

**Gate:** authenticated 21-article publication, idempotency, real course/news eligibility, 21-slug matrix, sitemap/HTML/JSON-LD/canonical/ALT parity and two rebuilds. No CMS success claim without DB evidence.

### Task F9: Administrative maturity

**Files:**
- Prioritized cell pages/repositories/contracts, with one real CRUD/action per slice.

**Gate:** Each action has server authorization, loading/empty/error/success states, audit trail where required, focused tests and documented evidence.

### Task F10: Privacy and hardening

**Files:**
- Consent provider/banner/preferences, optional analytics/marketing loaders, security headers and session handling only where verified.

**Gate:** Optional scripts blocked by default, accept/reject/revoke/versioning work, no tokens in client storage, and no unsupported security claims.

### Task F11: Evidence and delivery

**Files:**
- `README.md`, `JSE_EVOLUCAO_PLATAFORMA_CLIENTE_20261221.md`, current evidence matrices.

**Gate:** hashes, remote CI, database changes, residual Advisor findings, routes/forms/cells/SEO matrices, unresolved risks, and deployment state are separated and factual.

## Execution rule

Each task follows RED → GREEN → focused verification → typecheck/build/SEO as applicable → selective staging → commit → normal push → remote CI check. A task with a failed gate remains open; independent tasks may continue only when they do not share the failed contract.
