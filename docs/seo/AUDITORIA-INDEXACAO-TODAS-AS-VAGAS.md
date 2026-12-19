# Auditoria de Indexação — Todas as Vagas (`/vagas/:slug`)

**Projeto:** J&S Empregos LTDA (`jsempregos.com.br`, tenant `js-empregos`)  
**Data da auditoria (local):** 2026-11-13  
**Modo:** somente leitura (inspeção de código, artefatos versionados/local e relatórios existentes). **Sem criação de páginas HTML, sem `build`/prerender/`seo:generate`, sem deploy, sem alterações no Supabase remoto.**  
**Ferramentas/agentes usados:** inspeção direta + `node scripts/seo-orchestrator.mjs --audit` (leitura/relatórios) + subagentes de auditoria (Technical SEO, canonical/roteamento, JobPosting/paridade de dados, inventário de testes).

> **Escopo:** validar se a arquitetura React + SSG/prerender existente consegue entregar **uma URL = um HTML individual indexável** por vaga publicada elegível, sem duplicar rotas/componentes e sem páginas HTML manuais.

---

## 1. Resumo executivo

| Item                                                                             | Evidência                                                                                                                                                                                 | Status                                  |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Vagas elegíveis no inventário SEO local (último snapshot)                        | `scripts/.seo-generate-last.json`: `jobs: 19`, `urlsUnique: 63`                                                                                                                           | **OK (local/snapshot)**                 |
| URLs de vagas no sitemap público local                                           | `public/sitemap-vagas.xml`: **19** `<url>` (`/vagas/<slug>`, sem barra final, `lastmod` 2026-10-07)                                                                                       | **OK (local)**                          |
| Consistência elegíveis × sitemap × prerender (último prerender report)           | `scripts/.prerender-report.json` (2026-11-13T14:36:41Z): `jobs 19, total 63`, `eligibleA=sitemapB=prerenderedC=63`, divergências vazias, `seoIssues=[]`, obrigatórias presentes           | **OK (última execução registrada)**     |
| Auditoria do orquestrador (somente leitura, executada nesta sessão)              | `node scripts/seo-orchestrator.mjs --audit` → `ok:true`, `coverage {sitemapUnique:63, prerenderTotal:63, distHtml:63}`, `warnings:1` (homologação HTTP/Hostinger/navegador real pendente) | **OK (artefatos locais atuais)**        |
| HTMLs de vagas presentes em `dist/` (observado, não gerado nesta sessão)         | `dist/vagas/` contém **19** diretórios de slug (ex.: `consultor-de-vendas-hibrido`, `auxiliar-de-producao-oportunidade-1`, `desenvolvedor-react` etc.). `dist/index.html` presente.       | **Presente localmente (pré-existente)** |
| Produção Hostinger (HTTP real por URL, MIME, redirect, canonical servido)        | Não validado nesta sessão (sem acesso HTTP externo confiável/execução em produção somente leitura aqui)                                                                                   | **PENDENTE homologação em produção**    |
| Google Search Console (descoberta/rastreio/indexação/resultado avançado por URL) | Não inspecionado via GSC nesta sessão                                                                                                                                                     | **PENDENTE validação no GSC**           |

**Conclusão:** o pipeline e os contratos React/SSG para vagas individuais existem e os inventários/relatórios locais estão consistentes para **19 vagas**. O problema relatado (“apenas 1 vaga aparecendo”) **não pode ser confirmado nem descartado em produção** sem testes HTTP por URL na Hostinger e inspeção URL a URL no Search Console. Há riscos concretos de entrega/canonicalização e de paridade runtime×prerender que devem ser tratados antes de declarar o gate aprovado.

---

## 2. Inventário real (evidência)

### 2.1 Sitemap de vagas (`public/sitemap-vagas.xml`)

