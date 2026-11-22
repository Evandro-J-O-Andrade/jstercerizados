# AGENTE 03 — PORTAL CANDIDATO / SIDEBAR / ROUTING
**Missão:** abrir as funcionalidades realmente autorizadas ao candidato, sem transplantar seu portal para a área administrativa.

## Ownership
`src/modules/candidato/CandidatoRoutes/**`, `src/modules/candidato/CandidatoContainer/**`, `src/modules/candidato/CandidatoSidebar/**`, `src/modules/candidato/sidebar/**`, `src/modules/candidato/cellContract.ts`, `src/hooks/useNavigation.ts`, `src/repositories/navigation.repository.ts`, `src/types/navigation.ts`, e navegação inferior do candidato. Solicitar integração do `App.tsx` ao coordenador.

## Fatos
22 rotas de catálogo (`formacao` inclusive); catálogo remoto `candidate_portal_modules` tem 9 ativas, 3 para bottom nav. `useNavigation` só consome essas nove linhas. Dois keys do banco exigem grants não concedidos à role: favorites=`candidate_favorite_jobs.manage` e settings=`account.manage`, mas routes usam `jobs.read` e `account.update`.

## Trabalho
1. Canonicalizar `/candidato/*`; manter `/dashboard/admin-master/candidatos` para gestão administrativa e `/dashboard/recrutamento/candidatos` para recrutamento. Nunca tratar segmentos `/vagas` como `/:id` administrativo.
2. Registrar catálogo real de todas as 22 rotas; `CellRegistry` define capacidades, banco define visibilidade/ordem/desativação explícita. Distinguir registro **ausente** (pendência de cadastro/fallback seguro para rota elegível) de `is_active:false` (não mostrar).
3. Corrigir separação `permission_key` da ação específica; UI de favoritas não deve exigir gestão de favorita apenas para listar vagas, mas a operação de favoritar deve requerer autorização real no backend. Corrigir `account.manage` para permissões reais sem grants artificiais.
4. Apresentar sidebar completa das funcionalidades autorizadas; bottom nav compacta de 3–5 itens não substitui sidebar. Estados `loading`, `no links authorized` e `catalog load error` são diferentes; erro de query não resulta em menu vazio silencioso.
5. Acionar recalculo em login/logout, troca tenant, grants/session; validar audience/candidate identity; evitar itens que apontem para rota inexistente ou ainda não implementada (marcar explicitamente sem navegação falsa).
6. Gerar relatório de diffs entre 22 rotas, linhas remotas, chaves e concessões. Preparar SQL/seed **local** para registros ausentes, sem executar remoto; evitar duplicatas.
7. Testar sidebar, navegação por link, deep link, mobile, permissão retirada, DB sem catálogo, config desativada, rota admin indevida, isolamento de menu entre usuários.

## Saída
Código local, lista exata de menu por cenário, diffs route/menu/banco, screenshots E2E quando acessível e testes. Nunca exibir todos os 22 indiscriminadamente.
