# Reconciliação da RPC `resolve_page_template`

**Data:** 19/12/2026
**Estado:** correção local preparada; migration não aplicada ao Supabase.

## Documento e contexto

- Migration histórica: `supabase/migrations/20260908000000_page_templates.sql`.
- Contrato local antigo: `supabase/migrations/20260816000100_core_people_tenants.sql` e `docs/C17-SCHEMA-INVENTORY.md`.
- Evidência live read-only: `docs/CMS-SEO-RECONCILIATION-20261218.md`, adendo `/sobre`.

## Decisão

Não reescrever a migration histórica. A nova migration
`supabase/migrations/20261219000100_resolve_page_template_live_tenant_schema.sql` substitui a função com a
mesma assinatura e usa somente `tenants.id/name/slug` e `people.id/full_name/email`. A evidência do banco
ativo confirma que `tenants.plan` não existe; o contrato local de `people` também não confirma `phone` ou
`document`. Esses campos não são lidos nem simulados. Placeholders sem fonte permanecem em `missing`.

A função permanece `SECURITY INVOKER`, rejeita contexto de pessoa diferente de
`public.current_person_id()`, e exige membership do tenant ou Admin Master. O acesso implícito de `PUBLIC`
é revogado; `anon` permanece autorizado para templates globais com contexto nulo, e `authenticated` e
`service_role` mantêm EXECUTE explícito. RLS continua sendo aplicada pelo chamador.

## Conflito documentado

O schema inventory/migration antiga registra `tenants.plan`, mas a tabela live observada não contém essa
coluna. Os logs registraram SQLSTATE `42703` (`column t.plan does not exist`) nas chamadas com contexto de
tenant. A causa não é resolvida com mock: a consulta passa a refletir as colunas confirmadas e os tokens sem
valor continuam identificados como ausentes.

## Estado e evidências

- Preflight da migration verifica tabela, colunas necessárias e funções de identidade/tenant.
- Testes de contrato estático da migration e do estado de erro do banner: **12/12 aprovados**.
- `npm.cmd run typecheck`: **exit 0**.
- Nenhuma escrita no banco, `supabase db push`, deploy ou alteração de produção foi executada.

## Pendente

A migration está somente na worktree e precisa ser revisada/aplicada separadamente pelo proprietário. A
confirmação pós-aplicação por `anon` e `authenticated` ainda não foi executada; o comportamento live não é
declarado corrigido até essa homologação.
