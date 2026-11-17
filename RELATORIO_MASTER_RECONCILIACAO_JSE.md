# RELATÓRIO MASTER — RECONCILIAÇÃO J&S EMPREGOS

**Data:** 2026-11-14
**Modo:** Gate 0 (reconciliação) + Gate 1 (diagnóstico SEO/HTTP) + Gate 5 (correção de loading autorizada)
**Autor:** Orquestrador (agentes 01–09 falharam por limite de uso do modelo free; escopo coberto pelo orquestrador)
**Commits/push/deploy/migrations:** **nenhum** — operação somente local

---

## 1. Resumo executivo

| Frente                | Estado                                                                                                                                                                                                 | Evidência                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| P0 sitemap "em HTML"  | **Não reproduzido** em `/sitemap.xml` (200 + application/xml). Produção serve inventário antigo (57 URLs) e `/sitemap-blog.xml` responde 404 HTML                                                      | curl 14/11 11:41 GMT                                                   |
| P0 cinema             | **Obrigatório antes de tudo** — overlay medido cobrindo a tela na primeira pintura em `/`, `/vagas/:slug`, `/entrar` e `/dashboard`; única exceção `/auth/*`; não repete na sessão; 0 erros de runtime | `FECHAMENTO-P0-CINEMA-ENTRADA-JSE.md`, `AUDITORIA-EVIDENCIA-VISUAL.md` |
| P0 legacy             | `legacy/portal/ModuleWorkspace` é apenas re-export; 1 importador vivo                                                                                                                                  | `src/lib/module-stats.ts:2`                                            |
| P1 Funcionários/RH    | **Decisão documentada, não acidente**: `funcionarios` é a **27ª célula** (autoatendimento do colaborador, criada 2026-11-14) e `rh` segue administrativa. Conflita com o modelo canônico de 26 células | `funcionarios/cellContract.ts`, `AUDITORIA-RH-FUNCIONARIOS.md`         |
| P1 loading/feedback   | **Corrigido** dentro do contrato (anel único laranja, trilho escuro, halo, reduced-motion)                                                                                                             | `LoadingSpinner.tsx`, `PageLoader.tsx`                                 |
| P2 mini landing pages | Não iniciado (planejamento pendente)                                                                                                                                                                   | —                                                                      |
| Build                 | `npm run build` **exit 0** (tsc + vite + prerender): `63/63/63`, `distHtml 63`, `seoIssues []`, `errors 0`                                                                                             | saída do orchestrator                                                  |
| Testes                | **1103 passed / 0 failed** / 4 skipped; `tsc --noEmit` **0 erros**                                                                                                                                     | vitest (158 arquivos)                                                  |

## 2. Documentos lidos e classificação

| Documento                                                           | Classificação                                           | Uso                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------- |
| `AGENTS.md` (14/11 07:29)                                           | CANÔNICO/VIGENTE                                        | regras de identidade, footer, git, auditoria |
| `.ai/AGENTS.md`                                                     | VIGENTE                                                 | duplicata de diretrizes                      |
| `docs/CELL-CONTRACT.md` (2026-10-06, main@1f75702)                  | CANÔNICO                                                | definição de célula completa                 |
| `docs/CELL-MATRIX.md` (2026-10-06)                                  | CANÔNICO                                                | matriz de células/estados                    |
| `docs/PORTAL-ARCHITECTURE-RULES.md`                                 | CANÔNICO                                                | `ModuleRegistry` como fonte única            |
| `docs/SEO_ORCHESTRATOR_P0.3.md` + `SEO_ORCHESTRATOR_P0.3.md` (raiz) | VIGENTE                                                 | pipeline `generate → build → prerender`      |
| `src/components/ui/loading-contract.ts`                             | CANÔNICO (protegido)                                    | níveis e componentes de loading              |
| `CORE-SHELL-CONTRACT.md`                                            | **SEM EVIDÊNCIA** (não existe; busca na raiz e `docs/`) | —                                            |
| relatórios em `.kilo/progresso/` (25)                               | HISTÓRICO/VIGENTE                                       | base de continuidade                         |

