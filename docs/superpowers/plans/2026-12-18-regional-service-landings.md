# Landing pages regionais de serviços — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transformar a seção regional de Sobre em vitrine comercial responsiva e evoluir o template regional de serviços com dados verdadeiros, mantendo paridade entre React, SEO Master e prerender.

**Architecture:** Reutilizar views, hooks, repos, rota e SEO engine existentes. `/sobre` apresenta banner e cards, mas mantém filtros/contadores de município; seus CTAs levam às landing pages independentemente do `noindex`. O template React compõe serviço, área, serviços correlatos e vagas; gerador/prerender aplicam os mesmos fatos e a mesma elegibilidade.

**Tech Stack:** React, TypeScript, Tailwind, React Router, hooks/repositories Supabase já existentes, Vitest, Vite, scripts Node de sitemap e prerender.

**Spec:** `docs/superpowers/specs/2026-12-18-regional-service-landings-design.md`; contratos de contexto: `docs/SEO_REGIONAL_PIPELINE.md`, `docs/SERVICE_AREAS_CONTRACT.md` e `docs/CMS-SEO-RECONCILIATION-20261218.md`.

## Global Constraints

- Manter exatamente o nome `J&S Empregos LTDA` e não alterar o footer público nem administrativo.
- Não alterar Supabase, schema, views, RLS, regras de negócio, seeds ou migrations.
- Consumir exclusivamente associações e serviços publicados existentes e vagas públicas reais; não gerar conteúdo fictício.
- Preservar filtros, contadores, estados e CTAs da seção regional de `/sobre`.
- Derivar estatísticas agregadas de catálogo, relações publicadas e vagas válidas; nunca hardcodear `20`, `3` ou `20`.
- Links comerciais para landing regional não podem ser removidos por status `noindex`; elegibilidade só governa sitemap/manifest/CSV orgânicos.
- CTAs de orçamento recebem município e serviço como valores iniciais opcionais; não alterar validação nem transporte do formulário.
- Imagens de vaga usam `resolveVacancyMedia`/`editorialJobImagePurpose` e `canonicalizePublicJobSlug` do módulo Vagas sem editar arquivos protegidos; imagem de serviço usa o mapa canônico existente.
- Manter canonical com barra final e preservar `Service`, `areaServed` e `BreadcrumbList`.
- Não editar arquivos direta ou indiretamente responsáveis pelas rotas públicas `/vagas` e `/vagas/:slug`.
- Reutilizar mídia autorizada do serviço e os componentes/resolvers existentes; não substituir assets.
- Sem push, deploy, release ou alteração em GitHub; qualquer commit local depende de diff staged limitado e revisável.

## Review Focus

1. Município com acentos/UF divergente: comparação regional mantém a semântica atual e slugs com barra final.
2. Município sem vagas: cobertura comercial continua visível, contador é zero e o estado vazio não vira erro.
3. Município sem serviços: grid de serviços tem estado vazio; vagas reais ainda podem aparecer, sem inferir cobertura.
4. Associação `noindex`: link permanece clicável; a URL fica fora dos artefatos orgânicos.
5. Conteúdo parcialmente copiado: texto-base não reprova sozinho quando há outros serviços regionais ou vagas reais adicionais.
6. Município/serviço atualiza em formulário: campos existentes são preenchidos sem relaxar schema, validação ou saída WhatsApp.
7. Conteúdo vindo do CMS com caracteres HTML/JSON sensíveis: escapar no prerender e JSON-LD para evitar XSS.
8. Falha/ausência da view: erro/noindex explícito, sem inventar cobertura, imagens ou coordenadas.

---

### Task 1: Elegibilidade editorial baseada em fatos regionais

**Files:**

- Modify: `src/utils/regional-editorial.mjs`
- Modify: `src/utils/regional-editorial.ts`
- Modify: `src/utils/regional-editorial.d.mts`
- Test: `src/utils/regional-editorial.test.ts`
- Test: `src/__tests__/seo/regional-seo-pipeline.test.ts`

