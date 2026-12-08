# J&S Social Auth and Candidate Onboarding P0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate social authentication intent from professional candidate registration, preserve the existing CORE/RBAC/RLS gates, and stabilize welcome/avatar behavior without changing remote Supabase policy or protected public vacancy assets.

**Architecture:** Keep Supabase Auth as the identity provider and `people`/`candidates`/`first_login_state`/`legal_acceptances` as the existing canonical chain. Carry a short-lived candidate onboarding continuation through the existing React Router state and OAuth intent helper, route social sign-in and social sign-up through different post-auth decisions, and reuse the existing candidate profile form and repository. No parallel identity service, table, trigger, migration, or authorization path is introduced.

**Tech Stack:** React 19, TypeScript, React Router, Supabase Auth, Supabase PostgreSQL/RLS, React Hook Form, Vitest, Testing Library.

**Spec:** `AGENTS.md`, `00-MESTRE-ORQUESTRADOR.md`, `PROJECT_BASELINE.md`, and the user-provided J&S Social Registration / P0 Hotfix requirements.

## Global Constraints

- Preserve the exact company name `J&S Empregos LTDA`.
- Do not alter any footer content or structure.
- Do not modify `/vagas`, `/vagas/:slug`, `src/pages/Vagas.tsx`, `src/pages/VagaDetalhe.tsx`, `src/components/vagas/**`, or `public/images/vagas/**`.
- Supabase remains the Single Source of Truth; do not replace real data with mocks.
- Do not run migrations, alter remote RLS/grants/triggers/storage, commit, push, deploy, or expose secrets.
- Do not use `user_metadata`, frontend parameters, or OAuth provider identity as authorization.
- Preserve deny-by-default RBAC, tenant isolation, and existing DispatcherMaster/AuthRoute/ProtectedRoute contracts.
- Keep Google and Microsoft as identity providers only; no extra password for OAuth candidates.

## Review Focus

- Social sign-up with an Auth identity but no complete professional profile must reach the existing profile completion flow, not a candidate dashboard.
- Social sign-in for an existing candidate must preserve the normal legal/welcome/RBAC gates and must not grant administrative access.
- OAuth callback with a session but no canonical `people` record must fail closed without creating a frontend-only identity.
- A failed welcome persistence must not navigate or locally claim completion.
- Avatar upload must use the authenticated UUID, allow only the existing image MIME allowlist, and preserve unrelated candidate metadata.

### Task 1: Audit and test contracts

**Files:**

- Read: `src/contexts/AuthContext.tsx`, `src/pages/auth/AuthCallback.tsx`, `src/components/auth/AuthRoute.tsx`, `src/pages/auth/Termos.tsx`, `src/pages/auth/BoasVindas.tsx`, `src/pages/Login.tsx`, `src/pages/CadastroCandidato.tsx`, `src/modules/candidato/pages/Perfil.tsx`, `src/modules/candidato/repositories/candidates.repository.ts`, relevant auth tests, and local Supabase migrations.
- Test: existing focused auth and avatar tests; add only tests that pin observed behavior.

- [ ] Record the current dirty-worktree baseline and do not overwrite unrelated changes.
- [ ] Add failing tests for intent preservation through terms/welcome, Microsoft candidate sign-up intent, missing-person fail-closed callback, invalid avatar MIME, and metadata-preserving avatar update.
- [ ] Run each new test before implementation and record the failure output.

### Task 2: Social intent and callback continuation

**Files:**

- Modify: `src/lib/oauth-intent.ts`, `src/contexts/AuthContext.tsx`, `src/pages/Login.tsx`, `src/pages/auth/AuthCallback.tsx`, `src/components/auth/AuthRoute.tsx`, `src/pages/auth/Termos.tsx`, `src/pages/auth/BoasVindas.tsx`.
- Test: `src/lib/oauth-intent.test.ts`, `src/__tests__/auth/AuthCallback.test.tsx`, `src/__tests__/auth/AuthWelcome.flow.test.tsx`, relevant route tests.

**Interfaces:**

- `OAuthIntent` remains the only client-side hint and is never an authorization source.
- `AuthRoute` carries a validated internal `returnTo` through legal/welcome gates using React Router state.
- The final destination is selected only after canonical person/profile/RBAC state is loaded.

- [ ] Make both Google and Microsoft candidate sign-up buttons set the candidate-signup intent; keep administrative OAuth paths separate.
- [ ] Preserve the candidate profile continuation while terms and welcome are pending.
- [ ] Clear the intent only after the final internal destination is selected or after a terminal callback error.
- [ ] Route missing canonical person data to a safe login/error state without creating a duplicate identity in the frontend.
- [ ] Remove reliance on `resolvePostLoginDestination(true)` as a persistence bypass; use confirmed AuthContext state and continuation state.
- [ ] Run focused tests and verify the new tests pass without changing protected routes/assets.

### Task 3: Candidate profile and avatar persistence

**Files:**

- Modify: `src/modules/candidato/components/candidate/AvatarUpload.tsx`, `src/modules/candidato/repositories/candidates.repository.ts`, `src/modules/candidato/pages/Perfil.tsx` only if required by the failing tests.
- Test: avatar component/repository tests and candidate profile tests.

**Interfaces:**

- Avatar storage path: `${auth.uid()}/avatar/${uuid}.${extension}`.
- Accepted MIME types: `image/jpeg`, `image/png`, `image/webp`.
- Candidate metadata updates merge the current JSON object before changing `avatar_url`.

- [ ] Validate MIME and size before creating an object URL or uploading.
- [ ] Keep the current authenticated UUID path and never use `candidateId` as the storage owner.
- [ ] Preserve existing metadata keys when updating only `avatar_url`.
- [ ] Keep success feedback contingent on both upload and canonical database update succeeding.
- [ ] Verify negative cross-user path behavior through unit/contract coverage without changing remote policies.

### Task 4: Auth lifecycle and navigation regression gate

**Files:**

- Modify only the auth/navigation files proven by tests; do not bulk-rewrite unrelated dashboards.
- Test: focused auth suite, route-loop tests, candidate profile tests, typecheck, lint, and build.

- [ ] Replace only internal `window.location` navigations in the authenticated flow when a focused regression proves they cause document reloads; preserve external URLs and explicit recovery semantics.
- [ ] Keep AuthProvider/AppShell mounted during internal navigation and preserve dirty forms.
- [ ] Run typecheck, lint, focused Vitest, and build; record real exit codes and failures.
- [ ] Classify remote-schema-dependent items as `PENDENTE/NO-GO` until the authorized Supabase schema is inspected.

## Explicitly deferred

Google One Tap nonce/PKCE, Microsoft Graph avatar retrieval, Google Branding, n8n installation/workflows, Search Console, Maps, SEO orchestration, and any remote database/RLS/trigger change require separate environment/configuration validation and authorization. They are not silently bundled into this P0 frontend patch.
