# Contrato `service_areas` — backend regional (Kilo → Codex)

**Estado:** migration finalizada e testada localmente (PGlite 21/21, incl.
autoria anti-forja e RBAC próprio — ver §3), **não aplicada** no Supabase
`okxqfyoqbhcmflpurfrw`.
Aplicação exige autorização específica (§6). Até lá, a UI do CMS deve tratar
a ausência da tabela como indisponibilidade explícita — nunca sucesso
simulado nem localStorage.

**Divergência encontrada na entrega do Codex (12/12, a corrigir pelo Codex):**
`src/types/domain/service-area.ts` e o formulário ainda não expõem
`headline`, `description`, `highlights`, `seo_title`, `seo_description` nem
`published_by_person_id`. O backend abaixo já suporta todos; nenhum dado
editorial é perdido, mas publicar sem `description` torna a área inelegível
no pipeline (§5).

## 1. Fonte e regra de negócio

- Uma linha = um serviço (`services.id`) + um município/UF de cobertura
  **aprovada** da J&S. Publicação é explícita (`status='published'` +
  `published_at` + `published_by_person_id`).
- `company_locations` **não** é fonte (endereços de clientes). Sem produto
  cartesiano serviço × cidade.
- Sem linha publicada: zero página regional no gerador/prerender
  (warning visível). JSON-LD regional é `Service` com contexto da região;
  **nunca** `LocalBusiness`/filial por município.

## 2. Tabela (migration `supabase/proposals/20261212000002_service_areas.sql`)

| Coluna                         | Tipo               | Regra                                        |
| ------------------------------ | ------------------ | -------------------------------------------- |
| `id`                           | uuid PK            | default `gen_random_uuid()`                  |
| `tenant_id`                    | uuid FK `tenants`  | obrigatório                                  |
| `service_id`                   | uuid FK `services` | obrigatório; trigger exige mesmo tenant      |
| `city`                         | text               | não vazia (trim)                             |
| `uf`                           | text               | `^[A-Z]{2}$`                                 |
| `headline`, `description`      | text null          | conteúdo regional publicável                 |
| `highlights`                   | jsonb `[]`         | diferenciais publicados, se houver           |
| `seo_title`, `seo_description` | text null          | override de metadados                        |
| `status`                       | text               | `draft` (default) / `published` / `archived` |
| `published_at`                 | timestamptz        | obrigatório quando published (CHECK)         |
| `published_by_person_id`       | uuid FK `people`   | auditoria da publicação                      |
| `created_by_person_id`         | uuid FK `people`   | auditoria                                    |
| `created_at`, `updated_at`     | timestamptz        | `updated_at` via trigger CORE                |

Unicidade: `(tenant_id, service_id, lower(btrim(city)), uf)`.

## 3. Autorização (RLS, reutilizando Serviços/RBAC)

Identidade canônica: `auth.uid()` → `people.auth_user_id` → `people.id` →
`tenant_memberships(person_id, tenant_id, status='active')` via
`public.is_tenant_member(tenant_id)`; permissões via
`role_assignments(person_id, tenant_id)` → `role_permissions` → `permissions.code`.

| Operação               | Quem                                                               | Policy                          |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------- |
| SELECT publicado       | anon/authenticated                                                 | `status='published'`            |
| SELECT qualquer status | membro ativo do tenant                                             | `is_tenant_member(tenant_id)`   |
| INSERT                 | membro ativo + `service_areas.create`                              | policy por comando              |
| UPDATE                 | membro ativo + (`service_areas.update` ou `service_areas.publish`) | policy; trigger refina (abaixo) |
| DELETE                 | membro ativo + `service_areas.delete`                              | policy por comando              |

**Correção RBAC 13/12 (verificado no remoto):** `services.create/update/
delete` **não existem** no catálogo instalado, e as policies de `services`
usam `service_orders.*` (outro domínio — não reutilizar). A migration cria
o catálogo próprio `service_areas.create/update/delete/publish` em
`public.permissions` e o vincula **somente** a `admin_master` e
`tenant_admin` (o seed monta apenas as colunas de catálogo existentes no
ambiente — `module`/`resource`/`action` quando presentes).
Papéis de gestor comum só recebem os códigos por lote RBAC
separado do proprietário. Erros esperados na UI: `42501` (RLS/permissão →
`forbidden`), `23505` (duplicidade), `check_violation` (publicar sem
descrição), `foreign_key_violation` (serviço de outro tenant).

