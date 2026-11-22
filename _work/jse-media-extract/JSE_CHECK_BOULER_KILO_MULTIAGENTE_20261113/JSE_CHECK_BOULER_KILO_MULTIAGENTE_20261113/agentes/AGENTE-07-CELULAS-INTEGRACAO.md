# AGENTE 07 — INTEGRAÇÃO DAS CÉLULAS / SIDEBAR DINÂMICA
**Missão:** distribuir a portaria compartilhada sem criar outro núcleo paralelo ou duplicar UI.

## Ownership
`src/core/cells/**` (em coordenação com Agente 02 para APIs compartilhadas), contratos/registries das células, `src/components/navigation/**`, `src/contexts/ModuleContext.tsx`, sidebars das outras células (não a sidebar Candidato do Agente 03). `App.tsx` só editado pelo coordenador após acordos.

## Trabalho
1. Inventariar as 26 células efetivamente registradas e seus lifecycle states. Não tratar arquivos de módulos como células reconhecidas sem registro.
2. Consumir contrato `canEnterCell` do Agent 02; Policy Engine é autoridade, CellRegistry é catálogo, DispatcherMaster resolve destino, sidebar só apresenta navegação autorizada.
3. Para cada célula: base route, required entry grants, scope, context, local sidebar, rotas, operações, tratamento de deny/error/loading, executores reais.
4. Corrigir `getAvailableModulesFromCellRegistry(effectiveScopes)` filtrando somente por escopo quando UI exibe módulos; passar permissões normalizadas ao resolver exposição, sem remover RLS/guards. Verificar ambiguidade de overload arrays `[]` e ['tenant','global'].
5. Remover duplicação de 'Todos os módulos/Início do módulo' dentro do conteúdo quando shell já apresenta a navegação; sem alterar layout público/cinema.
6. É obrigatório: admin master global, tenant admin, recrutamento, empresas, RH, media, suporte e candidato; demais por matriz e etapas. Não duplicar a navegação do portal pessoal dentro do Admin Master.
7. Auditar renome/aliases e rotas legadas com redirect bem delimitado; impedir `/dashboard/admin-master/candidatos/vagas` capturado como `/:id`.

## Saída
Matriz 26 células, patch local, testes cross-module/cross-tenant e registro dos módulos que ainda dependem de banco/funcionalidade pendente.