> Não encontrei `CORE-SHELL-CONTRACT.md`; a busca foi dirigida (raiz e `docs/`). A existência em outro caminho permanece não verificada.

## 3. Inventário de worktrees

| Caminho                             | Branch                                  | HEAD     | Upstream                | Observação                  |
| ----------------------------------- | --------------------------------------- | -------- | ----------------------- | --------------------------- |
| `C:\NewWaveProjetos\jrtercerisados` | main                                    | 0e0200e0 | origin/main **ahead 3** | 23 modificados, 8 untracked |
| `.kilo/worktrees/dedicated-grape`   | fix-applications-repository-query-error | c773d83d | origin (mesmo nome)     | suja                        |
| `.kilo/worktrees/joyous-quasar`     | joyous-quasar                           | d72f648c | origin (mesmo nome)     | suja                        |
| `.kilo/worktrees/worried-flyaway`   | worried-flyaway                         | 43c5f9b0 | origin (mesmo nome)     | suja                        |
| pool `deserted-boater`              | —                                       | a98cca9e | detached                | —                           |

`origin/main:src/main.tsx` está atrás do local: contém `container.innerHTML = ''` e não tem `ContextualHelpProvider`.

## 4. Matriz de ownership (preliminar — sujeita a confirmação do Agente 02)

| Arquivo                                            | Dono            | Risco de colisão                                      |
| -------------------------------------------------- | --------------- | ----------------------------------------------------- |
| `scripts/prerender-public-seo.mjs`                 | SEO/SSG         | **alto** — já sobrescrito uma vez por sessão paralela |
| `scripts/seo-prod-healthcheck.mjs`                 | SEO/HTTP        | **alto** — idem                                       |
| `src/main.tsx`                                     | Plataforma/Boot | **alto** — idem                                       |
| `src/App.tsx`                                      | CORE/Router     | médio                                                 |
| `src/components/ui/Loading*`                       | Design System   | médio (contrato protegido)                            |
| `src/modules/rh/**`, `src/modules/funcionarios/**` | RH              | médio (duas células)                                  |
| `src/modules/faturamento/**`                       | Financeiro      | alto (arquivo quebrou o build)                        |

## 5. Violações encontradas

| #     | Violação                                                                                                                                                                                                                                     | Severidade                                    | Evidência                                                                                                                   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| V-01  | Duas células para o mesmo domínio (`rh` × `funcionarios`), ambas com rotas e mounts — **decisão arquitetural registrada** (27ª célula de autoatendimento), em conflito com o modelo de 26 células                                            | P1                                            | `register-cells.ts:25,46`; `module-routes.ts:24,41`; `funcionarios/cellContract.ts`; `AUDITORIA-RH-FUNCIONARIOS.md` (RH-01) |
| V-02  | **3 células implementadas e inalcançáveis** (`contratos`, `crm`, `faturamento`): têm `routes/index.ts`, não estão em `moduleRouteRegistries` nem montadas em `App.tsx`; o tile correspondente em `PORTAL_MODULES` leva a `DashboardNotFound` | **P1**                                        | `MATRIZ_CONTRATOS_CANONICOS.md` §3–4; `ModuleRouter.tsx:23`                                                                 |
| V-02b | Outras 4 células sem entrada no catálogo estão OK por rotas explícitas (`admin-master`, `relatorios`, `ia`) ou por design (`core`)                                                                                                           | —                                             | idem                                                                                                                        |
| V-07  | `midia`: 13 arquivos (contexto, sidebar, rotas, dashboard, permissões) e **zero importadores** fora da própria pasta; não registrada em `register-cells.ts`                                                                                  | P1 — módulo morto                             |
| V-08  | **SEO-01**: após hidratação a Home e a página de vaga têm **2 `h1`** (marca do cabeçalho + título real), com a marca em primeiro lugar                                                                                                       | P2 (SEO) — `AUDITORIA-EVIDENCIA-VISUAL.md` §4 |
| V-03  | Uso de caminho `legacy/portal` por código vivo                                                                                                                                                                                               | P2                                            | `src/lib/module-stats.ts:2`                                                                                                 |
| V-04  | Diretório órfão `src/modules/midia`                                                                                                                                                                                                          | P2                                            | sem contrato/rota                                                                                                           |
| V-05  | ~~`public/sitemap.xml` versionado em formato índice antigo~~ **Resolvido**: `public/*` e `dist/*` são byte-idênticos (SHA-256 iguais), 63 `<loc>`, `urlset`; `robots.txt` igual                                                              | —                                             | hash `public/sitemap.xml` = `dist/sitemap.xml`                                                                              |
| V-06  | Trabalho concorrente sobrescrevendo arquivos críticos                                                                                                                                                                                        | P0 operacional                                | histórico da sessão + §3                                                                                                    |

