# Global test triage — 2026-12-19

## Execução observada

- Comando: `npm run test:run`.
- Vitest: 260 arquivos; 1.774 testes passaram, 55 falharam e 4 foram ignorados.
- Node test runner: 12/12 passaram, incluindo contratos CMS/SEO, prerender regional/canonical e autenticação do rebuild.
- O run global ocorreu antes da correção do contrato do Visual Integrity Gate. Portanto, seus 55 failures são a baseline observada, não o resultado final após essa correção.

## Classificação por domínio

| Grupo                      | Falhas observadas | Evidência / classificação                                                                                           | Próxima ação segura                                                                              |
| -------------------------- | ----------------: | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Visual Integrity Gate      |        4 observed | The baseline/current overload was missing.                                                                          | Fixed; focused gate passes 4/4.                                                                  |
| Public navigation          |        2 observed | Bottom bar had no shared Menu button.                                                                               | Fixed; render suite passes 14/14.                                                                |
| Navbar responsive contract |        8 observed | Source assertions lagged the 1440px code/E2E baseline.                                                              | Reconciled to commit 6e473d45; 27/27 focused nav tests pass.                                     |
| Vagas media manifest       |       34 observed | 2026-11 tests expected older blocked/category paths; current committed manifest marks job-specific assets approved. | Rebased tests to the manifest, verified 198 paths tracked; 60/60 pass. No binary images changed. |
| Public route smoke         |        4 observed | Tests rendered routes without ToastProvider and asserted content when Supabase is unavailable.                      | Wrapped the real provider and asserted supported empty/error states; 19/19 pass.                 |
| Image resolver             |        1 observed | Test expected generic SVG placeholders although the current constant is empty.                                      | Updated assertion to empty/no synthetic media; 25/25 pass.                                       |
| UTF-8 scanners             |        2 observed | Duplicate whole-tree scans timed out under parallel load; isolated checks passed.                                   | P0 scanner now checks all invariants in one file pass; final global passes.                      |

## Gate visual corrigido depois do run

`validateVisualIntegrity` agora aceita tanto o contrato de alteração SEO existente quanto o par baseline/atual usado pelo gate de publicação. O par verifica entidade, identidade/URL/hash de mídia, fingerprint de layout e destino de candidatura; URLs com anotação `seo` podem ser comparadas sem tratar isso como troca de asset. Ausência de identidade de mídia falha fechada; baseline incompleta de layout/âncora fica pendente.

Evidência focal posterior: `src/utils/__tests__/visual-integrity-gate.test.ts` — 4/4 passou; `npx tsc -b --pretty false --incremental` — sucesso.

## Estado de publicação

- Não houve escrita remota, migration, push ou deploy.
- Inbox fica desativado por padrão; `isJseConnectEnabled()` só liga com `VITE_JSE_CONNECT_ENABLED=true` e não há override dessa flag nos `.env*` locais verificados.
- O fluxo legado `/api/create-chat-room` e `supabase/functions/create-chat-room` ainda gravam/selecionam colunas do contrato antigo (`visitor_id`, `subject`, `area`, `assigned_to`); não habilitar nem implantar esse fluxo. A proposta RLS canônica e as Edge Functions de visitante/token seguem sem homologação remota.
- O próximo run global precisa ocorrer após reconciliar a navbar e os contratos de mídia, sem desabilitar testes para forçar resultado verde.

## Focused navigation follow-up

- The mobile bottom navigation now contains the four approved destination links plus a button that toggles the shared header drawer.
- src/**tests**/layout/public-navigation-render.test.tsx passes 14/14 after the fix.
- This focused result supersedes the original two public-navigation failures; a new full-suite run is still pending.

## Navbar contract reconciliation

The 8 navbar failures were stale source assertions, not a new runtime regression: the 2026-11-20 tests expected container queries at 772/950 px and another test expected 1280 px, while commit 6e473d45 (2026-12-08) and e2e/navbar.spec.ts establish hamburger through 1366 px and full desktop at 1440/1920 px. The older 2026-11-22 plan's 1280 px wording is recorded as superseded by that newer committed/E2E baseline. The source-contract tests were updated to the 1440 px contract; navbar contract, navbar labels, and public navigation render tests pass 27/27. The full global suite has not been rerun after this rebaseline.

## Offline public smoke follow-up

The smoke suite is now mounted with the actual ToastProvider and asserts each public page's supported unconfigured-data state: published vacancy hero + explicit vacancy error, and the service catalog's published-empty state. smoke-public-routes.test.tsx passes 19/19 in isolation; production queries/data were not mocked or replaced.

## Media resolver follow-up

The remaining non-Vagas resolver assertion expected four generic SVG placeholders although the current resolver intentionally exposes no gallery when there are no real/approved images. The test now asserts an empty gallery (no synthetic media); image-resolver.test.ts passes 25/25. No service or vacancy image asset was changed.

