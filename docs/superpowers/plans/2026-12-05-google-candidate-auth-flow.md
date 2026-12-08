# Google Candidate Auth Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Separate Google candidate sign-in from Google candidate registration while preventing an authenticated identity without a verified professional record from entering a candidate or administrative dashboard.

**Architecture:** Store only a short-lived OAuth intent in `sessionStorage`; keep Supabase OAuth and the existing AuthContext/DispatcherMaster as the identity and authorization boundaries. The callback routes signup intent to the existing candidate profile route only when the existing person/candidate chain is hydrated, and otherwise stops with a safe recovery path.

**Tech Stack:** React, TypeScript, React Router, Supabase Auth, Vitest, Testing Library.

**Spec:** User-provided P0 correction for Google login versus candidate registration.

## Global Constraints

- Preserve the exact company identity `J&S Empregos LTDA`.
- Do not modify the public Footer.
- Do not modify the frozen Vagas module or its assets.
- Do not add migrations, triggers, tables, RLS changes, remote Auth changes, commits, push, or deploy.
- Never use frontend user metadata as authorization; existing person/membership/role data remains authoritative.
- Authentication alone never grants portal authorization.

## Review Focus

- Signup intent survives the OAuth redirect without secrets: utility and Login tests.
- Sign-in and signup buttons call distinct intents: Login tests.
- Signup with a verified person reaches the existing candidate profile route: AuthCallback test.
- Authenticated identity without a person cannot reach a dashboard: callback/AuthContext behavior test.
- Existing non-Google callers remain compatible: AuthContext type and existing auth tests.

### Task 1: OAuth intent contract

**Files:**

- Create: `src/lib/oauth-intent.ts`
- Test: `src/lib/oauth-intent.test.ts`

- [ ] Write failing tests for set/get/clear, invalid values, and unavailable storage.
- [ ] Run the focused test and observe the expected failure.
- [ ] Implement a small enum-only sessionStorage contract with no credentials or user data.
- [ ] Run the focused test and confirm it passes.

### Task 2: Candidate login UI and AuthContext integration

**Files:**

- Modify: `src/contexts/AuthContext.tsx`
- Modify: `src/pages/Login.tsx`
- Test: `src/__tests__/pages/Login.contextual.test.tsx`

- [ ] Add failing assertions for `Entrar com Google` and `Cadastrar com Google` intent arguments.
- [ ] Extend `loginWithProvider` with an optional candidate OAuth intent while preserving existing callers.
- [ ] Persist the intent before starting Google OAuth and clear it if OAuth startup fails.
- [ ] Render distinct candidate buttons; keep company/admin behavior unchanged.
- [ ] Run focused Login tests.

### Task 3: Callback safety

**Files:**

- Modify: `src/pages/auth/AuthCallback.tsx`
- Modify: `src/contexts/AuthContext.tsx`
- Test: `src/__tests__/auth/AuthCallback.test.tsx`

- [ ] Add failing tests for signup intent routing to `/dashboard/candidato/perfil` only with a hydrated person, and for no-person recovery without dashboard navigation.
- [ ] Preserve the authenticated session during pending candidate signup long enough for the callback recovery page; do not fabricate a person or role.
- [ ] Route verified signup intent to the existing profile route; route verified sign-in through `resolvePostLoginDestination`.
- [ ] Clear the one-shot intent after a routing decision.
- [ ] Run focused callback tests.

### Task 4: Full validation

- [ ] Run TypeScript, ESLint, focused auth tests, and the full test suite.
- [ ] Review the diff for protected Vagas/Footer paths and secrets.
- [ ] Report any remote-schema/provisioning blocker separately; do not claim end-to-end OAuth until the real `auth.users -> people -> candidates` chain is verified.
