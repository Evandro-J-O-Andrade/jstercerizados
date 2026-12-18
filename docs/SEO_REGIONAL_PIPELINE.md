# Pipeline SEO regional — fonte, artefatos e acionamento

**Estado:** implementação local do gerador/painéis (sem publicação em
produção). Acionamento automático de build/deploy: **desenho** — exige
configuração de produção autorizada separadamente.

## 1. Fonte regional (sem dados fictícios) — CORREÇÃO 12/12/2026

> **NÃO usar `company_locations` como fonte regional.** As 4 linhas ativas
> (Americana, Itaquaquecetuba, Mogi das Cruzes, Poá) são endereços de
> empresas clientes distintas. O produto 20 serviços × 4 localidades = 80
> combinações técnicas **não** é cobertura aprovada da J&S e não deve ser
> publicado. A primeira implementação local cometeu esse erro; foi corrigida
> para a fonte abaixo antes de qualquer build com credenciais.

Página regional = **uma linha `service_areas` publicada** ligando um serviço
publicado a um município/UF de cobertura aprovada no CMS:

- Serviços: `public_services_v1` com `status='published'` e slug válido
  (mesma fonte de `/servicos` e de `/servicos/:slug`).
- Cobertura: `service_areas` do tenant com `status='published'`, com
  `service_id`, `city` e `uf` (2 letras) válidos. Rascunho/arquivada,
  `service_id` ausente ou UF inválida ⇒ linha ignorada (nunca inferida).
  Não há produto cartesiano: 2 serviços × 1 área = 1 URL, não 2.
- URL canônica: `/servicos/{service-slug}/{municipio-slug}-{uf}` — a rota
  `ServicoRegional` já existe no app e resolve o serviço pela mesma view.
- Sem tenant resolvido ou sem áreas publicadas: **zero** páginas regionais
  - warning visível no relatório do gerador. Nada é inventado para “fazer
    aparecer”. A tabela é criada pela migration proposta
    `supabase/proposals/20261212000002_service_areas.sql` (**não aplicada** —
    exige autorização específica); até lá o gerador emite zero regionais com
    warning e o prerender registra warning alto equivalente (qualquer outro
    erro de leitura continua fatal). Elegibilidade editorial: área publicada
    sem `description` regional é excluída dos dois lados até o CMS preencher
    o conteúdo (warning com a contagem no gerador).

Diferenciação de conteúdo: a página deriva título/contexto do serviço +
município aprovado; texto específico por praça depende de conteúdo aprovado
no CMS antes de escalar o número de áreas publicadas.

## 2. Artefatos (uma única fonte por execução)

`scripts/seo-orchestrator.mjs --build` executa, em ordem:
gerador → build do app → prerender → validação.

- `sitemap-regional.xml` — URLs regionais (HTTPS, trailing slash).
- `sitemap.xml`/`sitemap-index.xml` — índice com todos os especializados.
- `seo-inventory.csv` — construído **das mesmas entries** dos sitemaps:
  `url,canonical,page_type,region,publish_status,lastmod,generated_at`.
- HTML prerenderizado por URL regional em `dist/` (kind `service`,
  caminho `/servicos/{slug}/{municipio}-{uf}`), copiado com os demais
  artefatos; o cruzamento A×B×C do prerender falha se sitemap e HTML divergirem.
- `scripts/.seo-generate-last.json` / relatórios do orchestrator — evidência
  da execução (contagens, warnings, issues).

Painéis: `ManifestPage` já buscava os artefatos servidos por HTTP;
`SeoPage` passou a fazer o mesmo (contagens do corpo real, `last-modified`
quando presente, `warning` quando o artefato não responde). Nenhum painel
exibe contagem fixa.

## 3. Acionamento pós-publicação (desenho; não implementado)

Problema: publicar no CMS (`jobs/services/blog_posts/service_areas`)
não regenera artefatos — hoje exige novo build/deploy manual.

Desenho proposto, em camadas com falha visível:

1. **Evento**: Database Webhook (ou Edge interna) em `INSERT/UPDATE/DELETE`
   relevantes (`status`, `slug`, `city`/`uf` de `service_areas`,
   `published_at`) nas tabelas-fonte. Payload mínimo versionado:
   `{version:1, table, id, action, updated_at, tenant_slug}`.
2. **Recepção segura**: endpoint server-side valida assinatura/segredo
   (nunca no bundle), rejeita payload sem tenant conhecido, e enfileira um
   rebuild com chave de idempotência `hash(table+id+updated_at)` — rajadas
   iguais não disparam builds repetidos.