**Interfaces:**

- `evaluateRegionalEditorialContent(area, service, context)` e `isRegionalEditorialIndexable(area, service, context)` recebem `context.relatedServiceIds` e `context.publishedJobIds`, provenientes somente da associação publicada de mesmo município/UF e das vagas públicas válidas.
- O gate exige descrição publicada e ao menos um fato regional adicional: outro serviço publicado associado ou vaga real publicada na localidade. Reuso parcial/integral da descrição-base não é, por si só, uma reprovação; ausência de contexto factual mantém `noindex`.

- [x] **Step 1: Escrever testes RED** para: descrição copiada com outro serviço regional real elegível; descrição copiada sem fatos adicionais não elegível; descrição exclusiva sem associação publicada não elegível.
- [x] **Step 2: Rodar os testes do helper e confirmar falha pelo gate atual.**
- [x] **Step 3: Implementar o novo contexto opcional no helper e nos tipos compartilhados.**
- [x] **Step 4: Atualizar os testes do gerador para passar o agrupamento de serviços por cidade/UF e as vagas publicadas por cidade/UF.**
- [x] **Step 5: Rodar os testes focados e verificar deduplicação por `service_id` e por URL canônica.**

### Task 2: Vitrine comercial regional em `/sobre`

**Files:**

- Modify: `src/pages/Sobre.tsx` (layout e cards; preservar regras dos hooks/filtros)
- Test: `src/pages/Sobre.regional.test.tsx`

**Interfaces:**

- Consumir `usePublicServiceAreas`, `usePublicServices`, `usePublicJobs`, `isPubliclyExpired`, `resolveVacancyMedia`, `editorialJobImagePurpose`, `canonicalizePublicJobSlug`, `resolveServiceCover`, `SafeImage` e `SERVICE_IMAGES.facilities` existentes.
- Contadores: `municipalities.length`; quantidade distinta de município/UF com vínculos publicados; vagas publicadas não expiradas.
- Cards: um por serviço publicado na localidade, com destino de landing gerado por `generateServiceRegionalSlug` + `normalizeHtmlPath`; endereço Maps somente quando `isHeadquarters`.

- [x] **Step 1: Escrever/estender testes RED para banner Facilities original, contadores derivados por fixtures, cards com imagem e link regional, contadores por município, estados sem serviço/vaga, endereço só na sede e imagem de vaga somente quando aprovada.**
- [x] **Step 2: Rodar `Sobre.regional.test.tsx` e confirmar as falhas esperadas antes de alterar markup.**
- [x] **Step 3: Implementar banner horizontal e grids responsivos para resumo, serviços e oportunidades, mantendo os filtros/handlers atuais.**
- [x] **Step 4: Confirmar que CTAs comerciais geram URL regional canônica mesmo para associações `noindex`, sem depender do sitemap.**
- [x] **Step 5: Rodar testes focados e revisar que valores das fixtures não viraram dados fixos em produção.**
- [x] **Step 6: Regressão de seleção regional: trocar de Poá para um município sem cobertura e voltar deve restaurar os seis cards visíveis mesmo após a animação de seção ter sido executada.**
- [x] **Step 7: Adicionar links contextuais do texto institucional para os slugs reais de serviço e a listagem `/vagas/`, mantendo a canonicalização com barra final.**
- [x] **Step 8: Ampliar somente o limite do container da vitrine regional para `max-w-screen-2xl`; preservar tokens, imagens, cards, filtros e CTAs existentes.**

### Task 3: Landing regional premium e formulário contextual

**Files:**

- Modify: `src/pages/ServicoRegional.tsx`
- Create: `src/pages/ServicoRegional.test.tsx`
- Modify: `src/components/forms/ServiceRequestForm.tsx` (props iniciais opcionais)
- Create: `src/components/forms/ServiceRequestForm.regional.test.tsx`

**Interfaces:**

