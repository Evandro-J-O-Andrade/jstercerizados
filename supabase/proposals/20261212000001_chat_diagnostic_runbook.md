# Runbook — diagnósticos somente leitura do contrato canônico de chat

**Estado:** aguardando autorização específica e executor com conexão de
leitura ao projeto `okxqfyoqbhcmflpurfrw`. Nenhuma execução remota foi feita
pelo agente nesta worktree. Ambos os SQLs já são `BEGIN TRANSACTION READ
ONLY` com `statement_timeout`; não leem conteúdo de mensagens nem dados
pessoais (o complementar devolve só vocabulário/agregados e, para as salas
com JSON em `status`, apenas prefixo + chaves do JSON).

## 1. Executar (nesta ordem, em conexão autorizada de leitura)

1. `jse-chat-schema-readonly-2026-12-10.sql` (catálogo completo: colunas,
   constraints, policies, grants tabela/coluna, triggers, publicações,
   índices, replica identity, versão PG).
2. `jse-chat-canonical-evidence-2026-12-12.sql` (vocabulário real de
   `status`/`type`/`sender_type`, JSON-legado classificado, helpers de
   membership, agregados de participantes).

Devolver os JSONs de saída integrais (conferir antes de compartilhar:
retornam definições de catálogo; não devem conter conteúdo de negócio).

## 2. Mapa saída → matriz/decisão

| Saída                                                               | Matriz                      | Fecha/decide                                                                                                                                             |
| ------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `relations[].columns` (3 tabelas)                                   | A1–A5, B1–B4, participantes | Tipos/`NOT NULL`/defaults reais; se `type` for `NOT NULL` sem default, define o que `create-chat-room` deve gravar; colunas reais de `chat_participants` |
| `relations[].constraints`                                           | B2, E2, E3                  | CHECK real de `sender_type` (valores permitidos) e de `status` (se existe/`validated`)                                                                   |
| `status_values` + `json_status_object_keys` (complementar)          | E2, reconciliação §5        | Vocabulário de fila/encerramento; confirmação/classificação das 3 salas JSON **sem tocar nelas**                                                         |
| `type_values` (complementar)                                        | A3, criação de sala         | Valor válido para sala de suporte humano                                                                                                                 |
| `sender_type_values` (complementar)                                 | B2/B5                       | Valores reais e padrão com/sem `sender_person_id` por tipo                                                                                               |
| `relations[].policies`                                              | C2–C3                       | Nomes/expressões instalados; plano explícito de remoção/substituição (nunca `DROP` presumido)                                                            |
| `visible_table_grants` + `visible_column_grants`                    | C4                          | Grants efetivos `anon`/`authenticated`, incl. colunas de autoria                                                                                         |
| `membership_functions` + colunas de `tenant_memberships`/`people`   | C1                          | Helper efetivo (`is_tenant_member`?) e cadeia `person_id` final                                                                                          |
| `participants_evidence` (agregados)                                 | H (atribuição)              | Se participantes são o vínculo real de operador                                                                                                          |
| `relations[].triggers` (função/owner/`prosecdef`/`proconfig`)       | E1                          | Trigger(s) reais de `updated_at` sobre o canônico                                                                                                        |
| `supabase_realtime_publication_tables` + `relations[].publications` | D1/D3                       | Confirmar ausência e preparar etapa gated de publicação                                                                                                  |

## 3. Critério de fechamento do diagnóstico

- [ ] Policies/grants instalados das 3 tabelas anexados e confrontados com a proposta canônica (P1).
- [ ] Vocabulário `status`/`type`/`sender_type` anexado; valores de fila e encerramento **decididos** (P2).
- [ ] Helper de membership efetivo identificado (P3).
- [ ] Decisões §4.6 da reconciliação registradas (janela do token, liberação por supervisor, valor de `type`).
- [ ] Matriz atualizada linha a linha (sair de `PENDENTE-CATÁLOGO` só com saída anexada).

## 4. Depois do diagnóstico (ordem mantida, cada etapa com autorização própria)

1. Adaptar backend/hook/repository/tipos ao canônico (reconciliação §6).
2. SEO/CMS: publicar **uma** página regional real aprovada (conteúdo
   diferenciado), rodar build e verificar página pública + sitemap + CSV
   servido + manifest servido (hoje: CSV não é gerado pelo pipeline —
   implementar a geração ou aposentar a promessa no painel).
3. Homologação P4: 2 visitantes × 2 operadores × 2 tenants.
