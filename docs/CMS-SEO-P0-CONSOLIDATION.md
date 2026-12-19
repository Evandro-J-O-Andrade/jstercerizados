# CMS/SEO P0 — consolidação local

**Projeto:** J&S Empregos LTDA  
**Escopo:** proposta local para revisão; nenhuma alteração remota foi executada.

## Fontes conferidas

- `JSE-CMS-SEO-P0.zip`, encontrado na raiz da worktree.
- `supabase/proposals/20261217090000_blog_posts_content_kind.sql`.
- Schema e políticas remotas consultados somente em leitura.

O lote consolidado está em `supabase/proposals/20261217093000_cms_seo_p0_consolidated.sql`.

## Decisões canônicas

1. `blog_posts` continua sendo a fonte única para `ARTICLE` (`/blog/:slug`) e `NEWS` (`/noticias/:slug`).
2. `content_kind` não classifica silenciosamente registros existentes: se houver linha sem classificação, o lote aborta.
3. A autorização editorial reutiliza `is_tenant_member`, `current_person_id` e `user_has_permission` do CORE remoto.
4. As permissões editoriais são específicas para `blog_posts` e `blog_categories`, e são atribuídas somente aos papéis existentes `admin_master`, `tenant_admin` e `content_manager`.
5. A publicação exige `published_at` não nulo e já alcançado. Conteúdo agendado exige data futura.
6. Os eventos editoriais reutilizam `domain_event_emit`, `domain_events` e o pipeline existente de `event_outbox`/`event_deliveries`. O SQL não executa rede, CI, deploy ou prerender.
7. `list_public_courses()` mantém sua assinatura e passa a filtrar tenant ativo, publicação alcançada, slug e título válidos.
8. As views regionais não são alteradas neste lote. A revisão de `security-definer` permanece pendente e separada para não quebrar a leitura pública já homologada.

## Divergências resolvidas

As propostas antigas usavam contratos históricos de RBAC diferentes do banco remoto. A versão consolidada não usa colunas históricas como `roles.is_global` ou `permissions.name`; delega a decisão efetiva ao helper remoto `user_has_permission(auth.uid(), resource, action, tenant_id)`.

## Limitações conhecidas

- O banco remoto ainda não possui conteúdo editorial para validar publicação real (`blog_posts=0`, `blog_categories=0`, `courses=0`). Não foram criados dados fictícios.
- O teste PGlite de cursos valida a proposta de RPC do pacote (`9/9`), mas não substitui teste de RLS no schema completo remoto.
- O worker que transforma eventos em rebuild de manifest, CSV, prerender e sitemaps ainda não está comprovado como execução externa. O lote apenas emite eventos idempotentes para o outbox existente.
- Notícias, cursos e conteúdos individuais continuam condicionados à existência de registros publicados e à integração do worker/frontend; este SQL não habilita rotas inexistentes nem inventa conteúdo.

## Gate de segurança

- `BEGIN`/`COMMIT`: presente.
- RLS: preservada; políticas explícitas são adicionadas/substituídas somente nas tabelas editoriais.
- Isolamento: tenant ativo e membership/RBAC são exigidos em operações editoriais.
- Autor: inserção de post autenticado exige `author_person_id = current_person_id()`; tenant e autor ficam imutáveis em atualização.
- Segredos, `service_role`, dados pessoais e dumps: não presentes.
- Catálogo regional, Auth, RBAC existente, Vagas, Footer e Chat: não alterados pelo lote.

## Próximos gates antes de qualquer aplicação

1. Revisão humana do SQL e do diff.
2. Execução em um clone fiel do schema remoto com testes positivos e negativos de RLS, tenant, publicação, conflito e eventos.
3. Verificação de duplicidades e classificação de quaisquer `blog_posts` existentes antes de aplicar `content_kind NOT NULL`.
4. Revisão separada das views regionais.
5. Homologação do worker externo de rebuild.
6. Autorização explícita para aplicar uma migration remota. Até lá, o arquivo permanece em `proposals/`.

## Adendo de estado — 2026-12-18

O texto acima é o snapshot anterior à aplicação. A migration Bill foi aplicada remotamente e o arquivo canônico local foi restaurado pelo SHA conferido. Estado atual, diferenças de histórico, validação HTTP e bloqueios estão em [CMS-SEO-RECONCILIATION-20261218.md](./CMS-SEO-RECONCILIATION-20261218.md). Não reaplicar a proposta antiga.