- Consumir `usePublicServiceBySlug`, `serviceAreasRepository.findPublicCoverage`, `usePublicJobs`, `isPubliclyExpired`, `resolveServiceCover`, `resolveServiceBanner`, `resolveVacancyMedia`, `editorialJobImagePurpose`, `SafeImage` e a elegibilidade da Task 1.
- `ServiceRequestForm` aceita `serviceSlug?: string`, `serviceLabel?: string`, `initialCity?: string`; defaults não mudam validação, `buildServiceRequestMessage` ou abertura explícita do WhatsApp.

- [x] **Step 1: Escrever testes RED para hero/meta/canonical, imagem/benefícios, correlatos, vagas/estados vazios, FAQ de fatos reais, CTA contextual, link para serviço completo e formulário com cidade/serviço pré-preenchidos.**
- [x] **Step 2: Rodar os testes novos e verificar falhas pela ausência de contexto regional/form prefill.**
- [x] **Step 3: Implementar template único e responsivo; `areaServed` continua vindo do município publicado.**
- [x] **Step 4: Estender props iniciais do formulário sem alterar schema, sanitização, envio ou confirmação existentes; incluir opção dinâmica somente quando vier de serviço publicado real.**
- [x] **Step 5: Confirmar que `noindex` não altera links comerciais e que erro/ausência de dados não produz cards ou perguntas fictícias.**
- [x] **Step 6: Rodar os testes focados da página, formulário e navegação regional.**

### Task 4: Paridade do SEO Master e prerender

**Files:**

- Modify: `scripts/generate-seo-files.mjs`
- Modify: `scripts/prerender-public-seo.mjs`
- Test: `src/__tests__/seo/regional-seo-pipeline.test.ts`
- Test: `scripts/prerender-public-seo.test.mjs`

**Interfaces:**

- `buildRegionalItems(services, areas, jobs)` e `buildRegionalServiceEntry(service, area, regionalContext)` agrupam apenas relações/vagas reais por cidade/UF e chamam o mesmo gate da Task 1.
- Entrada prerenderizada regional retém município, UF, rota da página principal, serviços correlatos, vagas, mídia e descrição aprovada necessários para HTML e schema.

- [x] **Step 1: Escrever testes RED para `Service.areaServed`, breadcrumb com página principal, metadados/og:image contextualizados e HTML de correlatos, vagas, FAQ e estados vazios.**
- [x] **Step 2: Rodar os testes RED e confirmar falhas no corpo/schema regional existente.**
- [x] **Step 3: Implementar os dados regionais na geração de entries e no prerender sem criar motor paralelo.**
- [x] **Step 4: Confirmar que sitemap index, sitemap regional, manifest/CSV e HTML contêm o mesmo conjunto canônico e não duplicado; URL de página HTML termina em `/`.**
- [x] **Step 5: Rodar testes de prerender, SEO regional, JSON-LD seguro e paridade de URLs.**

### Task 5: Documentar e validar localmente

**Files:**

- Modify: `docs/SEO_REGIONAL_PIPELINE.md`
- Modify: `docs/SERVICE_AREAS_CONTRACT.md`
- Modify: `docs/CMS-SEO-RECONCILIATION-20261218.md` (adendo local, sem reescrever histórico)

- [x] **Step 1: Registrar que o gate usa fatos complementares verificáveis e que cobertura comercial não significa vaga nem filial.**
- [x] **Step 2: Rodar testes focados, `npm run build:app` e `npm run seo:validate`; rodar `npm run build` somente se as variáveis já existentes permitirem leituras públicas, sem qualquer escrita remota.**
- [x] **Step 3: Validar HTTP local em desktop/tablet/mobile, clique dos CTAs, carregamento/hidratação e canonical, JSON-LD, Open Graph, imagens e conteúdo prerenderizado para Poá, Ferraz de Vasconcelos e Arujá.**
- [x] **Step 4: Conferir `git diff --check`, arquivos staged e caminhos protegidos antes de qualquer commit local; não fazer push/deploy.**
