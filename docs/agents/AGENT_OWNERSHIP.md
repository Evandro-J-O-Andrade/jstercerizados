# AGENT_OWNERSHIP

Fronteiras de responsabilidade (orientação para delegação; coordenador atribui escopo explícito por tarefa).

| Domínio | Agentes principais | Caminhos típicos | Regra |
|---|---|---|---|
| Coordenação | `jse-master` | docs/agents/**, planejamento | Triagem, delegação, integração, registro; sem editar implementação fora do plano |
| Arquitetura/Core | 01-arquitetura-core-* | src/core/**, src/modules/**, src/platform/** | Contratos e fronteiras; não quebrar tenancy/RBAC |
| Frontend/UX | 02-frontend-* | src/components/**, src/pages/**, src/modules/**/*.tsx | Preservar identidade visual/cinema; mudanças mínimas |
| Backend/Server | 03-backend-* | server.js, functions/**, src/services/**, src/repositories/** | Sem expor segredos; validar entradas |
| Supabase/DB | 04-supabase-postgresql-* + `01-db-architect` (legado) | supabase/**, docs/supabase/** | **Sem migrations remotas/aplicar sem autorização**; RLS/tenant |
| Segurança | 05-seguranca-* + `02-security-auditor` (legado) | transversal | Preferir read-only/auditoria; evidências, sem mascarar riscos |
| SEO/Indexação | 06-seo-indexacao-* + `08-performance-seo` (legado) | index.html, public/**, scripts/*seo*|*prerender*|*sitemap*, src/seo/**, src/components/ui/SEO.tsx, src/utils/schema.ts | Sem dados inventados/privados; paridade HTML↔React↔sitemap |
| Blog/CMS | 07-blog-cms-* | src/pages/Blog*, conteúdo público | Apenas conteúdo real/publicado/autorizado |
| Recrutamento/RH | 08-recrutamento-rh-* | src/modules/recrutamento/**, src/modules/rh/** | Privacidade de candidatos; elegibilidade |
| Candidatos/Empresas | 09-candidatos-empresas-* | portais externos | Sem expor dados privados em rotas públicas |
| Financeiro/Comercial | 10-financeiro-comercial-* | módulos comercial/financeiro/CRM | Consistência e trilha |
| Operações/Central 24H | 11-central24h-operacoes-* | admin-master, central-24h, operacoes | Preservar Admin Master/Central 24H |
| IA/Automações | 12-ia-automacoes-* | integracoes, n8n, functions | Segurança de webhooks/segredos/idempotência |
| Testes/QA | 13-testes-qualidade-* + `09-qa-engineer` (legado) | src/__tests__/**, vitest/playwright | Evidência real de execução |
| DevOps/Publicação | 14-devops-publicacao-* | package.json, vite.config*, scripts/** | **Sem deploy/infra/DNS sem autorização** |
| Documentação/Auditoria | 15-documentacao-auditoria-* | docs/**, AGENTS.md, .kilo/** | Rastreabilidade; distinguir configurado vs executado |

## Conflitos e escrita
- Um implementador por arquivo/área por vez. Revisores/auditores em paralelo (read-only) quando seguro.
- Em caso de colisão, `jse-master` decide ordem e integra.