**Autoria não forjável + gate de publicação (trigger
`service_areas_set_authorship`, SECURITY DEFINER, `search_path` fixo,
EXECUTE revogado de PUBLIC):** com usuário autenticado, o banco resolve a
pessoa de `auth.uid()` (`people.auth_user_id`) e sobrescreve qualquer
`created_by_person_id`/`published_by_person_id`/`published_at` enviado pelo
navegador. Transição para `published` carimba `now()` + pessoa resolvida;
editar não reatribui autoria; despublicar/arquivar preserva a última
auditoria de publicação como histórico. O repository do CMS pode (e deve)
parar de enviar `published_at`/`created_by_person_id` — o banco ignora.
Caminho `service_role` (sem `auth.uid()`) preserva valores (backend confiável).

**Gate granular no mesmo trigger:** transição de/para `published` exige
`service_areas.publish` do tenant (ou global); demais edições exigem
`service_areas.update`. Quem só tem publish não edita conteúdo; quem só tem
update não publica. Publicar (ou permanecer publicado) sem `description`
regional válida é rejeitado pelo banco (`check_violation`) em todos os
caminhos — a elegibilidade SEO não depende só da UI.

## 4. Contrato de operações para o CMS (célula Serviços)

Repository sugerido (a implementar pelo Codex sobre o padrão existente de
Services; PostgREST via Supabase client):

- `listByTenant(tenantId, { status?, serviceId?, search?, page, pageSize })`
  → linhas + join exibindo `services.name/slug/status` do serviço vinculado.
- `create({ tenant_id, service_id, city, uf, headline, description,
highlights, seo_title, seo_description,
created_by_person_id })` com `status='draft'` (default do banco).
- `update(id, patch)` — campos de conteúdo/cidade/UF; nunca `tenant_id`.
- `publish(id)` → apenas `status='published'` no payload. `published_at` e
  `published_by_person_id` são carimbados pelo banco (trigger resolve
  `auth.uid()` → `people.id`); **não enviar** autoria do navegador. A UI deve
  reler o registro retornado e conferir os campos carimbados.
- `unpublish(id)` → apenas `status='draft'`; o banco preserva a última
  auditoria de publicação como histórico (a URL sai do próximo build).
- `archive(id)` → `status='archived'`; `remove(id)` → DELETE físico apenas
  para rascunho nunca publicado (UI deve preferir archive).

Validação de formulário (Zod, lado Codex): serviço real selecionado da lista
do tenant; cidade não vazia; UF com 2 letras maiúsculas; ao publicar, exigir
`description` preenchida (página regional sem conteúdo próprio não deve ser
indexada — título+cidade apenas não basta).

**Indisponibilidade:** enquanto a tabela não existir no ambiente, o
PostgREST responde erro de schema (ex.: `PGRST205`/404). A tela deve mostrar
estado "Áreas de atendimento indisponíveis neste ambiente" com o erro real —
sem modos de demonstração, sem gravar em cache local como se fosse fonte.

## 5. Consumo pelo pipeline SEO

- Gerador lê `service_areas` com `status='published'` do tenant
  `js-empregos` e cruza por `service_id` com `public_services_v1`
  publicados. **Elegibilidade:** área publicada sem `description` regional
  é excluída (warning com contagem) — título+cidade sem conteúdo não indexa.
  Saída: `sitemap-regional.xml` + linhas `service-regional` do
  `seo-inventory.csv` (com `region=Cidade/UF`).
- Prerender gera o HTML por URL usando `headline/description/seo_*` da área
  quando presentes; fallback deriva do serviço. Mesma elegibilidade dos dois
  lados. Cruzamento A×B×C reprova divergência sitemap × HTML. Tabela ainda
  não aplicada no ambiente: zero regional + warning alto nos dois scripts
  (build não quebra antes da migration; qualquer outro erro é fatal).
- Despublicar no CMS só reflete nos arquivos servidos após novo build/deploy
  (gatilho automático desenhado em `docs/SEO_REGIONAL_PIPELINE.md` §3, ainda
  não ligado).

