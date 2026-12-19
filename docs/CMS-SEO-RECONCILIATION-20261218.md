# CMS, SEO e cobertura regional — reconciliação e evidências

**Data:** 2026-12-18

**Escopo:** estado local e leituras autorizadas do Supabase; sem DML remoto, migration remota, push ou deploy nesta execução.
**Projeto Supabase:** `okxqfyoqbhcmflpurfrw`.

## Decisões e documentos supersedidos

Os documentos abaixo descrevem estados anteriores. Este registro é o adendo atual; o conteúdo histórico não foi apagado.

| Documento/contexto                                                        | Conflito com estado atual                                                       | Decisão e evidência                                                                                                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/CMS-SEO-P0-CONSOLIDATION.md` — proposta local, anterior à aplicação | Diz que nenhuma alteração remota ocorreu e que o CMS ainda não estava aplicado. | A migração aparece no histórico remoto como `20261218060158_cms_seo_p0_consolidated`; o arquivo local agora corresponde ao SQL Bill.                                                            |
| `docs/CMS-SEO-REVIEW-20261218.md` — revisão antes da aplicação            | Lista a migração como pendente.                                                 | O status remoto novo prevalece; posts/categorias/cursos continuam vazios, portanto a importação editorial ainda falta.                                                                          |
| `docs/SEO_REGIONAL_PIPELINE.md` — snapshot de 12/12                       | Diz que `service_areas` não existia e que não havia regiões publicadas.         | A consulta atual confirmou 18 vínculos publicados em 3 municípios e o histórico remoto contém as migrations regionais. A página regional está no build local, ainda não no sitemap de produção. |
| `docs/SERVICE_AREAS_CONTRACT.md` — contrato anterior à instalação         | Indica migrations e catálogo não aplicados.                                     | O histórico remoto atual contém as migrations regionais; os vínculos são dados existentes, não precisam de nova migration para serem inseridos.                                                 |

## Estado remoto confirmado

- Migrações remotas: **149**; cada versão remota possui arquivo local correspondente.
- Migração CMS remota `20261218060158_cms_seo_p0_consolidated` presente.
- SHA-256 do SQL do pacote Bill, do arquivo remoto copiado localmente e do hash fornecido: `ba383a5a0a74c1c41ac464da4937efd3c380f1b7434dadda6a608ccba52f405d`.
- A proposta anterior do Codex em `supabase/proposals/20261217093000_cms_seo_p0_consolidated.sql` tem hash diferente (`00AA82CCEDC4C0DD66CB6609067F6B7248EBC16134FD68ABBB052C42222DBE9C`) e continua não cumulativa; não foi aplicada.
- `service_areas`: **18/18 publicados**, ligados aos seis serviços e Poá, Ferraz de Vasconcelos e Itaquaquecetuba.
- `blog_posts`: **0**; `blog_categories`: **0**; `courses`: **0**.
- O schema remoto de `blog_posts` aceita os estados `DRAFT/PUBLISHED/SCHEDULED/ARCHIVED` (maiúsculos); leitores e gravações do CMS foram alinhados à grafia real.
- `event_outbox`: 3 eventos pendentes, todos com tipos de preflight/validação (`test.preflight`, `validation.outbox.test`, `validation.test`), sem evidência de execução CMS/SEO.

### Lotes locais ainda fora do histórico remoto — entregar ao Bill para validação

Não aplicar automaticamente nem executar `db push` a partir desta lista.

```text
20251101000000_restrict_media_assets_tenant_read_private.sql
20260902000000_platform_hardening_v1.sql
20260903000004_p0_04_tenants_rls.sql
20261002000002_add_module_read_permissions.sql.BLOQUEADO  (não é migration executável)
20261026100000_p0_a1_media_assets_file_hash.sql
20261030000001_p0_b1_job_slug_redirects.sql
20261031000001_block_self_role_management.sql
20261106120000_p0b_services_images_drop_authenticated_and_public_policies.sql
20261113000001_handoff_idempotency.sql
20261113000002_rh_3_1_schema_alignment.sql
20261113010000_companies_update_delete_policies.sql
20261113020000_company_status_archived.sql
20261113030000_media_any_file_type.sql
20261113040000_candidate_portal_nav_permissions.sql
20261213000001_admin_tenant_management.sql
```

São **14 arquivos `.sql` locais não presentes no histórico remoto**, mais um `.BLOQUEADO`. A presença local não prova que o SQL está correto ou que deve ser aplicado. A busca read-only encontrou 42 documentos Markdown candidatos com blocos SQL; a lista foi entregue em [BILL-MARKDOWN-SQL-CANDIDATES-20261218.md](./BILL-MARKDOWN-SQL-CANDIDATES-20261218.md), ainda sem diff objeto-a-objeto contra o schema. Não executar SQL copiado de Markdown.

## Canonicalização — auditoria HTTP de produção

Auditoria read-only em `https://jsempregos.com.br`, comparando o índice publicado, cada URL listada, a variante preferida com barra e as tags no HTML final:

| Verificação                                                        |                                Resultado |
| ------------------------------------------------------------------ | ---------------------------------------: |
| Índice HTTP                                                        |                                      200 |
| Sitemaps no índice publicado                                       | 4 (`pages`, `vagas`, `servicos`, `blog`) |
| URLs públicas no conjunto atual                                    |                                       63 |
| URLs de páginas não-raiz sem barra no sitemap                      |                                       62 |
| Versões preferidas com barra retornando HTTP 200                   |                                    63/63 |
| Variantes sem barra redirecionando 301/308 para a versão com barra |                                    62/62 |
| Canonical HTML alinhado à versão com barra                         |                            1/63 (a raiz) |
| `og:url` alinhado à versão com barra                               |                            1/63 (a raiz) |
| Loops ou destinos inesperados                                      |                                        0 |

Exemplo: `/blog/como-fazer-um-curriculo-que-se-destaque` retorna **301** para a versão com `/`; a versão final retorna **200**, mas o HTML ainda declara canonical e `og:url` sem barra. O sitemap publicado também usa a versão sem barra. O sitemap regional ainda não consta no índice de produção.

Google Search Central trata as duas variantes de caminho como URLs distintas, exceto a raiz; recomenda alinhar redirects, canonical, sitemap e links internos. Redirect permanente é sinal forte, `rel=canonical` também é forte e sitemap é sinal mais fraco. A barra por si só não oferece benefício de ranking; a preferência deve seguir o redirect real do host. Os percentuais de impressões (−86%/+344%) são dados informados pelo proprietário, não foram validados via Search Console e não provam sozinhos transferência causal. Fontes: [To slash or not to slash — Google Search Central](https://developers.google.com/search/blog/2010/04/to-slash-or-not-to-slash), [canonicalização no Google Search Central](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) e [Canonical — Search Console Help](https://support.google.com/webmasters/answer/10347851?hl=pt-BR).

### Estado local após implementação

- Frontend e pipeline agora importam a mesma implementação de `src/utils/canonical-url.mjs` via o wrapper TypeScript `src/utils/canonical-url.ts`.
- Rotas HTML recebem barra final; raiz continua `/`; sitemap/arquivos estáticos preservam nomes `.xml`, `.txt`, imagens e APIs.
- `SEO.tsx`, breadcrumbs JSON-LD, sitemaps/CSV e prerender usam a mesma regra.
- Links HTML prerenderizados só são normalizados se corresponderem a rota pública presente no conjunto publicado. `/api/*`, assets e rotas não publicadas ficam inalterados.
- O Hostinger já entrega 301 sem barra → com barra; não foi alterado `.htaccess` nem deploy foi executado.
- `/dashboard/media/cms` ganhou importação explícita do catálogo real por sessão autenticada/RLS; preserva o artigo inteiro em envelope validado, cria as cinco categorias derivadas das fontes, não sobrescreve slug conflitante e não usa `service_role`.
- O catálogo remoto é preferido quando há posts publicados ou categorias CMS ativas; o JSON local só é fallback de transição quando o CMS ainda não foi inicializado.
- Ajuda existente foi reutilizada: trigger global de admin visível também em telas pequenas, tooltip nativa no botão e orientação específica do importador. A cobertura editorial de ajuda para as 27 células ainda não está completa.
- `supabase/seed.sql` versiona os 18 vínculos reais com `ON CONFLICT DO NOTHING`, é usado somente no reset local configurado e não foi executado. Omite UUIDs privados de autoria; portanto é snapshot de cobertura pública, não cópia integral da auditoria de produção.

## Rebuild local e validação

- `npm run build`: **exit 0**; geração local: 21 páginas, 20 vagas, 20 serviços, 6 artigos locais de fallback, 18 regionais; **85 URLs únicas**.
- Prerender: **85 elegíveis = 85 no sitemap = 85 HTMLs**, sem ausentes, órfãos ou `seoIssues`.
- `npm run seo:validate`: **exit 0**, 85/85, 0 erros; um aviso legítimo de que o relatório não substitui homologação HTTP/visual da hospedagem.
- Preview local HTTP: **85/85** respostas 200 com canonical, `og:url`, JSON-LD e marcador prerender correspondentes.
- Vitest focalizado: **45/45** em 8 arquivos; Node tests de prerender/worker auth: **7/7**.
- O build contém avisos de módulos importados estática e dinamicamente e bundle principal grande; não são erros novos de canonicalização.
- Nenhum dado CMS foi importado nesta execução. A tela local `/dashboard/media/cms` redirecionou para `/login`, sem sessão editorial autenticada; não usei o executor SQL privilegiado para contornar RLS/autoria.

## Bloqueios reais para Bill / staging

1. **Views regionais:** `public_regional_municipalities_v1` e `public_regional_coverage_v1` estão com `security_invoker=false`; Security Advisor marca ambas como `Security Definer View`. `anon` não tem `SELECT` em `regional_municipalities`, então simplesmente mudar para invoker quebraria o catálogo público. Além disso, a policy/grant atual de `service_areas` permite leitura anônima de linhas `published` sem restringir `tenant_id`; `services` também tem policy pública por status. Bill precisa preparar ACL por coluna, políticas públicas tenant-scoped e testes anon/A/B que preservem os 20 municípios antes de qualquer migration.
2. **Outbox não executa rebuild:** o `event_outbox_process_next(text)` remoto retorna `void`, cria `event_deliveries.status='sent'` e marca outbox `processed` sem I/O de rede nem execução do orchestrator. Não chamar essa função nem declarar evento entregue. Os triggers `service_areas` remotos são apenas autoria, tenant/service, município e `updated_at`; não há trigger de evento SEO para os vínculos regionais. Bill precisa validar um lote que retorne/claim o evento, faça entrega real, grave resultado/erro, preserve idempotência/retry e cubra `service_areas`.
3. **Endpoint de callback:** o código local foi fechado com segredo server-only/event-type/event-id e executa build completo somente quando autorizado; o endpoint está no servidor de desenvolvimento em loopback e `SEO_REBUILD_TOKEN` não está provisionado. Não existe conexão live do outbox com ele, nem publicação/deploy. A rota não declara `livePublished`.
4. **Importação CMS:** o botão usa a sessão atual, RLS e triggers, não sobrescreve slug conflitante, preserva o artigo inteiro no envelope versionado e confirma rows retornadas. Falta executar com sessão editorial autorizada; no momento remoto permanecem 0 artigos/categorias/cursos.
5. **Homologação de produção:** local não há staging segundo a informação do proprietário. A varredura HTTP de produção é somente leitura e comprova o conflito atual, mas o novo build local ainda não foi enviado. Nenhum deploy, push ou Search Console mutation foi feito; a implementação regional ficou registrada apenas em commits locais nesta branch.
6. **GSC e histórico Git:** métricas Search Console não foram verificadas por API. A auditoria read-only registrou 56 commits locais à frente e 1 atrás de `origin/main`; nela não houve reescrita de histórico nem commit ou push. Os commits locais regionais são posteriores e não foram enviados ao remoto.
7. **Segredos no histórico:** a auditoria documental anterior (`docs/audits/google-credential-security-2026-12-05.md`) registra que o arquivo de credencial verificado não estava no histórico. A varredura read-only por padrões comuns não encontrou chave Google API nem chave privada PEM; encontrou apenas a referência textual `service_role` em um teste. `gitleaks`/`trufflehog` não estão instalados, então não houve varredura completa nem reescrita do histórico.
8. **Cobertura de Markdown SQL:** foram encontrados documentos históricos/especificativos com blocos DDL, mas não foi feito diff objeto-a-objeto de cada snippet contra o catálogo remoto. Tratar esses documentos como `ESPECIFICADO`/candidato até Bill validar; nenhum SQL desses documentos foi executado.

## Artefatos esperados após autorização separada

O endereço canônico para submissão ao Search Console é `https://jsempregos.com.br/sitemap-index.xml` (alias compatível: `https://jsempregos.com.br/sitemap.xml`). No índice **atual de produção** aparecem `sitemap-pages.xml`, `sitemap-vagas.xml`, `sitemap-servicos.xml` e `sitemap-blog.xml`; o rebuild **local** também lista `sitemap-regional.xml`. URLs especializadas preparadas: `https://jsempregos.com.br/sitemap-pages.xml`, `https://jsempregos.com.br/sitemap-vagas.xml`, `https://jsempregos.com.br/sitemap-servicos.xml`, `https://jsempregos.com.br/sitemap-blog.xml`, `https://jsempregos.com.br/sitemap-regional.xml`. A última URL ainda não está no índice servido em produção; só poderá ser submetida como publicada após deploy autorizado.

## Adendo local — vitrine e landings regionais

- `/sobre` usa a fotografia existente `SERVICE_IMAGES.facilities` em
  `/images/servicos/facilities/facilities-real.webp`, apresenta estatísticas
  derivadas dos hooks públicos e cards com destinos comerciais canônicos. O
  `noindex` de uma landing não remove os links de navegação.
- Imagens de serviço usam `resolveServiceCover`/`SafeImage`; imagens de vagas
  usam `resolveVacancyMedia` e o resolver de slug canônico do módulo protegido,
  somente como dependências read-only. A tag `Imagem ilustrativa` é mostrada
  quando o resolver assinala essa natureza; nenhum arquivo do módulo de Vagas
  foi modificado.
- Serviços e vagas por município continuam sendo contratos separados. Cards
  e contadores derivam das views/hooks públicos; imagens de vagas só aparecem
  quando aprovadas pelo resolver editorial existente. Sede/endereço só são
  mostrados para o município sinalizado como sede.
- `ServicoRegional` preserva serviço, `areaServed`, breadcrumb, canonical com
  barra, Open Graph e reputação Google `LINK_ONLY`, e adiciona serviços
  correlatos/vagas/FAQ de dados públicos. O orçamento recebe serviço e cidade
  como valores iniciais; schema, sanitização e fluxo WhatsApp do formulário
  permanecem inalterados.
- O gate orgânico requer descrição publicada e contexto factual adicional no
  mesmo município/UF (outro serviço publicado ou vaga publicada válida). A
  descrição-base reutilizada não exclui automaticamente a página. Sem contexto
  adicional, a landing permanece navegável, mas `noindex` e fora dos artefatos
  orgânicos. React, gerador e prerender usam o mesmo gate.
- Nenhuma alteração de banco, seed, migration, push ou deploy ocorreu nesta
  implementação; os resultados de build/testes e o conjunto local de URLs
  devem ser anexados ao relatório após a validação final.

## Resultado da validação local — 18/12/2026

- `npm run build`: **exit 0** após corrigir dois símbolos de teste sem uso;
  o gerador consultou apenas dados publicados e produziu 21 páginas estáticas,
  20 vagas, 20 serviços, 6 artigos locais de fallback e **18 páginas regionais**.
- Total: **85 URLs únicas**; prerender: **85 elegíveis = 85 no sitemap = 85
  HTMLs**, sem ausentes, órfãos ou `seoIssues`. Gate regional: 18 elegíveis,
  zero bloqueadas. Verificação de artefatos confirmou 18 locs regionais, 18
  linhas `service-regional`, 18 HTMLs com canonical final em `/` e 18 schemas
  `Service.areaServed`.
- `npm run seo:validate`: **exit 0**, 85/85; um aviso permanece: HTTP real,
  redirects/Hostinger e boot visual em produção dependem do ambiente de
  hospedagem. O build local não foi publicado.
- Testes focados finais: **39 Vitest + 7 Node tests aprovados** para vitrine,
  landing, prefill, elegibilidade, sitemap/CSV, canonical, SEO/JSON-LD seguro
  e prerender.
- Navegador local: contadores observados em `/sobre`: 20 municípios, 3 com
  cobertura e 20 vagas; Poá 6/1, Ferraz 6/0, Arujá 0/14. CTAs regionais,
  página principal, formulário pré-preenchido e oportunidade navegaram para
  destinos válidos. Viewports 390, 768 e 1440 px não apresentaram overflow
  horizontal; a imagem de Facilities carregou em 2048 px de largura natural.
- No escopo da reconciliação read-only descrita neste documento, não houve
  escrita Supabase, seed, migration, alteração dos arquivos protegidos de
  Vagas, push, deploy ou Search Console mutation. Os commits locais regionais
  são posteriores e não incluem alterações em arquivos protegidos de Vagas.

## Adendo — regressão dos cards ao alternar município (18/12/2026)

### DOCUMENTO

`docs/superpowers/specs/2026-12-18-regional-service-landings-design.md` e
`docs/superpowers/plans/2026-12-18-regional-service-landings.md`.

### VERSÃO/CONTEXTO

Revisão da vitrine `/sobre` após o relato de que os cards aparecem no primeiro
carregamento, mas somem ao selecionar outra região e retornar a uma região com
cobertura.

### DECISÃO

Manter cobertura e seleção derivadas das views/hooks públicos existentes; cada
card regional atualizado dinamicamente explicita `initial={false}` e
`animate="visible"`, para não herdar um estado inicial oculto de `SectionReveal`
após a animação `whileInView` de execução única. Nenhuma consulta, dado,
regra regional ou comportamento SEO foi alterado.

### CONFLITO

As evidências anteriores neste documento registravam a renderização inicial,
cliques de CTA e viewports, mas não cobriam a sequência “município com serviços
→ município sem serviços → retorno”. A aprovação anterior não comprovava esse
ciclo interativo; este adendo acrescenta o caso de regressão sem apagar o
histórico.

### ESTADO ATUAL DO CÓDIGO

- `Sobre.regional.test.tsx`: o teste RED confirmou seis cards no DOM com
  `opacity: 0` após voltar a Poá; após o ajuste, a sequência completa passou.
- Suíte regional: **4/4 aprovados**. `npm.cmd run typecheck`: **exit 0**.
- `npm.cmd run build:app`: **exit 0**; permanecem avisos de chunks grandes e
  imports estáticos/dinâmicos mistos.
- Suíte Vitest completa: **233 passaram, 91 falharam e 5 foram ignorados**
  (259 arquivos, 1.812 testes). As falhas abrangem testes fora desta alteração,
  incluindo contratos de chat/Auth, navegação/footer, imagens e arquivos `.mjs`
  carregados como suites Vitest; o resultado global permanece **vermelho**.
- Não houve escrita no Supabase, migration ou alteração em arquivos protegidos
  de Vagas/footer; nenhum push ou deploy foi executado.

## Adendo — saudação CMS do `/sobre` (19/12/2026)

### DOCUMENTO

`docs/database-driven-ui/STAGE02_MATRIZ_PAGINA_SECAO_DADOS.md`,
`docs/FRONTEND-MOCK-DB-MATRIX.md` e o registro de risco de
`resolve_page_template` em `docs/check-bouler-24h/STAGE02_14_RECONCILIACAO_EVIDENCIAS_E_PARECERES_P0.md`.

### VERSÃO/CONTEXTO

Investigação read-only da mensagem “Conteúdo personalizado indisponível” no
banner `sobre_greeting` da página pública `/sobre`.

### DECISÃO

Preservar `page_templates` como fonte do texto, mas resolver a saudação pública
sem `person_id`/`tenant_id`. O template `sobre_greeting` é global e o registro
ativo não contém placeholders; o contexto autenticado não é necessário nessa
superfície pública e pode expor variáveis pessoais.

### CONFLITO

O RPC remoto é `SECURITY INVOKER` e está executável por `anon`, mas a versão
instalada referencia `tenants.plan`. A tabela remota `tenants` não possui essa
coluna. Chamadas com contexto de tenant falham com SQLSTATE `42703`; chamadas
anônimas com IDs nulos resolvem o template. A migration local
`20260908000000_page_templates.sql` não corresponde ao schema remoto nesse
campo. Nenhuma migration ou escrita remota foi realizada nesta correção.

### ESTADO ATUAL DO CÓDIGO

- `PageTemplateBanner` aceita escopo `public` ou `session`; `/sobre` usa
  `public`, enviando IDs nulos à mesma RPC e mantendo o texto vindo do banco.
- Evidência live: projeto Supabase `ACTIVE_HEALTHY`; `page_templates` e o
  registro ativo `sobre_greeting` existem; `anon` tem `SELECT` e `EXECUTE`.
  Executada como papel `anon`, a RPC retornou `found=true`, 187 caracteres e
  nenhum placeholder.
- Logs recentes mostram POSTs `/rest/v1/rpc/resolve_page_template` com 200 e
  400; os 400 correlacionados registram `column t.plan does not exist`.
- Testes focados: **12/12 aprovados**; `npm.cmd run typecheck`: **exit 0**.
- O erro do ramo autenticado/tenant-scoped continua no RPC remoto; corrigi
  apenas o caminho público do `/sobre`. Alterar a função remota requer
  autorização separada.

## Adendo — linkagem contextual e largura da vitrine regional (19/12/2026)

- A introdução institucional de `/sobre` agora liga os seis serviços publicados
  aos seus slugs canônicos e aponta oportunidades para `/vagas/`. Os destinos
  foram confirmados no catálogo público; `normalizeHtmlPath` preserva a barra
  final.
- O container somente da vitrine regional passou de `max-w-7xl` para
  `max-w-screen-2xl`; a grade de cards, imagem Facilities, filtros, contadores e
  estados independentes de serviços/vagas permanecem os mesmos. Não houve
  mudança nos tokens ativos nem nos arquivos do módulo Vagas.
- `Sobre.regional.test.tsx`: **5/5 aprovados** após o ajuste; `npm.cmd run
typecheck`: **exit 0**. `npm.cmd run build`: **exit 0**, com 85 URLs (21
  estáticas, 20 vagas, 20 serviços, 6 artigos locais e 18 regionais), 18/18
  regionais elegíveis, zero bloqueadas e zero `seoIssues`.
- `npm.cmd run seo:validate`: **exit 0**, 85/85 no sitemap/prerender, zero
  erros e um aviso de que a validação HTTP/visual da hospedagem ainda depende
  do ambiente publicado. Nenhum push ou deploy foi executado.

## Reconciliação documental — identidade visual (19/12/2026)

DOCUMENTO: `DESIGN_SYSTEM.md`, checkpoint `16f1d20`.

VERSÃO/CONTEXTO: referência visual para o ajuste da vitrine regional em
`/sobre`; os tokens efetivamente aplicados estão em `src/styles/index.css`.

DECISÃO: preservar os tokens runtime atuais e consumir classes semânticas como
`text-primary`, `bg-card` e `bg-surface-alt`. O ajuste de largura usa somente
`max-w-screen-2xl`; não foram alteradas cores, temas ou tokens globais.

CONFLITO: há diferenças entre os valores documentados e o CSS ativo; por
exemplo, o fundo light documentado é `hsl(215 82% 97%)`, enquanto o runtime usa
`hsl(215 25% 98%)`; o fundo dark documentado é `hsl(215 35% 10%)`, enquanto o
runtime usa `hsl(215 40% 6%)`. A primary dark também difere. Não escolhi uma
paleta nova nem sobrescrevi o sistema ativo.

ESTADO ATUAL DO CÓDIGO: a página regional usa tokens semânticos, mantém as
imagens aprovadas, banner e CTAs existentes, e amplia apenas o container da
vitrine. A divergência do documento de design permanece registrada para uma
reconciliação própria; não afeta esta implementação.