- **19 URLs** (todas `https://jsempregos.com.br/vagas/<slug>` sem barra final, `lastmod` 2026-10-07):
  - `/vagas/auxiliar-de-producao-oportunidade-3`
  - `/vagas/consultor-de-vendas-hibrido`
  - `/vagas/assistente-administrativo-remoto`
  - `/vagas/auxiliar-de-producao-oportunidade-2`
  - `/vagas/analista-de-sistemas-sr`
  - `/vagas/analista-de-rh`
  - `/vagas/desenvolvedor-react`
  - `/vagas/auxiliar-de-producao-oportunidade-1`
  - `/vagas/auxiliar-de-expedicao`
  - `/vagas/auxiliar-administrativo`
  - `/vagas/lider-de-producao`
  - `/vagas/assistente-de-compras`
  - `/vagas/mecanico-industrial`
  - `/vagas/eletricista-de-instalacao`
  - `/vagas/auxiliar-de-marcenaria`
  - `/vagas/auxiliar-de-limpeza`
  - `/vagas/pintor-i`
  - `/vagas/ajudante-geral`
  - `/vagas/analista-rh-folha-de-pagamento`

### 2.2 Outros artefatos de inventário

- `public/sitemap-servicos.xml`: **20** URLs.
- `scripts/.seo-generate-last.json`: `pages 18, jobs 19, services 20, blogLocal 6, blogRemote 0, regional 0, urlsUnique 63`, sem warnings/issues.
- `scripts/.prerender-report.json`: `jobs 19, total 63`, obrigatórias `true`, cross-check 63/63/63 sem divergências.
- `scripts/.seo-orchestrator-report.json` (build anterior, 2026-11-13T14:24:32Z): `coverage {sitemapUnique:57, prerenderTotal:57, distHtml:57}` — contagem menor que o snapshot mais recente (63), indicando execuções/snapshots em momentos distintos (ex.: inclusão de blog no consolidado). **Requer reconciliação na próxima execução autorizada do pipeline.**
- **Observação do usuário (a confirmar com dado real):** menção a “29 serviços” vs 20 na view/sitemap pública — divergência de contagem não resolvida nesta auditoria (possíveis serviços fora da view/status/tenant/categoria ou apenas em mock/histórico; exige auditoria somente leitura no Supabase).

### 2.3 Dist local (pré-existente, não gerado nesta sessão)

- `dist/vagas/` com **19** diretórios: `ajudante-geral`, `analista-de-rh`, `analista-de-sistemas-sr`, `analista-rh-folha-de-pagamento`, `assistente-administrativo-remoto`, `assistente-de-compras`, `auxiliar-administrativo`, `auxiliar-de-expedicao`, `auxiliar-de-limpeza`, `auxiliar-de-marcenaria`, `auxiliar-de-producao-oportunidade-1`, `auxiliar-de-producao-oportunidade-2`, `auxiliar-de-producao-oportunidade-3`, `consultor-de-vendas-hibrido`, `desenvolvedor-react`, `eletricista-de-instalacao`, `lider-de-producao`, `mecanico-industrial`, `pintor-i`.
- **Conteúdo interno de cada HTML não reinspecionado arquivo a arquivo nesta sessão**; a última execução registrada validou cobertura/marcadores conforme `scripts/.prerender-report.json` e o `seo:audit` atual reporta `distHtml:63`.

---

## 3. Arquitetura e contratos verificados (não duplicar)

- **Rotas React canônicas:** `src/App.tsx` — `/vagas` → `Vagas`, `/vagas/:slug` → `VagaDetalhe`; `/servicos` → `PublicServicos`, `/servicos/:slug` → `ServicoDetalhe` (linhas ~886-900). Um único template por tipo de detalhe (parametrizado por slug). **Não criar TSX/HTML manual por vaga.**
- **Prerender/SSG:** `scripts/prerender-public-seo.mjs`
  - Carrega registry (`src/seo/public-seo-registry.json`, tenant `js-empregos`), busca `jobs` publicados do tenant (com `slug` não nulo) e `public_services_v1`; filtra elegibilidade de vagas por slug válido e **não expirada** (`!expires_at || expires_at > now`).
  - Gera `dist/<rota>/index.html` por entrada, injeta `<title>`, description, robots `index,follow`, canonical, OG/Twitter, JSON-LD (`@graph`), H1/conteúdo, marcador `data-prerendered="true"`, bootstrap anti-FOUC.
  - Regera sitemaps/robots consistentes com o inventário em `public/` e `dist/`; grava `scripts/.prerender-report.json` e falha em inconsistências críticas.
