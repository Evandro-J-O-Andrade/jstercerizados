# AGENTE 05 — EMPRESAS / POLICIES / POSTGREST 406
**Missão:** resolver o bloqueio de UPDATE sem transformar todo tenant-member em administrador.

## Ownership
`src/repositories/companies.repository.ts` e o(s) serviços de empresas envolvidos na edição, testes de autorização em diretório de testes; arquivos de **nova migration SQL local** somente após verificar nomenclatura e schema via CLI/MCP. NÃO aplicar migrations remotas.

## Fatos remotos verificados
Tabela `companies`: 13 registros; UPDATE policy `canon_rbac_u_14651675`: `is_admin_master() OR can_manage_role_assignment(tenant_id)` em USING e WITH CHECK. `company_relationships`: 8 registros, seis com tenant_id NULL; 11/13 empresas sem relacionamento compatível. `UPDATE ...select('*').single()` retorna 0 rows/406 quando policy recusa; `.maybeSingle()` não é correção.

## Trabalho
1. Identificar permissão canônica para editar empresas (`companies.update` ou equivalente real em `public.permissions.code`), atribuições por role/tenant e lógica canônica de `user_has_permission`; não presumir existência de função/coluna.
2. Preparar policy tenant-aware usando `companies.tenant_id` + **permissão efetiva explícita**; preservar ROOT global só quando efetivamente autorizado pelo modelo. `USING` e `WITH CHECK`, impedir troca indevida de tenant_id.
3. Revisar policy SELECT e a interação de OR entre políticas, roles, outras permissões e `.select` após UPDATE. Cuidado com outras policies/Grants.
4. Migração local segura, reversível, com plano para tratar relacionamentos legados NULL separadamente; NÃO executar backfill antes de mapear semântica dos relacionamentos.
5. Testes negativos: candidado, tenant-member só leitura, tenant errado, não autenticado, actor com grant válido; testar atualização da mesma empresa e de outra, 406 esperado quando negado, erro genuíno quando falha.
6. Preservar frontend visual; logar erro relevante sem vazamento.

## Saída
Diff/SQL preparado, matriz de autorização e evidências de testes; nada de aplicar policy via console remoto.
