# Regional Enterprise Premium Implementation Plan

> Use superpowers:executing-plans task-by-task. Steps use checkbox syntax.

**Goal:** Finalizar acabamento premium de /servicos/:slug/:municipio-uf/ e links contextuais de Missão/Visão usando dados e componentes existentes.

**Architecture:** Compartilhar o shell do hero canônico, estender o ServiceCard existente para destinos regionais e renderizar vagas reais com o VacancyCard existente via mapper. Form, consultas, gate editorial e SEO seguem as fontes atuais.

**Tech Stack:** React, TypeScript, Tailwind v4, Framer Motion, React Router, hooks/repositories Supabase existentes, Vitest, Vite.

**Spec:** docs/superpowers/specs/2026-12-19-regional-enterprise-premium-design.md

## Global Constraints

- Manter a marca J&S Empregos LTDA e o texto de Missão/Visão do proprietário.
- Usar tokens semânticos runtime; não trocar tema global.
- Usar somente serviços, vínculos regionais e vagas publicados/válidos. Sem mock em produção.
- Preservar canonical/trailing slash, elegibilidade SEO, sitemap, CSV, JSON-LD e prerender existentes.
- Sem escrita/migration remota, seed, deploy ou mudança RLS.
- Commit direto em main, um escritor Git por vez. Push só após auditoria de segredos e reconciliação do remoto.

## Review Focus

- Missão/Visão continuam textualmente idênticas; links poucos, canônicos e acessíveis.
- Landing noindex segue navegável; página principal e CTA de orçamento permanecem acessíveis.
- Vaga de outra cidade, expirada, não publicada ou com mídia negada não aparece.
- Estados de cobertura, serviços e vagas distinguem erro, vazio e carregamento; sem dado inventado.
- Hero/cards funcionam em desktop, tablet, mobile e light/dark; foco, contraste, imagem, reduced motion e overflow verificados.
- O outbox nunca é tratado como entrega de rebuild enquanto o worker real não for comprovado.

---

### Task 1: Linkagem contextual em Missão e Visão

**Files:** modify src/pages/Sobre.tsx; test src/pages/Sobre.regional.test.tsx.

- [ ] Teste RED preserva o texto original e verifica hrefs canônicos em frases selecionadas.
- [ ] Rodar o teste para confirmar que os links ainda não existem.
- [ ] Adicionar links com normalizeHtmlPath sem reescrever palavras nem footer.
- [ ] Rodar a suíte focada.

### Task 2: Shell compartilhado do hero de serviços

**Files:** create src/components/servicos-premium/ServiceHeroShell.tsx e teste; modificar src/pages/ServicoDetalhe.tsx e src/pages/ServicoRegional.tsx.

**Interface:** image, objectPosition, children e scrollLabel opcional; usar overlays/grade/watermark/imagens atuais.

- [ ] Teste RED cobre mídia/focal point, conteúdo, elementos decorativos e scroll cue.
- [ ] Extrair o wrapper da página canônica sem alterar seu conteúdo/CTA.
- [ ] Aplicar o shell na landing regional com contexto e contagens reais.
- [ ] Testar ambos os heros.

### Task 3: Reusar o ServiceCard canônico

**Files:** modificar src/components/sections/ServiceCard.tsx e src/pages/ServicoRegional.tsx; criar teste do ServiceCard e ampliar src/pages/ServicoRegional.test.tsx.

**Interface:** href e actionLabel opcionais; default do card continua no serviço canônico.

- [ ] Teste RED para destino/label regional e comportamento default.
- [ ] Implementar os props sem mudar consumidores existentes.
- [ ] Substituir markup regional duplicado pelo componente compartilhado.
- [ ] Rodar testes focados.

### Task 4: Reusar VacancyCard premium

**Files:** modificar src/pages/ServicoRegional.tsx; ampliar src/pages/ServicoRegional.test.tsx; ler VacancyCard/vacancy-portal.css.