- **SEO runtime (SPA):** `src/components/ui/SEO.tsx` monta canonical como `APP_CONFIG.url + pathname` **sem barra final** (normaliza), define metas e injeta JSON-LD runtime; `VagaDetalhe.tsx` fornece `jobPosting` com dados da vaga carregada.
- **Boot:** `src/main.tsx` usa `createRoot(...).render(...)` (**substituição, não hidratação**); sinaliza mount e controla fallback de resiliência do conteúdo prerenderizado. `docs/SEO_ORCHESTRATOR_P0.3.md` exige homologação real em navegador/Hostinger (pós-mount, com/sem JS, sem flash).
- **Roteamento/entrega estática:** `public/.htaccess` serve arquivo/diretório existente, retorna 404 para estáticos ausentes, força 404 real para `^(vagas|servicos|blog)/.+$` sem arquivo físico e só então fallback SPA. `_redirects` é formato Netlify (inerte em Apache/Hostinger típico).

---

## 4. Achados e riscos (priorizados)

### 4.1 Entrega em produção — **P0 (não comprovado)**

- **Risco:** `dist/vagas/<slug>/index.html` não implantado na Hostinger ou não servido como arquivo estático; crawler pode receber SPA genérica/soft content inadequado ou 404 conforme configuração real.
- **Evidência local:** HTMLs existem em `dist/vagas` (19) e `seo:audit` local ok; **sem teste HTTP externo nesta sessão**.
- **Ação:** validar em produção, URL a URL, status/MIME/redirect/corpo/canonical servido (ver checklist §6).

### 4.2 Canonical/barra final/duplicidade de URL — **P0**

- **Convenção gerada:** prerender, sitemaps e SEO runtime usam URL **sem barra final** (`normalizeLoc/absUrl` e canonical em `scripts/prerender-public-seo.mjs`; `src/components/ui/SEO.tsx`).
- **Comportamento Apache provável com `dist/vagas/<slug>/index.html` existente:** diretório `/vagas/<slug>/` casa `-d` e pode ser servido em **200** (mod_dir) para a variante **com barra**, sem redirect 301 para a forma canônica sem barra → **mesmo conteúdo em duas URLs** (duplicidade/canonicalização fraca). Slug inexistente tende a 404 pela regra específica.
- **Arquivos:** `public/.htaccess` (sem regra de normalização de barra final), `scripts/prerender-public-seo.mjs`, `src/components/ui/SEO.tsx`.
- **Correção local recomendada (a aplicar sob autorização de alteração):** adicionar redirect 301 de trailing slash para forma sem barra (respeitando arquivos/dirs reais e a regra de 404 para detalhes inexistentes) e/ou ajustar `DirectorySlash` conforme ambiente Hostinger, garantindo alinhamento sitemap/canonical/URL final.

### 4.3 Google: sitemap ≠ indexação ≠ resultado avançado — **P1 (processo)**

- 19 URLs no sitemap declaram elegibilidade; “Inspeção de URL” no GSC por página mostra rastreio, canonical escolhido, indexação e motivos de exclusão. `JobPosting` válido em 1 URL não implica elegibilidade/validação das demais.

### 4.4 Paridade runtime × prerender/eligibilidade (vagas) — **P1/P2**

- **Elegibilidade/prerender:** filtra `status=published`, tenant, slug válido, **não expirado** (`scripts/prerender-public-seo.mjs`).
- **Runtime (`jobsRepository`/hooks):** `getBySlug` público (`publishedOnly`) filtra `status='published'` mas **não filtra `expires_at`** e, quando `tenantId` é vazio (`usePublicJobs*` chama com `''`), **não aplica filtro explícito de tenant** na query (depende de RLS/dados) — risco de servir vaga expirada ou colisão/escopo inadequado vs inventário canônico. `expires_at` é descartado no mapeamento (`useJobs.ts`: `expiresAt: undefined`) → `validThrough` não é emitido no JSON-LD runtime mesmo quando existe.
- **Schema/JobPosting:** `src/utils/schema.ts` (`buildJobPostingSchema`) usa fallback `hiringOrganization.name = 'Confidencial'` quando não há nome real — **em conflito com a regra de não inventar dados/marcação enganosa**; prerender emite `hiringOrganization` apenas com nome real. Prerender/runtime podem divergir em campos opcionais (ex.: salário/benefícios/qualificações/responsabilidades) conforme dados disponíveis.
- **Datas em JSON-LD do prerender:** `datePosted`/`validThrough` podem ser emitidos como timestamp completo; preferível normalizar para formato esperado quando aplicável (sem inventar).

