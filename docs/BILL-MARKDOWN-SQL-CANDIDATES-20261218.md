# Candidatos SQL em Markdown — handoff para o Bill

**Estado:** inventário de arquivos candidatos, não aprovação para execução.
**Fonte:** busca read-only por blocos Markdown `sql`/`postgresql` em `docs/` e `supabase/`, em 2026-12-18.
**Resultado:** 42 arquivos. Nenhum SQL foi copiado, aplicado ou tratado como migration por estar em Markdown.

O nome do arquivo e a presença de um bloco SQL não determinam se o objeto está implementado. Cada snippet ainda deve ser classificado pelo Bill contra o catálogo remoto como `REAL`, `PARCIAL`, `ESPECIFICADO`, `NÃO IMPLEMENTADO`, `ÓRFÃO`, `OBSOLETO` ou `CONFLITANTE`. Priorizar dependências de IAM/RLS, CMS/SEO, regional coverage, Chat e outbox; preservar versões históricas como evidência, sem reaplicá-las.

Arquivos candidatos encontrados:

```text
supabase/HARDENING-SPEC.md
supabase/PREFLIGHT-20260902.md
supabase/P0-RECONCILIATION-SPEC.md
supabase/MIGRATION-GUIDE-20260831.md
docs/04-Banco.md
docs/AUDIT-PRE-LINK-EVANDRO-V21.md
docs/architecture/core-contracts-origin-incompatibility.md
docs/AUDITORIA-COMPLETA-2026-09-04.md
docs/AUTH-FLOW-AUDIT-20260918.md
docs/C1.4-FUNCTIONAL-SYSTEM-INVENTORY.md
docs/check-bouler-24h/PARECER_P0_SERVICES_IMAGES.md
docs/check-bouler-24h/P0B_ST004_SERVICES_IMAGES_INVENTARIO_CONTROLADO.md
docs/CHECKPOINT-2.4-applications-READONLY.md
docs/check-bouler-24h/P0B_ST003_ST004_TEST_PLAN.md
docs/CHECKPOINT-2.5-recruitment-stages-READONLY.md
docs/CHECKPOINT-2.6-job-matches-demands-READONLY.md
docs/DATABASE-MIGRATION-CONTRACT-V2.1.md
docs/database-driven-ui/STAGE02_MATRIZ_PAGINA_SECAO_DADOS.md
docs/EMPLOYEES_CODE_RECONCILIATION_PLAN.md
docs/DRY-RUN-V2.1-PLAN.md
docs/DB-FRONTEND-REBUILD-AUDIT-2026-08-18.md
docs/db-catalog-repo.md
docs/FRONTEND-MOCK-DB-MATRIX.md
docs/DATABASE-BUILD-SPEC-JS-EMPREGOS-V2.1.md
docs/GATE-DATA-03-CANONICAL-MODEL.md
docs/HOW-TO-APPLY-MIGRATIONS.md
docs/MATRIZ-DASHBOARD-DB-CRUD-RBAC-2026-09-03.md
docs/PLAN-JOBS-V2.1.md
docs/projeto-agencia-rh.md
docs/RBAC-04-INVENTORY.md
docs/rbac-audit/06-CRITERIOS-ACEITANCE-TESTES.md
docs/recuperados/legado-public/images/global/brand/docs/AUDITORIA_SEGURANCA_20261009.md
docs/refatoracao-agencia-rh.md
docs/SERVICE_AREAS_CONTRACT.md
docs/SITE-JS-TERCEIRIZADOS/02-ARQUITETURA.md
docs/SITE-JS-TERCEIRIZADOS/pages/CANDIDATOS.md
docs/SITE-JS-TERCEIRIZADOS/08-SUPABASE.md
docs/SITE-JS-TERCEIRIZADOS/07-FORMULARIOS.md
docs/SITE-JS-TERCEIRIZADOS/06-CHAT-E-ATENDIMENTO.md
docs/V21-SCHEMA-AUDIT.md
docs/V21-RLS-SECURITY-AUDIT.md
docs/V21-RBAC-RECRUITMENT-CONTRACT.md
docs/V21-RBAC-RECRUITMENT-AUDIT.md
```

**Bloqueio:** esta é uma lista de descoberta, não um diff exaustivo de todos os DDLs Markdown contra o schema. O Bill deve fechar esse lote com o schema atual e os 14 `.sql` locais fora do histórico remoto listados em [CMS-SEO-RECONCILIATION-20261218.md](./CMS-SEO-RECONCILIATION-20261218.md). Não executar `supabase db push` com base nesta lista.