## 6. Aplicação remota — lote exato (aguarda autorização específica)

Pré-voo (somente leitura):

```sql
SELECT column_name FROM information_schema.columns
 WHERE table_name='permissions' AND column_name='code';  -- esperado: code
SELECT name FROM public.roles
 WHERE name IN ('admin_master','tenant_admin');          -- esperado: ambos
SELECT to_regclass('public.service_areas');               -- esperado: NULL
SELECT 1 FROM pg_proc WHERE proname='is_tenant_member';   -- esperado: 1 linha
-- NÃO consultar services.create/update/delete: não existem no remoto.
```

Aplicar: arquivo integral `20261212000002_service_areas.sql` (transação
única com guardas fail-loud). Ordem completa do lote regional: Lote A →
`20261214000002_regional_municipalities.sql` → seed
`20261214000003_regional_municipalities_seed.sql` (§7). Impacto: cria tabela/função trigger/policies/
grants novos; nenhum dado existente é alterado; rollback = bloco comentado
no final do arquivo. Pós-aplicação: checks comentados no arquivo + repetir
os 13 cenários do harness PGlite contra o remoto com usuários de teste dos
dois tenants (criar massa só com autorização separada).

Teste local reproduzível:
`supabase/proposals/20261212000002_service_areas.local-test.mjs`
(21/21 PASS: migration semeia `service_areas.*` e vincula `tenant_admin`,
draft invisível ao anon, publisher publica/despublica, sem-permissão negado,
cross-tenant negado, inconsistência serviço/tenant negada, duplicidade e UF
inválida rejeitadas, autoria forjada sobrescrita pelo banco, histórico
preservado ao despublicar, publish-only não edita conteúdo, e publicar/perder
a descrição regional é rejeitado pelo banco).

## 7. Catálogo regional de municípios + seed (lotes novos, não aplicados)

A página Sobre precisa listar municípios **independentemente** de haver
serviço vinculado publicado. Para isso, dois lotes novos (além do Lote A,
cujo hash permanece `78DC89FA…CCEDBA3`) foram preparados e validados
localmente em PGlite (**17/17**, harness
`supabase/proposals/20261214000002_regional_municipalities.local-test.mjs`):

- `20261214000002_regional_municipalities.sql` — tabela
  `public.regional_municipalities` (tenant, city, uf, slug, sede, ordem,
  procedência editorial, publicação explícita; únicos tenant+cidade/UF
  normalizada, tenant+UF+slug e **uma sede por tenant**; RLS: membro lê só
  o próprio tenant, anon nunca lê a tabela) + coluna opcional
  `service_areas.municipality_id` com guarda anti-vínculo cruzado
  (outro tenant ou city/UF divergente é rejeitado pelo banco) + duas views
  públicas do tenant `js-empregos`, sem `tenant_id`.
- `20261214000003_regional_municipalities_seed.sql` — seed transacional e
  idempotente (`ON CONFLICT DO NOTHING`: reexecutar não duplica nem
  sobrescreve edição, ex.: município arquivado permanece arquivado) dos
  **20 municípios SP fornecidos pelo proprietário**, todos `published`;
  **Poá como única sede** (`is_headquarters`). O seed **não cria nenhum
  vínculo serviço × município** e não inventa endereço/IBGE/coordenadas —
  os demais municípios não são filiais. Procedência em `editorial_source`.

Views públicas para o frontend (grant `anon`/`authenticated`):

- `public_regional_municipalities_v1` — catálogo publicado:
  `municipality_id, city, uf, slug, is_headquarters, display_order`
  (ordenar por `display_order`; Poá primeiro). Estar aqui **não** promete
  serviço específico.
- `public_regional_coverage_v1` — cobertura publicada consultável:
  vínculos `service_areas` publicados com `description` + serviço
  publicado, resolvidos ao catálogo por `municipality_id` ou, em vínculo
  legado sem FK, por cidade/UF: `area_id, municipality_id, city, uf, slug,
is_headquarters, service_id, service_name, service_slug, headline,
description, seo_* , published_at`.

Consultas (PostgREST):

