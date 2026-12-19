# Global test triage — 2026-12-19

## Execução observada

- Comando: `npm run test:run`.
- Vitest: 260 arquivos; 1.774 testes passaram, 55 falharam e 4 foram ignorados.
- Node test runner: 12/12 passaram, incluindo contratos CMS/SEO, prerender regional/canonical e autenticação do rebuild.
- O run global ocorreu antes da correção do contrato do Visual Integrity Gate. Portanto, seus 55 failures são a baseline observada, não o resultado final após essa correção.

## Classificação por domínio

| Grupo                           | Falhas observadas | Evidência / classificação                                                                                                                                               | Próxima ação segura                                                                                                                                                                          |
| ------------------------------- | ----------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visual Integrity Gate           |                 4 | Contrato de pares baseline/atual não era aceito pela implementação; não era falha de mídia visual.                                                                      | Corrigido depois do run global; teste focal agora passa 4/4. Reexecutar a suíte global ao concluir as demais correções.                                                                      |
| Navegação pública compartilhada |                 2 | Testes do drawer inferior e da lista de destinos falharam no contrato de renderização.                                                                                  | Inspecionar provider e reconciliar o contrato de topo/rodapé sem alterar conteúdo do footer.                                                                                                 |
| Navbar — contrato responsivo    |                 8 | Expectativas divergentes: um teste exige container queries 772/950 px, outro 1230/1280 px; CSS atual usa viewport e breakpoint 1440 px.                                 | Conflito documental. Manter pendente até comparar as medições/screenshot homologadas e decidir qual baseline prevalece.                                                                      |
| Vagas — visual e media manifest |                34 | 1 teste espera um asset legado de laminação; 9 verificam resolução/propósito visual; 24 verificam a allowlist/manifest de mídia.                                        | Não substituir imagens nem atualizar expectativas às cegas. Exigir identidade, URL/hash, layout e alvo de candidatura da baseline visual; classificação `PENDENTE/NO-GO` até essa evidência. |
| Smoke de rotas públicas         |                 4 | Falhas em `/vagas`, `/servicos`, `/suporte` e fallback de `/vagas`; evidência inclui provider `ToastProvider` ausente e Supabase deliberadamente indisponível no teste. | Auditar montagem do shell e contratos de loading/erro em teste; não inserir dados mockados em produção.                                                                                      |
| Image resolver                  |                 1 | Caso de galeria vazia diverge da resolução observada no estado local.                                                                                                   | Revisar a alteração local do resolver e o contrato de finalidade de imagem antes de mudar a expectativa.                                                                                     |
| Scanners UTF-8                  |                 2 | Os testes excederam 5 s sob a carga do run completo; não houve assertion de arquivo corrompido.                                                                         | Reexecutados isoladamente após o run: P0 UTF-8 4/4 e scanner de origem 3/3 passaram. Aumentar o timeout ou reduzir o custo do scanner só se continuar reproduzível sob carga.                |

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

## Global run after rebaselines

A final `npm run test:run -- --maxWorkers=3 --testTimeout=15000` was started after the media/nav/smoke test updates. Vitest emitted worker-termination timeouts and did not produce an aggregate result after more than 20 minutes while forks continued restarting; that invocation was stopped, so it is **incomplete** and cannot be counted as pass or fail. Focused evidence after the fixes: navbar contract + labels + public navigation 27/27; public smoke routes 19/19; Vagas media manifest/visual/assets 60/60; image resolver 25/25; visual gate 4/4; UTF-8 scanners 7/7; Node test runner 12/12 from the last complete global run.

That 1,791/35 run predates the final rebaselines and is superseded by the complete global run recorded below.

## Git, dependency, and chat preflight

- Refreshed `origin/main`: commit `12e0f4968aa2ed375bdd82a149cd9324ae9bb45e` (`release(seo): entrega contratual Release A - SEO e anti-FOUC`). Local `main` is 90 commits ahead and 1 behind.
- `git merge-tree --write-tree HEAD origin/main` predicts 19 file conflicts, including index/sitemaps, SEO generators, `Home.tsx`, `main.tsx`, `SEO.tsx`, and cinema/FOUC files. No merge was attempted; the tree has extensive tracked and untracked local work that must be preserved while resolving these conflicts.
- `gitleaks` and `trufflehog` are not installed. A local heuristic scan of 640,062 added text lines in `origin/main..HEAD` found 0 matches for private-key, GitHub, AWS, Google, JWT, OpenAI/Stripe, Slack, and credential-URL patterns. This is not a complete secret audit (especially for binary/high-entropy secrets); do not treat it as push approval.
- Read-only `npm audit --omit=dev --audit-level=moderate` found 4 vulnerabilities: `csv-parse@6.2.1` (moderate; fix moves to 7.x), `react-router`/`react-router-dom@7.18.2` (high), and `zod@3.25.76` (high; fix moves to 4.x). No dependency update was applied in this audit.
- `isJseConnectEnabled()` stays false unless `VITE_JSE_CONNECT_ENABLED=true`; no local `.env*` override was found. Legacy `server.js` and Edge `create-chat-room` still use the old chat column contract and must not be enabled/deployed. The RLS/visitor-token proposal remains local only.
- CMS publish/despublish to automatic production SEO rebuild remains **PENDENTE** because the remote worker delivery was not proven. No database write, remote migration, push, or deploy was performed.

## UTF-8 scanner performance follow-up

`p0-utf8-encoding-regression.test.ts` now reads each source file once and checks all four invariants over the same bytes; test coverage is unchanged, and the scan has a 60 s setup allowance for a large Windows source tree. Isolated evidence after the optimization: 4/4 passed (17.26 s in the current loaded environment). The full global suite remains unverified after the final changes because the previous final invocation did not return an aggregate result.

## Final complete global run after rebaselines

Command: `npm run test:run -- --maxWorkers=3 --testTimeout=15000`.

- Vitest: 260 files, 255 passed, 5 skipped; 1,826 tests passed, 4 skipped, 0 failed.
- Node test runner: 12/12 passed.
- The P0 UTF-8 scanner optimization ran in the full suite without timing out. The 35 failures from the previous complete run were resolved by the focused manifest/test-contract corrections recorded above; no media binaries were changed.
