# CMS / Database-driven UI — avaliação real read-only

Consulta em 17/11/2026 ao Supabase J&S (`okxqfyoqbhcmflpurfrw`):

- `public.page_templates` existe. Tem `key`, `title`, `body` (text), `metadata` (jsonb), `is_active`.
- Existe **1** registro: `sobre_greeting`.
- `public.blog_posts` existe mas tem **0** registros no banco remoto. Artigos públicos vistos no frontend podem vir de catálogo local.
- Migration `20260908000000_page_templates.sql` está aplicada: entrega substituição de tokens de texto por `resolve_page_template`, **não** engine de composição de página.
- A última migration remota listada é `20261101023853_current_person_id_auth_uid_only`. O relatório do Kilo menciona seis migrações locais `20261113*` não aplicadas; os arquivos NÃO estão nesta cópia do GitHub e devem ser lidos localmente.

## Proposta para etapa de implementação (NÃO é migração aplicada)

Criar só depois da reconciliação do schema e domínio canônico:

- `cms_pages`: id, tenant_id (ou escopo público global definido), route_key, slug, page_type, status, seo, version, published_at, owner/created_by.
- `cms_page_sections`: page_id, stable_key, component_type allowlisted, position, props JSONB validado; ref opcional a media_assets e a entidades existentes.
- `cms_page_revisions`: versão publicada/rascunho e auditoria de alteração/aprovação.
- `cms_page_nav_links` se fizer sentido; preferir rotas e entidades canônicas existentes.

A tabela `page_templates` fica como mecanismo legado de mensagens/saudações e pode ser adaptada; não criar duas autoridades simultâneas sobre páginas.

### Componentes permitidos
`institutional_hero`, `editorial_topic_grid`, `featured_articles`, `news_feed`, `published_courses`, `services_grid`, `entity_hero`, `cta_banner`, `related_content`, `editorial_sidebar`.

Dados de Vagas, Serviços, Empresas, Cursos e Blog/Jornal **continuam nas tabelas canônicas**: componentes apontam a consultas/repositórios governados. Não copiar os dados para JSONB por conveniência.

### Segurança
A UI recebe uma **árvore de componentes declarativa e tipada**, nunca SQL, JSX, HTML arbitrário, funções ou permissões do banco. Validar schema, allowlist, URLs e props; RLS/tenant/roles no banco e serviços. Só páginas `PUBLISHED` devem ser renderizadas anonimamente.

### Migrations pendentes: procedimento obrigatório
Na pasta Windows original, verificar `supabase/migrations/20261113*.sql`, obter `migration list` e `db push --dry-run` de acordo com `supabase --help`; reconciliar IDs, dependências, RLS e `resolve_page_template` antes de qualquer DDL. Nenhum `db push` real, aplicação remota ou deploy sem aprovação separada.