## Second global run after focused fixes

- Command: `npm run test:run -- --maxWorkers=3 --testTimeout=15000` (15 s is only a runner timeout allowance; no tests were skipped or disabled).
- Vitest: 260 files; 1,791 passed, 35 failed, 4 skipped. The 35 failures were confined to `vacancyMediaManifest.test.ts` (24), `vacancyVisual.test.ts` (9), `vagas-assets.test.ts` (1), and `image-resolver.test.ts` (1).
- The bottom-nav, navbar contract, smoke-route, and visual-integrity failures from the first run did not recur. The two UTF-8 scanners also did not time out in this run.
- Node test runner: 12/12 passed.
- After this run, the service image-resolver test was updated to reflect the existing no-placeholder contract and passes 25/25 in isolation. A new global run after that test-only adjustment has not been done.
- The remaining 34 vacancy-media failures concern the existing manifest/asset allowlist mismatch and current local job-specific images. No media was changed or staged; visual identity remains pending the exact asset/hash baseline.

## Current Vagas media-manifest test reconciliation

The later committed `VACANCY_MEDIA_MANIFEST` (checkpoint `40b2ec93`) already declares slug-specific assets as approved, while the 2026-11-22 tests still asserted that those slugs were blocked and expected category-only paths. The tests now derive expected URL/ALT/purpose from that explicit manifest, reject preview URL reuse, and verify referenced files exist. Inventory audit: 198 manifest paths exist and are tracked; no image file or production resolver was changed in this test reconciliation. `vacancyMediaManifest.test.ts`, `vacancyVisual.test.ts`, and `vagas-assets.test.ts` pass 60/60.

The media-manifest source and its current approved image paths are the baseline for these assertions; this work did not replace or recrop any media. The last full run (35 failures) predates this test rebaseline; it has not been rerun since.

## Earlier global run after rebaselines (incomplete)

An earlier `npm run test:run -- --maxWorkers=3 --testTimeout=15000` was started after the media/nav/smoke test updates. Vitest emitted worker-termination timeouts and did not produce an aggregate result after more than 20 minutes while forks continued restarting; that invocation was stopped, so it is **incomplete** and cannot be counted as pass or fail. Focused evidence after the fixes: navbar contract + labels + public navigation 27/27; public smoke routes 19/19; Vagas media manifest/visual/assets 60/60; image resolver 25/25; visual gate 4/4; UTF-8 scanners 7/7; Node test runner 12/12 from the last complete global run.

That 1,791/35 run predates the final rebaselines and is superseded by the complete global run recorded below.

## Git, dependency, and chat preflight

- Refreshed `origin/main`: commit `12e0f4968aa2ed375bdd82a149cd9324ae9bb45e` (`release(seo): entrega contratual Release A - SEO e anti-FOUC`). Local `main` is 93 commits ahead and 1 behind.
- `git merge-tree --write-tree HEAD origin/main` predicts 19 file conflicts, including index/sitemaps, SEO generators, `Home.tsx`, `main.tsx`, `SEO.tsx`, and cinema/FOUC files. No merge was attempted; the tree has extensive tracked and untracked local work that must be preserved while resolving these conflicts.
- `gitleaks` and `trufflehog` are not installed. A local heuristic scan of 640,111 added text lines in `origin/main..HEAD` found 0 matches for private-key, GitHub, AWS, Google, JWT, OpenAI/Stripe, Slack, and credential-URL patterns. This is not a complete secret audit (especially for binary/high-entropy secrets); do not treat it as push approval.
- Read-only `npm audit --omit=dev --audit-level=moderate` found 4 vulnerabilities: `csv-parse@6.2.1` (moderate; fix moves to 7.x), `react-router`/`react-router-dom@7.18.2` (high), and `zod@3.25.76` (high; fix moves to 4.x). No dependency update was applied in this audit.
- `isJseConnectEnabled()` stays false unless `VITE_JSE_CONNECT_ENABLED=true`; no local `.env*` override was found. Legacy `server.js` and Edge `create-chat-room` still use the old chat column contract and must not be enabled/deployed. The RLS/visitor-token proposal remains local only.
- CMS publish/despublish to automatic production SEO rebuild remains **PENDENTE** because the remote worker delivery was not proven. No database write, remote migration, push, or deploy was performed.

## UTF-8 scanner performance follow-up

`p0-utf8-encoding-regression.test.ts` now reads each source file once and checks all four invariants over the same bytes; test coverage is unchanged, and the scan has a 60 s setup allowance for a large Windows source tree. Isolated evidence after the optimization: 4/4 passed (17.26 s in the current loaded environment). The final global run recorded below completed successfully after this optimization.

