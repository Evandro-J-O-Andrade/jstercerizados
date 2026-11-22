# SDD ledger — plan: docs/superpowers/plans/2026-11-19-vagas-stage02-implementation.md

Preflight:
- Worktree compartilhado e muito alterado; nenhum reset/clean/revert.
- Implementadores não farão commit, por regra superior do AGENTS.md.
- Footer, navbar, Auth, DispatcherMaster e Supabase remoto fora do escopo.
- Task 1 possui ownership exclusivo de `vacancyMediaManifest.ts`, `vacancyVisual.ts`, `vacancyPhotos.ts` e respectivos testes.
- Ruling: usar a worktree atual, pois um worktree isolado perderia as mudanças locais não commitadas que compõem o Stage 01; custo se errado: maior risco de conflito, mitigado por ownership de arquivos e diffs direcionados.

Task 1: fix round 1/5 (3 addressed, 1 new regression open — CDN/allowlist, approval e purpose corrigidos; igualdade URL pendente; sem commit por governança).
Task 1: fix round 2/5 (1 addressed, 0 open — identidade de asset normalizada; sem commit por governança).
Task 1: complete (review clean; Vitest 56/56, ESLint e TypeScript exit 0).

