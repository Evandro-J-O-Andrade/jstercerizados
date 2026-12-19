# Auditoria individual de migrations — 2026-12-19

## Escopo e segurança

Auditoria somente de leitura do registro `supabase_migrations.schema_migrations` do projeto configurado e dos snapshots SQL locais. Foram consultadas 149 versões remotas; **nenhuma migration foi aplicada, revertida ou editada no banco**. As versões aplicadas remotamente foram comparadas pelo nome e pelo conteúdo de `statements` (MD5 de conteúdo, byte a byte ou statements normalizados conforme o registro). O MD5 é usado aqui somente para igualdade de conteúdo, não como assinatura de segurança.

Os documentos [MIGRATION-AUDIT-20260901.md](../../supabase/migrations/MIGRATION-AUDIT-20260901.md), [ALLOWLIST.md](../../supabase/ALLOWLIST.md) e [GAP-MATRIX.md](../../supabase/GAP-MATRIX.md) são históricos (01–02/09). A regra “não reaplicar migrations já refletidas no Supabase” continua válida; para estado aplicado em 19/12, o registro remoto atual é a fonte mais recente. Nenhum conflito foi resolvido por aplicar SQL.

## Snapshots locais sem rastreamento no início da auditoria

| Versão         | Nome                                                               | Estado remoto            | Comparação de conteúdo                           | Commit        |
| -------------- | ------------------------------------------------------------------ | ------------------------ | ------------------------------------------------ | ------------- |
| 20261014042747 | `p0_revoke_unsafe_truncate_grants`                                 | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014042826 | `p0_harden_postgres_default_public_table_privileges`               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014042835 | `p0_harden_public_function_search_paths`                           | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014042958 | `v21_candidate_preferences_and_courses_module`                     | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043030 | `p0_restrict_internal_security_definer_rpcs`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043106 | `v21_courses_permission_catalog_and_admin_roles`                   | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043119 | `p0_restrict_trigger_function_client_execute`                      | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043130 | `p0_remove_non_application_table_privileges`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043217 | `v21_unify_application_recruitment_contract`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043306 | `p0_restrict_trigger_only_function_rpcs`                           | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043334 | `v21_index_new_module_foreign_keys`                                | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043407 | `p0_secure_public_services_invoker_view`                           | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043444 | `p0_bind_permission_introspection_to_current_identity`             | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043526 | `v21_reconcile_canonical_chat_room_contract`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043628 | `p0_revoke_anonymous_direct_table_writes`                          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043730 | `p0_enforce_canonical_core_and_finance_rbac`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043745 | `p0_finance_read_rbac_and_assistant_least_privilege`               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043758 | `p0_restrict_candidate_bootstrap_trigger_rpc`                      | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043821 | `v21_enforce_course_module_tenant_consistency`                     | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043837 | `v21_enforce_application_tenant_and_pipeline_consistency`          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043858 | `p0_canonical_role_assignment_expiration`                          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043911 | `p0_restrict_identity_assignment_visibility`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043926 | `p0_revoke_unsafe_storage_table_privileges`                        | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014043951 | `v21_harden_course_progress_and_actor_integrity`                   | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044001 | `v21_bind_course_audit_actor_to_authenticated_person`              | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044054 | `v21_index_finance_recruitment_identity_foreign_keys`              | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044434 | `p0_add_module_permission_guards_to_tenant_write_policies`         | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044515 | `p0_guard_parent_scoped_tenant_writes`                             | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044529 | `v21_make_application_status_history_database_owned`               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044617 | `v21_canonical_application_status_and_transition_guards`           | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044733 | `p0_restrict_people_visibility_to_self_and_authorized_tenant`      | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044847 | `p0_authorize_domain_event_rpc_and_actor`                          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044858 | `p0_guard_event_participant_updates`                               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014044949 | `v21_protect_immutable_application_identity`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014045002 | `v21_index_composite_tenant_foreign_keys`                          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014045809 | `reconcile_missing_finance_bank_accounts_cash_flows`               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014045849 | `p0_remove_legacy_tenant_member_write_policy_bypass`               | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014045904 | `p0_remove_legacy_member_write_policies_with_rbac_guards`          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014045929 | `p0_lock_identity_and_tenant_settings_writes_to_authorized_admins` | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261014050002 | `v21_enforce_finance_tenant_consistency_for_bank_and_cash_flow`    | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261026105124 | `harden_avatar_and_private_document_storage`                       | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261101023853 | `current_person_id_auth_uid_only`                                  | APPLIED · exact          | remote statements MD5 = local raw MD5            | 55bb718f      |
| 20261113000002 | `rh_3_1_schema_alignment`                                          | LOCAL_ONLY · not applied | no version in remote registry                    | not committed |
| 20261211000001 | `chat_permissions`                                                 | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261212000002 | `service_areas`                                                    | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261213000001 | `admin_tenant_management`                                          | LOCAL_ONLY · not applied | no version in remote registry                    | not committed |
| 20261216000001 | `public_courses_catalog`                                           | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261216000002 | `chat_participant_rls`                                             | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261216000003 | `public_support_session_columns`                                   | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261216000004 | `support_chat_role_permissions`                                    | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261216000005 | `revoke_chat_function_anon`                                        | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261216000006 | `chat_message_participant_only`                                    | APPLIED · exact          | remote statements MD5 = normalized statement MD5 | 27086b59      |
| 20261217075224 | `regional_municipalities`                                          | APPLIED · exact          | remote statements MD5 = local raw MD5            | 27086b59      |
| 20261217075247 | `regional_municipalities_seed`                                     | APPLIED · exact          | remote statements MD5 = local raw MD5            | 27086b59      |

## Exceções e pendências

| Arquivo/versão                                                     | Estado remoto  | Decisão                                                                                                                                                         |
| ------------------------------------------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `supabase/migrations/20261113000001_rh_3_1_schema_alignment.sql`   | versão ausente | Já estava deletado na worktree; a exclusão não foi staged nem commitada. Não restaurado sem reconciliação documental.                                           |
| `supabase/migrations/20261113000002_rh_3_1_schema_alignment.sql`   | não aplicada   | Permanece local e fora do commit; precisa revisão semântica e autorização antes de integrar ou executar.                                                        |
| `supabase/migrations/20261213000001_admin_tenant_management.sql`   | não aplicada   | Permanece local e fora do commit; precisa revisão semântica e autorização antes de integrar ou executar.                                                        |
| `20261216233927_legal_acceptances_self_insert.sql` (cópia na raiz) | aplicada       | Cópia raiz preservada. A snapshot canônica em `supabase/migrations/` foi alinhada ao conteúdo remoto no commit `48277497`; ambos os arquivos locais permanecem. |
| `supabase/migrations/20261218060158_cms_seo_p0_consolidated.sql`   | aplicada       | Snapshot já commitado em `eb1a3b9e`; SHA-256 local coincide com a referência CMS registrada.                                                                    |
| `supabase/proposals/**`                                            | propostas      | Mantidas fora da trilha de migrations aplicadas; não foram executadas nem staged.                                                                               |

## Decisão de integração

- **52 snapshots aplicados e com conteúdo idêntico** foram adicionados em dois commits locais, separados por domínio: `55bb718f` (42 de hardening/segurança) e `27086b59` (10 de Chat, serviços, cursos e municípios).
- A migration legal já existente foi alinhada sem mudança semântica: somente uma linha em branco removida para corresponder ao conteúdo remoto; o arquivo duplicado da raiz foi preservado.
- As duas migrations não aplicadas e a exclusão de `20261113000001` não foram incluídas. Nenhum comando `db push`, aplicação, rollback ou escrita remota foi executado.