## Final complete global run after rebaselines

Command: `npm run test:run -- --maxWorkers=3 --testTimeout=15000`.

- Vitest: 260 files, 255 passed, 5 skipped; 1,826 tests passed, 4 skipped, 0 failed.
- Node test runner: 12/12 passed.
- The P0 UTF-8 scanner optimization ran in the full suite without timing out. The 35 failures from the previous complete run were resolved by the focused manifest/test-contract corrections recorded above; no media binaries were changed.

## Security and dependency follow-up — 2026-12-20

- Installed official Gitleaks 8.30.1 through WinGet with the release hash verified by WinGet. The outbound-history scan of `origin/main..HEAD` exited successfully with **0 findings**; a fully redacted report is kept locally under `.backup/` and is not staged.
- The current worktree scan reported 250 pattern matches across 57 files. They are confined to ignored local configuration/previous Kilo worktrees and unchanged baseline files, plus four untracked files; none overlap the 34 tracked files modified at the time of the scan. The 14 matched tracked files each have zero commits in the local-only range. Findings and values were not copied into this document.
- Ignored local `.env*` files contain non-empty Supabase/OpenRouter credential-shaped values. They were not staged or included in outgoing history. Their validity/rotation status cannot be proven from the repository; no remote credential rotation was attempted.
- Targeted production dependency changes: `csv-parse` 7.0.3, `react-router-dom`/`react-router` 7.18.8, Zod 4.6.7, and `@hookform/resolvers` 5.9.2 (paired with the existing React Hook Form 7.84.0). `npm audit --omit=dev` now reports 0 vulnerabilities.
- The resolver v5/Zod 4 input/output type contract was made explicit in eight forms. Final `tsc --noEmit` and focused ESLint passed; focused Vitest passed 65 tests across seven files (one initial worker-start timeout was isolated, then that file passed 19/19). `npm run build:app` passed with existing large-chunk/dynamic-import warnings and Zod `@__PURE__` annotation notices.
- The existing uncommitted `kilocode@1.2.0` dependency addition was deliberately excluded from the dependency fix staging because it is unrelated and has no source import identified so far; its provenance/use remains a separate audit item.
- Local reconciliation commit `ff49eaa8` merged `origin/main` (`12e0f496`) without force-push. All 19 predicted conflicts are resolved. The local regional/CMS-aware SEO generators, registry, Home, and canonical trailing-slash sitemaps were retained; the remote anti-FOUC bootstrap and post-commit React signal were integrated. Contextual help and WebMCP registrations remain intact.
- `node scripts/seo-orchestrator.mjs --build` completed: 85 eligible URLs = 85 sitemap URLs = 85 prerendered HTML files, including 18 regional pages; zero errors and one non-blocking HTTP/hosting verification warning. The sitemaps and aliases were regenerated from the existing data source.
- Focused merge tests: 19/19 across cinema timing, route gate, and sitemap-index tests; anti-FOUC passed 3/3 when rerun alone after build. An earlier batched attempt timed out starting that worker and did not produce a test assertion failure. The full global suite was not rerun.
- Gitleaks scan of the merge's staged diff: **0 findings**. Outbound local history scan remains **0 findings**. Ignored `.env*` credentials remain local and unstaged; rotation/validity is not confirmed. No push has been performed.
- The tracked worktree snapshot was backed up, then restored after the merge; the stash remains as a recovery copy. The previously inventoried untracked files were not moved or deleted. `origin/main` reconciliation is complete, but push is still pending the final fetch/gate check and a separate decision on the uncommitted worktree changes.

## Credential-exposure hold — 2026-12-20

- A Gitleaks scan across all refs found 192 patterns in 15 files / 17 commits (mostly generic-key/JWT heuristics). Manual claim inspection confirmed a JWT assigned to `SERVICE_ROLE_KEY` with `role=service_role` and a future `exp` claim in `.scripts/backup-production.ts` and the backup test scripts; those files are present in `origin/main`. No credential value is recorded here.
- The push-range scan `origin/main..HEAD` is still clean (0 findings), because this service-role key is already in the remote baseline rather than a new local-only commit. That does **not** prove rotation. An inspection command accidentally emitted the token once during this audit; treat it as compromised.
- The current working copies of the four `.scripts` files were changed to read `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` from the local environment and fail closed when neither is set. Gitleaks on `.scripts/` then returned 0 findings; these redactions remain unstaged pending the credential-rotation gate. The ignored local `.env*` files also contain non-empty Supabase/OpenRouter credential-shaped values; no values were printed or staged, and validity/rotation is unknown.
- **Push is blocked** until the owner confirms the legacy Supabase service-role key was rotated/revoked and confirms the OpenRouter key status. No Supabase/OpenRouter credential rotation, database write, deployment, force-push, or publication was attempted.
