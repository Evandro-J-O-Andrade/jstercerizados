# Database-Driven FAQ SEO Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Connect the existing FAQ content to the existing SEO graph without changing its visual interface or creating a second FAQ.

**Architecture:** The existing FAQ page remains the content owner for this slice. `SEO.tsx` receives the already-rendered question/answer records and adds `mainEntity` to the existing `FAQPage` node. The existing registry and sitemap generator remain the discovery authority; no Supabase schema or remote write is introduced.

**Tech Stack:** React, TypeScript, Schema.org JSON-LD, Vitest/Vite.

## Global Constraints

- Preserve the exact company name `J&S Empregos LTDA`.
- Do not edit Vagas, Footer, banners, images, or homologated layouts.
- Reuse existing SEO and sitemap infrastructure.
- Do not create migrations, SQL writes, uploads, commits, pushes, merges, or deploys.
- Do not publish incomplete or invented FAQ data.

## Review Focus

- Empty FAQ entries must not produce empty Question nodes.
- The runtime graph must contain exactly one FAQPage representation with its real questions.
- Existing FAQ search, accordion, categories, and styling must remain unchanged.
- `/faq` must remain canonical and indexable only through the existing registry.

### Task 1: FAQ structured-data contract

**Files:**

- Modify: `src/utils/schema.ts`
- Modify: `src/components/ui/SEO.tsx`
- Modify: `src/pages/FAQ.tsx`
- Test: `src/utils/__tests__/faq-schema.test.ts`

- [x] Add tests for Question/Answer generation and incomplete-item filtering.
- [x] Add the minimal `buildFaqPageSchema` contract.
- [x] Pass the existing FAQ records into `SEO` and attach `mainEntity` to its existing page node.
- [x] Run focused Vitest; 2 tests passed. Full typecheck and lint timed out in the current runner and remain unapproved.

### Task 2: Discovery verification

**Files:**

- Inspect: `src/seo/public-seo-registry.json`
- Inspect: `scripts/generate-seo-files.mjs`
- Inspect: `scripts/prerender-public-seo.mjs`

- [x] Confirm `/faq` is already registered in the public SEO registry.
- [x] Confirm the existing generated `public/sitemap-pages.xml` includes `/faq`.
- [ ] Extend prerender only after identifying a non-duplicative shared FAQ content source.

### Task 3: Validation gate

- [x] Run Problems on all changed TypeScript files; no editor diagnostics were reported.
- [x] Run the focused test; it passed. The full project test command was not used as an approval gate.
- [x] Report build/lint/test status by actual exit code.