### 4.5 Boot/substituição do DOM (não hidratação) — **P2 (homologação)**

- `createRoot` substitui `#root`; conteúdo prerenderizado é fallback/SEO inicial. Exige verificação pós-mount de que H1/canonical/JSON-LD/metadados permanecem corretos e que não há regressão visual/flash (especialmente sem JS e com JS lento).

### 4.6 Serviços/listagem — **informativo (fora do foco principal, mas relevante)**

- `/servicos` cai em mock quando DB vazio/erro em alguns caminhos (`usePublicServices`); detalhe também tem fallback mock. Sitemaps/prerender usam fontes públicas reais (não mock). Contagem “29 serviços” mencionada requer reconciliação de dados (somente leitura).

### 4.7 Higiene do repositório — **risco operacional**

- Worktree com muitas alterações locais pré-existentes; arquivos-chave de SEO/rotas/boot/páginas estão modificados (`public/.htaccess`, `public/sitemap.xml`, `public/robots.txt`, `src/App.tsx`, `src/main.tsx`, `src/pages/VagaDetalhe.tsx`, `src/pages/Vagas.tsx`, `src/hooks/useJobs.ts`, `src/modules/recrutamento/repositories/jobs.repository.ts`, `src/components/ui/SEO.tsx` etc.). **Não confundir com esta auditoria;** qualquer correção deve ser cirúrgica e revisável.

---

## 5. O que **não** foi possível afirmar

- Quais das 19 URLs retornam 200/HTML correto/MIME/canonical final na Hostinger **hoje**.
- Se há redirect automático com barra final em produção e sua interação com canonical/sitemap.
- Motivos de exclusão/indexação no GSC por URL.
- Estado real e contagem exata de vagas elegíveis no Supabase remoto nesta execução (consulta remota somente leitura não realizada aqui).
- Paridade DOM pós-montagem em navegador real para cada vaga.

---

## 6. Checklist de homologação (produção somente leitura + local autorizado)

### 6.1 Por URL de vaga (todas as 19 do `sitemap-vagas.xml`, mínimo: Auxiliar de Produção oportunidade 1, Consultor de Vendas Híbrido, Desenvolvedor React)

- [ ] `GET /vagas/<slug>` → **HTTP 200**, `Content-Type: text/html`
- [ ] `GET /vagas/<slug>/` (com barra) → comportamento definido e alinhado ao canonical (ideal: **301** para sem barra) sem duplicar conteúdo indexável
- [ ] HTML inicial contém: `<title>` único da vaga, `<meta name="description">`, `<link rel="canonical">` correto, `<meta name="robots" content="index,follow">`, `<h1>` do cargo, descrição/conteúdo real, JSON-LD `JobPosting` válido (sem dados inventados)
- [ ] Sem `noindex`, sem HTML genérico idêntico ao da Home/listagem para todas as vagas
- [ ] DOM pós-JS mantém H1/canonical/JSON-LD coerentes
- [ ] `GET /vagas/slug-inexistente-teste` → **404 real** (não 200/soft-404)
- [ ] `sitemap-vagas.xml` e `robots.txt` com MIME correto

### 6.2 Sitemaps/cobertura

- [ ] Cada vaga indexável publicada tem entrada em `sitemap-vagas.xml` e HTML correspondente
- [ ] `sitemap.xml`/índice coerente com sitemaps de categoria
- [ ] URL no sitemap = canonical = URL final servida

### 6.3 Search Console (por URL de vaga)