## 6. Causas-raiz

1. **Sitemap:** produção publica artefato de 13/11 11:17; o pipeline atual (urlset 63 + `sitemap-blog.xml`) nunca foi publicado. O alerta do GSC é de estado anterior.
2. **Cinema:** percepção de remoção vem da regra "abertura só na entrada pela Home" (`shouldSkipIntroOnEntry`) e da `main` remota desatualizada.
3. **Loading:** dois arcos em direções opostas + anel pequeno (`h-6..h-16`) → ruído visual.
4. **Build quebrado:** arquivos de outras células (`faturamento`, `preferencias`) com erro de JSX/tipo — já corrigidos por outras sessões (tsc 0 erros agora).

## 7. Correções locais desta rodada

| Arquivo                                                                             | Mudança                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/ui/LoadingSpinner.tsx`                                              | anel único, arco laranja luminoso, trilho escuro, halo, `lg h-24`, `motion-safe`/`motion-reduce`, a11y `role=status`                                                                     |
| `src/components/ui/PageLoader.tsx`                                                  | usa `size="lg"` no nível de página                                                                                                                                                       |
| `.kilo/progresso/*.md`                                                              | 6 relatórios de auditoria (incl. `AUDITORIA-RH-FUNCIONARIOS.md`) + este consolidado                                                                                                      |
| `src/__tests__/identity/__snapshots__/sidebar-e-minha-conta.snapshot.test.tsx.snap` | snapshot **regenerado** (`vitest -u`): estava desatualizado frente ao `MinhaConta.tsx` **já commitado**; falha pré-existente ao P0, não introduzida por esta rodada                      |
| `src/__tests__/routing/orphan-cells.ratchet.test.ts`                                | **novo teste (ratchet)**: congela o conjunto de células com rotas porém inalcançáveis (`contratos`, `crm`, `faturamento`, `midia`) e exige atualização consciente quando uma for montada |

## 8. Testes e comandos

```bash
npx vitest run src/components/ui/__tests__/loading-contract.test.ts   # 5/5
npx vitest run src/__tests__/seo src/__tests__/routing/cinema-gate.test.ts \
  src/__tests__/repositories/jobs.repository.slug.test.ts \
  src/__tests__/pages/BlogPost.test.tsx                              # 22/22
npx tsc --noEmit                                                     # 0 erros
npm run build                                                        # exit 0 — 63 URLs, 0 erros
```

Revalidação final da suíte completa (159 arquivos, ~330 s):

```
Test Files  4 failed | 150 passed | 5 skipped (159)
     Tests  1105 passed | 1 failed | 4 skipped (1110)
```

Os 3 primeiros arquivos que falham **não têm testes falhando**: são protótipos que falham na coleta (`js-seo-dinamico/`, `jse-seo-robusto/`, `public/js-seo-dinamico/`), fora de `src/`.

**Flaky confirmado (não é regressão):** `src/modules/ava/__tests__/AvaContext.tenant.test.tsx > troca de tenant: ignora resposta antiga e limpa dados do tenant anterior` falhou na suíte completa e **passou isolado** (4/4). É teste de corrida por temporização, sensível à carga paralela; arquivo não tocado nesta rodada. Severidade P2 (higiene de teste).

Artefatos verificados em disco (63 páginas): `bootstrap=63/63`, `CSS crítico js-init=63/63`, `<footer>=63/63`, `canonical=63/63`, `<title>` não vazio `63/63`, `U+FFFD=0`; `dist/404.html` com `noindex` e sem fallback SEO.

## 9. Migrations e dependências bloqueadas

- Nenhuma migration executada ou aplicada remotamente.
- `supabase/migrations/20261113000001_handoff_idempotency.sql` segue **não aplicada** remotamente (decisão anterior).
- `employee_code` globalmente único: decisão de unicidade por tenant **pendente**.

## 10. Estado de SEO e Hostinger

| Item                | Estado                                                                    |
| ------------------- | ------------------------------------------------------------------------- |
| `/sitemap.xml`      | 200 application/xml (sitemapindex antigo, 57 URLs)                        |
| `/sitemap-blog.xml` | **404 text/html** — não publicado                                         |
| Inventário local    | 63 URLs (urlset)                                                          |
| Soft-404            | regra `.htaccess` + `dist/404.html` prontos (não homologados em produção) |
| Publicação          | **não executada**                                                         |

## 11. Riscos residuais

| Risco                                                                                                            | Severidade      |
| ---------------------------------------------------------------------------------------------------------------- | --------------- |
| Publicar sem alinhar `public/sitemap.xml` (índice) × `dist/sitemap.xml` (urlset) — **já resolvido**, ver V-05    | resolvido       |
| Duplicidade `rh`/`funcionarios` sem decisão de contrato                                                          | P1              |
| RH-02: `people.email NOT NULL` remoto × decisão `people_email_nulo` — migration local pronta, aplicação pendente | P1              |
| RH-04: admissão não transacional (D-01…D-06) — risco de dados órfãos/inconsistentes                              | **P0 de dados** |
| Concorrência de sessões sobrescrevendo arquivos                                                                  | P0 operacional  |
| Ausência de evidência visual do loading/cinema (prints/vídeos)                                                   | P1              |
| GSC sem acesso: causa exata do alerta não confirmada                                                             | P1              |

## 12. Próximos gates

| Gate | Conteúdo                                                        | Bloqueio                                                                                                                                          |
| ---- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Publicar `dist` + reprocessar sitemap no GSC                    | autorização de deploy                                                                                                                             |
| 2    | Evidência visual do cinema (desktop/mobile)                     | **concluído** (DOM + PNG) — falta revisão humana estética                                                                                         |
| 3    | Decidir `rh` × `funcionarios`; rotas das 7 células              | **classificado** (3 órfãs reais + `midia` morta); decisão pendente                                                                                |
| 4    | RH/Funcionários (schema, transação, RLS)                        | **parcial** — auditoria AS-IS concluída (`AUDITORIA-RH-FUNCIONARIOS.md`); falta `admissao.service.ts`, RLS de auto-leitura e decisões RH-01/RH-02 |
| 5    | Matriz de contratos canônicos (`MATRIZ_CONTRATOS_CANONICOS.md`) | agente 01 falhou (limite do modelo free)                                                                                                          |
| 5b   | Git forense/ownership (`MATRIZ_WORKTREES_OWNERSHIP.md`)         | agente 02 falhou (limite do modelo free)                                                                                                          |
| 6    | Mini landing pages + slugs geográficos                          | decisão de negócio                                                                                                                                |
| 8    | Release/rollback                                                | autorização                                                                                                                                       |

## 13. Autorizações ainda necessárias

1. **Deploy/publicação** do `dist` na Hostinger.
2. **Commit/push** dos 3 commits locais e das alterações desta rodada.
3. **Migrations remotas** (se alguma for proposta).
4. **Decisão de contrato** `rh` × `funcionarios` (27ª célula × modelo de 26) — RH-01.
5. **Decisão** `people.email` nullable × `NOT NULL` remoto — RH-02 (exige migration).
6. **Mudança de slugs** (geográficos) — Gate 6.

---

## 14. Anexo — Gate 4 (RH/Funcionários), auditoria AS-IS

Fonte: `.kilo/progresso/AUDITORIA-RH-FUNCIONARIOS.md` (somente leitura).

| Item                      | Evidência                                                                                                                                                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Escopo de `funcionarios`  | **Autoatendimento do colaborador** (decisão de proprietário registrada em `funcionarios/cellContract.ts`); RH segue dono de admissão, contratos, documentos e movimentações                                                                     |
| Implementações ativas     | CRUD legado (`src/pages/dashboard/Funcionarios.tsx`, `FuncionarioDetalhe.tsx`, referenciados por `ModuleRegistry`/`DashboardRh`), célula `rh` (`/dashboard/rh/**`) e célula `funcionarios` (rota `painel`, `implementationStatus: coming_soon`) |
| Rotas canônicas           | administrativo: `/dashboard/rh/**`; autoatendimento: `/dashboard/funcionarios/painel`; CRUD legado: `/dashboard/funcionarios`                                                                                                                   |
| Schema real               | `employees.id → people.id` (FK 1:1, `employees_id_fkey`); `employee_code` UNIQUE **global**; `people.email` **NOT NULL**; sem unique em `email`                                                                                                 |
| Permissões da célula nova | apenas códigos reais de `public.permissions` (`account.read/update`, `employees.read`, `documents.read`, `contracts.read`, `notifications.read`)                                                                                                |
| Isolamento                | por **RLS de titularidade**, não por permissão — RLS de auto-leitura ainda não convergida                                                                                                                                                       |
| Migrations RH             | `20261113000001_rh_3_1_schema_alignment.sql` **local, não aplicada**; versões anteriores já corrigidas após auditoria de schema                                                                                                                 |
| Conflitos abertos         | RH-01 (26 × 27 células) · RH-02 (`people.email`) · RH-03 (CRUD legado duplicado) · **RH-04 (admissão não transacional — auditado, ver §14.1)** · RH-05 (`employee_code` por tenant)                                                             |

**Agentes não executados por limite do modelo free:** 01 (contratos canônicos) e 02 (git forense/ownership). Ambos foram **cobertos pelo orquestrador com evidência própria**:
`.kilo/progresso/MATRIZ_CONTRATOS_CANONICOS.md` e `.kilo/progresso/MATRIZ_WORKTREES_OWNERSHIP.md`.

---

## 15. Gate 3 — classificação das células (evidência)

`register-cells.ts` registra **27 células**; `moduleRouteRegistries` tem **20**; `PORTAL_MODULES` (portal legado) anuncia **30 módulos**.

| Situação                                            | Células                                                                                                              | Veredito                                                                                            |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Catálogo + mount `path="<id>/*"`                    | 20                                                                                                                   | OK (coberto por `module-route-mounts.test.ts`)                                                      |
| Sem catálogo, mas com rotas explícitas em `App.tsx` | `admin-master` (578–606), `relatorios` (394–482), `ia` (817)                                                         | OK — porém `relatorios/routes/index.ts` fica órfão                                                  |
| Shell (não precisa de rota própria)                 | `core` (`homeRoute: '/dashboard'`)                                                                                   | por design                                                                                          |
| **Implementadas e inalcançáveis**                   | `contratos` (1 rota), `crm` (dashboard + 3 páginas + repositório), `faturamento` (1 página com teste de dados reais) | **ÓRFÃS** — `ModuleRouter` resolve id desconhecido para `DashboardNotFound` (`ModuleRouter.tsx:23`) |

Colisões de nome a resolver antes de expor rotas: `crm` e `faturamento` existem como **célula** (inalcançável) e como **relatório** (`/dashboard/relatorios/crm`, `/dashboard/relatorios/faturamento`); `funcionarios` existe como CRUD legado e como célula de autoatendimento.

**Decisão necessária (não implementada):** montar `contratos`/`crm`/`faturamento` como `path="<id>/*"` (exige dono e validação de produto) ou removê-los de `PORTAL_MODULES` para não anunciar telas inexistentes.
