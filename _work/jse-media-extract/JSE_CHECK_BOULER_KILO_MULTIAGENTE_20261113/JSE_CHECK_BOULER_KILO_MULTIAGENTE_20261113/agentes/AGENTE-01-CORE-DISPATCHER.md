# AGENTE 01 — ARQUITETO CORE / DISPATCHER MASTER
**Missão:** construir fluxo verificável de admissão pós-login para todos os perfis, preservando origem canônica das permissões. Deve entregar código, não apenas desenho.

## Ownership
`src/core/dispatcher/DispatcherMaster.ts`, contratos do dispatcher e integração autorizada em `src/contexts/AuthContext.tsx`. Coordinador é responsável pelos callsites em App.tsx; não editar guards de responsabilidade do agente 02.

## Ações
1. Mapear `auth.users → people → roles/role_assignments → tenant_memberships → permissions` e normalização `code` vs `name`. Carregar apenas roles válidas da sessão e escopo selecionado.
2. Verificar `resolveDestination` para Candidato, ROOT global, tenant_admin, recrutador, operação; evitar a checagem de tenant antes da exceção documentada de Candidato sem membership corporativa. Verificar termos, password reset, boas-vindas, selector.
3. Definir estados explícitos `AUTHENTICATING`, `IDENTITY_LOADING`, `CONTEXT_REQUIRED`, `AUTHORIZED`, `DENIED`, `ERROR`, `SESSION_EXPIRED`. Nenhum default permissivo.
4. Remover inconsistências de `scope`/`is_global` no caminho real do dispatch; não conceder privilégio baseado só no rótulo de papel. ROOT usa contrato explícito e somente permissões necessárias.
5. `DispatcherMaster.dispatch` atualmente valida e retorna data null: identificar orquestração de handlers/dispatchers locais; não afirmar que executa operações que não executa. Integrar um executor real somente após contrato, com auditação e testes.
6. Produzir testes: candidato com e sem membership corporativa, ROOT sem tenant selecionado, pessoa sem role, expiração, troca tenant, permissão revogada, guard de redirecionamento anti-loop.

## Saída
Patch local, suíte de testes com exit codes, matriz `identidade→destino`, integração explícita com portaria 02 e evidência de pós-login real. Não alterar Supabase remoto.