```text
GET /rest/v1/public_regional_municipalities_v1?select=municipality_id,city,uf,slug,is_headquarters,display_order&order=display_order.asc
GET /rest/v1/public_regional_coverage_v1?slug=eq.poa            (serviços de um município)
GET /rest/v1/public_regional_coverage_v1?service_slug=eq.<slug> (municípios de um serviço)
```

Estados que a UI deve distinguir: erro de schema (`PGRST205`/tabela ou
view ausente) = "catálogo ainda não instalado" (**nunca** renderizar
"0 áreas publicadas" como dado definitivo); view de municípios vazia =
catálogo vazio; município presente com coverage vazia = "Consulte a
disponibilidade deste serviço nesta região". No CMS, `municipality_id` é
opcional no create/update de `service_areas` (§4) — quando informado, o
banco valida tenant e cidade/UF contra o catálogo.

## 8. Integração pública (frontend, 14/12/2026)

- `service-areas.repository.ts` lê o catálogo e as associações exclusivamente
  pelas duas views públicas acima; consultas públicas não leem diretamente
  `regional_municipalities` nem `service_areas`.
- `/sobre` lista os municípios do catálogo sem inferir serviço. A associação
  aparece somente quando a view de cobertura retorna serviço e área publicados
  com descrição; filtros de serviço refletem apenas combinações existentes.
- `/servicos/:slug/:municipio` consulta a mesma view e emite
  `Service.areaServed` somente com o município da associação retornada.
- Erro de view ausente, erro de consulta e catálogo vazio têm estados distintos.
  Enquanto os lotes não forem aplicados ao ambiente, o frontend não pode
  comprovar nem exibir o catálogo real; nenhuma migration ou seed remota foi
  executada nesta etapa.

## Adendo de estado — 2026-12-18

O contrato acima é anterior à aplicação remota. O histórico atual contém as migrations do catálogo regional e a consulta pública confirmou 18 vínculos publicados. O seed local correspondente e a revisão das views `SECURITY DEFINER` estão descritos em [CMS-SEO-RECONCILIATION-20261218.md](./CMS-SEO-RECONCILIATION-20261218.md); o seed não foi aplicado remotamente.

## Adendo: cobertura comercial x páginas orgânicas — 2026-12-18

Na página `/sobre`, a cobertura publicada é apresentada como uma lista compacta
de serviços por município. A descrição extensa da `service_area` não é repetida
em cada item; o município aparece uma vez no cabeçalho. Vagas ativas são
consultadas à parte, por cidade e UF, e não inferidas da existência de cobertura.
Os contadores usam somente resultados das views/repositórios públicos e não
geram dados substitutos quando a fonte está indisponível.

Uma associação comercial publicada não autoriza automaticamente uma página
orgânica. Sitemap, CSV e prerender exigem conteúdo regional suficiente e
distinto da descrição-base do serviço, além dos campos editoriais próprios da
área. A regra está centralizada em `src/utils/regional-editorial.mjs`; quando
reprovada, o vínculo continua visível para consulta comercial, a URL regional
fica fora dos artefatos SEO e a rota direta usa `noindex`. Esse gate não altera
schema, dados, RLS ou as views regionais. A validação humana de conteúdo local
verdadeiro permanece necessária antes de habilitar indexação.

## Adendo — navegação comercial e gate editorial compartilhado (18/12/2026)

O adendo editorial anterior descreve o gate estrito substituído pelo helper
compartilhado atualizado. O estado `published` da associação continua sendo a
fonte de cobertura comercial e de links de navegação; `noindex` somente impede
entrada em sitemap/manifest/CSV e não bloqueia visita direta ou CTAs.

Elegibilidade orgânica requer descrição regional publicada com pelo menos 80
caracteres normalizados e contexto factual adicional do mesmo município/UF:
um segundo serviço publicado ou pelo menos uma vaga publicada e válida. Reuso
parcial ou integral da descrição-base, sozinho, não decide o resultado. Sem
contexto complementar, a landing permanece acessível por navegação comercial,
mas recebe `noindex` e é omitida dos artefatos de busca.

O template regional consulta somente as views e hooks públicos existentes,
deduplica serviços por `service_id`, filtra vagas por município/UF e validade,
e não presume filial nem geolocalização. Nenhuma tabela, migration, seed,
policy, trigger ou regra de publicação foi alterada.
