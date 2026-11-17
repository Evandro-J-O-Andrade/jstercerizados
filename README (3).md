# J&S Empregos — Kit de SEO público dinâmico (11/11/2026)

**Status:** pacote de integração local, ainda NÃO aplicado ao repositório e NÃO validado no domínio de produção. Sem deploy, alteração remota do Supabase, migration, commit ou push.

## Inventário real verificado (somente leitura)

- Supabase `js-empregos`: 19 vagas `published` em `public_jobs_v1` e 20 serviços `published` em `public_services_v1`.
- 39 páginas de detalhe _potenciais_; lista exata em `docs/inventario-publico.csv`.
- `blog_posts`: 0; não publicar slugs de artigo inexistentes.
- `companies`: 13 registros, view `public_companies_by_type`: 7 linhas; nenhuma coluna `slug` na tabela `companies`. **Não gerar /empresas/:slug sem contrato/publicação/consentimento + rota reais.**
- `page_templates`: 1 registro institucional com key `sobre_greeting`, não é uma landing pública própria.
- 9 vagas com descrição vazia ou <100 caracteres; 20 serviços sem `seo_description` individual.
- Views públicas têm `security_invoker=true` e `anon SELECT`; isso não substitui teste efetivo de RLS e de exposição.
- `src/contexts/IntroContext.tsx` inicia `introComplete=false` e `src/App.tsx` pode impedir renderização de páginas públicas para crawlers de JS.

## O que este kit entrega

1. `scripts/generate-public-seo.mjs`: leitura PAGINADA das views públicas com chave publishable/anon e filtro de tenant para vagas.
2. `scripts/seo-core.mjs`: validação de slug/publicação/expiração; geração de 3 sitemaps + índice; HTML inicial das 39 páginas de detalhe com título, descrição, canonical, JSON-LD de WebPage/Service e conteúdo sem dependência de JS.
3. `test/seo-core.test.mjs`: 4 testes de XML, HTML, segurança e elegibilidade (com Node `--test`).
4. `docs/inventario-publico.csv`: inventário atual, útil para auditoria, NÃO substituir pela origem dinâmica quando integrar ao build.
5. `preview-sitemaps/`: exemplo gerado localmente do inventário congelado; deve ser substituído pelo build dinâmico após homologação.

### O que NÃO está pronto neste kit

- Não altera sozinho a pipeline de build nem executa o deploy.
- Não converte a aplicação inteira para SSR/hidratação (HTML gerado é um fallback de SEO que o React substitui com `createRoot`). Para qualidade máxima e transição imperceptível, migrar a entrega pública para SSG/SSR ou prerender das páginas REAIS, com hidratação adequada.
- Não implementa renderização estática das páginas institucionais: sitemap dessas rotas é gerado, mas o HTML completo delas ainda depende do app React. Valide a apresentação sem JS antes da homologação final.
- Não marca vagas com `JobPosting` para evitar publicar contratação de empresa confidencial e dados incompletos. Validar política editorial e campos obrigatórios antes.
- Não resolve intro, canonical duplicado pelo React ou 404/410 no hosting. São bloqueios P0 descritos abaixo.
- Não indexa empresas, blog, currículos privados, dashboards ou sistemas administrativos.
- Não atualiza sitemaps automaticamente sem novo build; configurar pipeline acionada por aprovação/publicação ou adotar SSR/Edge para atualização frequente.

## Como integrar em um checkout local do repositório

1. Copiar `scripts/seo-core.mjs` e `scripts/generate-public-seo.mjs` para `scripts/` do projeto.
2. Executar `node --test test/seo-core.test.mjs` (copiar também a pasta `test`).
3. Configurar no ambiente de build: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SEO_TENANT_ID` (tenant J&S). Nunca usar `service_role`, `sb_secret_` ou publicar credenciais de servidor.
4. Executar `npm run build` (atual: `tsc -b && vite build`) e, APÓS ele, `node scripts/generate-public-seo.mjs`. Preferir integrar o comando como script `postbuild` no `package.json`, **depois da revisão**, para garantir a atualização em todos os builds.
5. Checar `dist/sitemap.xml`, `dist/sitemap-vagas.xml`, `dist/sitemap-servicos.xml`, `dist/sitemap-paginas.xml` e `dist/vagas/<slug>/index.html`, `dist/servicos/<slug>/index.html`.
6. P0: unificar canonical de `index.html` e `src/components/ui/SEO.tsx` (garantir **um único** por URL após execução de React); remover metadados globais conflitantes.
7. P0: permitir que `RoutesAndLayout` monte mesmo enquanto a `CinematicShowcase` está ativa. Exibir intro de modo não bloqueante e testar no navegador sem JS e com JS, sem detecção de robô.
8. P0: revisar HTTP 404/410 e redirects antigos (o SPA fallback `/* /index.html 200` pode gerar soft 404). Configurar hosting corretamente.
9. P0: verificar que as views e a página de cada vaga não revelam contratantes confidenciais; validar também integridade/atualidade de vagas publicadas antes de enviar sitemap.
10. Testar em staging: curl com JS desligado; HTML contém H1, meta, canonical, JSON-LD; resposta 200 para página ativa, 404/410 para inexistente/retirada; testar client React sem erro e status RLS; Rich Results Test, Search Console.
11. Só depois aprovar commit/push/deploy; configurar rebuild automatizado após publicação e nova verificação no Google Search Console.

## Observações técnicas

- React é JavaScript: o requisito correto é **HTML útil na resposta HTTP + React interativo após carregar JS**.
- A geração de HTML de fallback preserva a SPA, mas **não é SSR da página real**; usar como estágio inicial, não como solução arquitetural definitiva.
- O sitemap não garante indexação e não é local para SEO de rascunhos ou dados privados.
- A versão de `public_jobs_v1` contém `tenant_id`; já `public_services_v1` filtra o tenant `js-empregos` na view.
- Datas `lastmod` são omitidas intencionalmente porque as views públicas não expõem `updated_at`. Não inventar timestamps; adicionar coluna à view só após auditoria e autorização.
- Os 19 registros `published` tiveram `expires_at` nulo no levantamento; isso NÃO prova vaga ainda aberta. Validar disponibilidade real.
- Os arquivos prontos para produção precisam integrar o sistema de deploy real; não assumir que regras Netlify `_redirects` são aplicáveis no provedor atual.