- [ ] **Inspeção de URL** → “Testar URL publicada”: rastreio permitido, canonical do Google, HTML renderizado com conteúdo da vaga
- [ ] Relatório de páginas/resultado avançado (JobPosting): sem erros críticos; avisos opcionais (ex.: `validThrough`, `baseSalary`) apenas quando dado real inexistente — não inventar

---

## 7. Validações automatizadas existentes (inventário)

### Podem rodar sem gerar HTML em `dist` (read-only/estáticos conforme estado atual)

- `npm run typecheck`
- `npm run test:run` (Vitest; não cobre HTML prerenderizado de `dist` por vaga de forma completa)
- `node --test jse-seo-robusto/tests/seo.test.mjs` (funções/contratos em `seo-core.mjs`, se aplicável)
- `npm run seo:audit` — **executado nesta sessão: OK** (usa artefatos/relatórios existentes)
- `npm run seo:validate` — lê `public/` + `dist/` + relatórios (não gera; requer `dist`/relatórios coerentes)

### Geram/atualizam artefatos (HTML em `dist/` e/ou XML em `public/`)

- `npm run seo:generate` → grava sitemaps/robots em `public/`
- `npm run build` / `node scripts/seo-orchestrator.mjs --build` → `build:app` + prerender **gera `dist/**/index.html` e sitemaps**
- **Não executados nesta auditoria por restrição explícita.**

### Produção/ambiente real

- `npm run seo:healthcheck` — HTTP contra origem (somente leitura remota), requer ambiente/origem acessível
- Playwright/E2E — requer servidor e ambiente; não há cobertura E2E completa “todas as vagas” hoje

**Lacunas conhecidas:** ausência de teste automatizado que enumere **todas** as vagas do sitemap/inventário e valide HTML/canonical/JobPosting por slug em `dist` e resposta HTTP 200/404 em produção dentro do gate; CI (`.github/workflows/ci-dashboard.yml`) não executa `seo:audit|validate|healthcheck` dedicados.

---

## 8. Próximos passos recomendados (ordem segura)

1. **Congelar/analisar worktree:** separar mudanças SEO relevantes das alterações concorrentes antes de qualquer correção.
2. **Corrigir paridade/canonical (código local, sob autorização):** normalização de barra final em `.htaccess` alinhada ao canonical sem barra; revisar `jobsRepository`/hooks para respeitar elegibilidade (expiração) e escopo de tenant consistente com o inventário público; ajustar `buildJobPostingSchema` para não emitir organização inventada; propagar `expires_at/validThrough` real quando existir.
3. **Executar pipeline em ambiente controlado (quando autorizado a gerar artefatos):** `seo:audit` → `build` (orchestrator) → validar `dist/vagas/*/index.html` (19) e sitemaps; depois `seo:validate`.
4. **Homologar Hostinger (somente leitura):** checklist §6 por URL.
5. **Search Console:** submeter/confirmar sitemap e inspecionar cada URL de vaga; só solicitar reindexação após HTML/HTTP corretos.
6. **Não declarar indexação** apenas por build/testes locais verdes.

---

## 9. Registro de conformidade desta auditoria

- **Criado:** `docs/seo/AUDITORIA-INDEXACAO-TODAS-AS-VAGAS.md`
- **Não criado/alterado:** páginas HTML, `dist/` (geração), deploy, banco remoto, migrations
- **Comandos de geração de HTML executados:** nenhum (`seo:audit` executado; `build`/`seo:generate`/prerender não executados)

---

## Adendo de canonicalização — 2026-12-18

Este adendo supersede somente a recomendação da seção 4.2 de canonicalizar sem barra. A verificação HTTP atual da Hostinger confirma `301` da variante sem barra para a variante com barra, e `200` na versão com barra. As rotas de Vagas permanecem no sitemap e no HTML prerender com barra final; a publicação ainda precisa alinhar `canonical`, `og:url`, JSON-LD, links internos e sitemap. A auditoria geral corrente está em [CMS-SEO-RECONCILIATION-20261218.md](../CMS-SEO-RECONCILIATION-20261218.md). Nenhum arquivo-fonte, slug, conteúdo, imagem ou layout de Vagas foi alterado; o rebuild ficou local e não houve deploy.