- [ ] Teste RED valida card compartilhado, slug canônico e href de candidatura.
- [ ] Mapear JobListItem via mapJobListItemToVaga e usar VacancyCard em grid regional proporcional.
- [ ] Preservar city/UF, status, expiração, propósito editorial da mídia e estados vazios/erro.

### Task 5: Confirmar status CMS → rota → rebuild

**Files:** read-only CmsPage, cms-content.repository, server.js, seo-rebuild-auth e histórico remoto.

- [ ] Traçar UI → repository → confirmação CMS → outbox → callback → orchestrator → artifacts.
- [ ] Validar callback fechado sem segredo e para event type/id inválidos; sem publicar um evento real.
- [ ] Registrar a automação de produção como PENDENTE se o worker remoto não fizer entrega/IO real.
- [ ] Não escrever no CMS/banco nem implantar worker.

### Task 6: Homologação e segurança

- [ ] Rodar testes focados, typecheck, build e seo:validate.
- [ ] Browser-check 1440×900, 768×1024 e 390×844 em light/dark; seletor, CTAs, vacancy route e prefill.
- [ ] Checar reduced motion, foco, overflow, ALT/ratio/focal point.
- [ ] Auditar todo o histórico enviado, reconciliar origin/main e só então considerar pushes graduais.

## Self-review

O plano altera somente a composição de Sobre/landing regional e reutiliza cards existentes; nenhum dado, regra regional, schema, RLS ou motor SEO é replicado. O worker real será statusado com evidência, não presumido.

## Execution status — 2026-12-19

- Missão/Visão mantêm o texto original, com poucos links internos canônicos.
- O hero premium compartilhado é usado nas páginas canônica e regional; o card regional desativa a animação de entrada que poderia deixá-lo invisível no retorno de navegação.
- Cards relacionados usam `ServiceCard`; vagas publicadas e vigentes usam `mapJobListItemToVaga` + `VacancyCard`, incluindo URL de candidatura canônica com `/#candidatura`.
- Evidências locais: testes focados 11/11; `npm run build:app` concluído; prerender gerou 85 páginas (18 regionais); `npm run seo:validate` passou com 0 erros e 1 aviso sobre validação HTTP/hosting real.
- O browser confirmou a landing de Poá, os links de serviços, a vaga, o formulário pré-preenchido e a alternância de tema. A checagem mediu largura sem overflow em 390 px, mas a ferramenta não manteve o viewport responsivo durante a captura visual; mobile visual permanece parcialmente pendente.
- CMS → rebuild SEO automático em produção: **PENDENTE**. O código local não comprova um worker remoto que execute o orquestrador após publicar/despublicar; nenhum evento foi publicado para teste.
- Sem escrita remota, push ou deploy nesta execução.

### Tarefa 7: seção compartilhada de benefícios premium (2026-12-20)

**Arquivos:** `src/components/sections/ServiceBenefitsGrid.tsx` e teste focado; páginas canônica e regional de serviços; teste da página regional.

- [x] Verificada a cadeia existente de dados de serviços/coberturas e a composição visual; não existia primitivo compartilhado específico para benefícios.
- [x] Renderizados somente os textos publicados em `service.benefits` e a descrição aprovada do serviço/área. Não foram adicionadas descrições por benefício, pois o schema atual só expõe `string[]`.
- [x] Aplicados tokens semânticos, ícones dourados, cards responsivos em 1/2/3 colunas, foco acessível e hover compatível com redução de movimento.
- [x] Preservadas âncoras dos formulários, rótulo comercial existente e contexto do município; listas de benefícios vazias não geram seção vazia.
- [x] Vitest focado: 2 arquivos / 5 testes aprovados. TypeScript `tsc --noEmit` e ESLint focado aprovados.
- [x] Comparação visual com Chromium/Playwright local: página canônica e Poá em desktop/mobile, claro/escuro; 3 colunas a 1440 px, 1 coluna a 390 px, CTAs apontando às âncoras corretas, largura do documento sem overflow e nenhum erro JS. A abertura cinematográfica foi encerrada por `prefers-reduced-motion` para inspecionar a seção.
- [x] Sem alteração de banco, schema de SEO, rota, mídia ou dados publicados.
