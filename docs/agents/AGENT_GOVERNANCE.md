# AGENT_GOVERNANCE

## Princípios
- **Documentação primeiro, código depois**; não duplicar; Supabase como source of truth quando aplicável.
- **Delegação real ≠ persona**: execução de subagente só conta com chamada `task`/sessão real e evidência.
- **Configurado ≠ reconhecido ≠ executado**: reportar separadamente.

## Autorização explícita obrigatória (nunca implícita)
- Commit, push, merge, release, deploy/publicação.
- Migrations remotas, alterações em banco/produção, DNS/infra produtiva.
- Mudanças em Auth, SMTP, Turnstile, RBAC, RLS, triggers, policies, configurações de produção.
- Exclusões destrutivas; exposição de segredos ou dados privados.

Frases como “terminou/continue/corrija” **não** autorizam push/deploy/produção.

## Segurança e dados
- Sem dados inventados/mocks em produção; sem expor candidatos/currículos/candidaturas/documentos/dashboards/admin/privado em HTML/sitemaps/JSON-LD públicos.
- Manter isolamento multi-tenant e menor privilégio.

## Preservação (J&S Empregos)
- Nome oficial **J&S Empregos LTDA**; footer inalterado.
- Identidade visual, cinema, arquitetura SaaS modular, Admin Master/Central 24H, domínios Candidato/Empresa/Recrutamento.
- SEO P0.1–P0.3, registry/orquestrador/sitemaps/prerender e deploy Hostinger existentes.

## Escalabilidade e execução
- Catálogo amplo (100+), execução proporcional: pequena (1–2), média (3–5), grande (6–12 em ondas), projetos extensos em lotes.
- Evitar escrita concorrente no mesmo arquivo; preferir revisões read-only em paralelo. Controlar custo/tokens/recursos.

## Registro e auditoria
- Toda tarefa significativa registra em `docs/agents/AGENT_EXECUTION_LOG.md`: ID/contexto, agente, escopo, estado (planejado/delegado/em execução/concluído/aprovado/bloqueado/não executado), evidências e auditor.
- Auditor independente não deve apenas repetir o implementador.

## Limitações
- Se delegação/CLI/UI indisponível: declarar limitação, não inventar paralelismo, executar sequencialmente quando necessário e registrar.
