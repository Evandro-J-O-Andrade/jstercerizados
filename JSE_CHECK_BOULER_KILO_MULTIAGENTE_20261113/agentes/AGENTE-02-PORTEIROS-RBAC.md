# AGENTE 02 — PORTEIRO CENTRAL / POLICY ENGINE / RBAC
**Missão:** garantir **um único contrato** para entrada em célula, entrada em rota e execução de ação; nunca liberar acesso por ausência de requisito.

## Ownership
`src/platform/router/ModuleRouter.tsx`, `src/core/permissions/modulePermissionMap.ts`, `src/components/auth/PermissionGuard.tsx`, `src/components/auth/ProtectedRoute.tsx`, `src/core/authorization/AuthorizationContract.ts` e novos contratos sob `src/core/authorization/`. Outras células consomem API, não duplicam decisões.

## P0 comprovado
`MODULE_PERMISSION_MAP` NÃO inclui `candidato`; `ModuleRouter` passa `''` ao `PermissionGuard`; este responde acesso negado sem requiredPermissions. Rota `/candidato/*` tem `ProtectedRoute allowedRoles=['candidato']`, mas o segundo porteiro bloqueia.

## Trabalho
1. Definir `AccessDecision {allowed, reason, context, correlationId}` com codes `UNAUTHENTICATED`, `CONTEXT_PENDING`, `TENANT_REQUIRED`, `CELL_DISABLED`, `PERMISSION_DENIED`, `AUTHORIZED`.
2. Separar `canEnterCell`, `canAccessRoute`, `canExecuteAction`, `canAccessRecord`. Ser explícito sobre páginas index/sem permissão individual: **a entrada do módulo continua protegida**, enquanto index pode ter `requiredPermissions: []`.
3. Consertar `candidato` no mapa com permissão legítima `candidates.self.read` e qualificação de contexto do portal quando apropriado. Não usar `|| ''` como fallback de autorização; contrato invalido falha fechado com erro diagnosticável. Conferir se usuários apenas candidatos devem ou não entrar sem corporate membership.
4. `PermissionGuard` com requirement vazio não pode permitir uma célula por engano. Definir modelo explícito de rota autenticada vs pública e ownership do Policy Engine; não introduzir `isAdminMaster ? true` solto.
5. Estado `loading` separado de `denied`, `error` separado de `empty`; no deny, 403 seguro sem redirect loops. Rotas diretas e sidebar usam mesmo resultado sem a sidebar representar barreira de segurança.
6. Segurança por tenant/role/permission effective scope, RLS no backend; não confiar em campo user_metadata nem service role no browser.
7. Testes de decisão de acesso, role legítima, cross-tenant, revoked, no permission, empty permission metadata, unknown cell, ROOT real, no loop e regressão de módulos existentes.

## Saída
API estável e testes + diff; contrato aprovado pelo coordenador antes dos agentes 03 e 07 integrarem. Sem migrações remotas.