3. **Build**: dispara o pipeline do orchestrator em CI (`workflow_dispatch`
   ou hook de deploy do provedor) — **nunca** build a partir de chamada
   pública direta. O relatório `.seo-orchestrator-report.json` da execução é
   a evidência; falha de validação (órfãs/duplicadas) marca o job vermelho
   e **não publica** os artefatos novos.
4. **Janela**: enquanto o gatilho não estiver ligado, a operação é manual:
   publicar no CMS → executar build/deploy → conferir sitemap/CSV servidos.
   Agendamento periódico (ex.: diário) é alternativa mais simples e aceitável
   como passo intermediário, com o mesmo relatório visível.

Fora de escopo deste desenho: deploy automático sem revisão em produção,
webhooks sem assinatura, e qualquer escrita de produção sem autorização
específica.

## 4. Critério de aceite (isolado → produção)

1. Local/isolado: fixture com serviço publicado + localidade ativa gera
   URL regional idêntica em sitemap, CSV (com região), HTML de dist e
   listagem dos painéis; `regional=0` com warning quando não há fonte.
2. Homologação autorizada: uma página regional **real aprovada** percorre
   CMS → publicação → build → arquivos servidos conferidos por HTTP
   (página, `sitemap-regional.xml`, `seo-inventory.csv`, manifesto), com
   canonical consistente entre página, sitemap e CSV.

## Adendo de estado — 2026-12-18

O §1 e §3 acima refletem o estado de 12/12. Hoje a fonte remota contém 18 vínculos publicados e o rebuild local produziu `sitemap-regional.xml`; a produção ainda não recebeu esses artefatos. Veja a [reconciliação atual](./CMS-SEO-RECONCILIATION-20261218.md) antes de usar instruções históricas.

## Adendo de qualidade editorial — 2026-12-18

Cobertura comercial e elegibilidade orgânica são contratos diferentes. Os 18
vínculos publicados continuam válidos para a seção `/sobre`; eles não provam,
por si só, que existam 18 páginas regionais úteis para indexação. A confirmação
do proprietário de que as descrições repetem integralmente os textos-base dos
serviços invalida a geração dessas páginas até revisão editorial real.

O gerador e o prerender agora usam o helper compartilhado
`src/utils/regional-editorial.mjs`. A tela regional de `/sobre` exibe somente
nomes dos serviços, deduplicados por `service_id`, e consulta vagas publicadas
separadamente por município/UF, excluindo vagas expiradas. Para entrar nos
artefatos orgânicos, uma cobertura precisa ter `headline` (mín. 16 caracteres),
`description` regional (mín. 180), `seo_title` (mín. 20) e `seo_description`
(mín. 100), além de não incorporar integralmente a descrição curta ou longa do
serviço-base. O bloqueio mantém o vínculo comercial, mas exclui a URL do sitemap,
CSV e prerender; a rota direta recebe `noindex` enquanto não passar pelo gate.

Esses limites são um filtro automatizado conservador, não uma certificação de
valor editorial. Uma pessoa ainda precisa validar a informação local, sua
veracidade e utilidade antes de habilitar sitemap/Google Search Console. Nenhum
texto novo foi inventado, nenhuma migration/seed foi executada e nenhum artefato
foi publicado nesta etapa. O sitemap regional local já existente pode refletir
uma geração anterior e deve ser regenerado antes de qualquer homologação.

## Adendo — vitrine regional e navegação comercial (18/12/2026)

A seção `/sobre` passou a separar a cobertura comercial das vagas: catálogo,
municípios com cobertura e vagas válidas são contados a partir dos hooks
públicos, e os cards mantêm links para cada landing regional publicada mesmo
quando a URL esteja `noindex`. A elegibilidade controla exclusivamente a
entrada nos artefatos de busca; ela não remove vínculos, cards ou navegação.

O gate compartilhado exige descrição regional publicada com pelo menos 80
caracteres normalizados e um dado complementar real do mesmo município/UF:
outro serviço publicado ou vaga publicada ainda válida. O fato de a descrição
reutilizar texto do serviço-base não reprova sozinho; texto-base sem esse
contexto complementar continua fora do sitemap/CSV/prerender. Título e
metadados opcionais usam fallbacks determinísticos derivados do serviço e da
localidade publicada.

React e prerender consomem `public_regional_coverage_v1`, serviços publicados e
vagas públicas válidas, usando a mesma elegibilidade. Nenhuma escrita, seed,
migration, coordenada ou conteúdo editorial inventado foi acrescentado. O
estado de build/homologação local deve ser lido no relatório de execução desta
etapa, não nos snapshots históricos acima.
