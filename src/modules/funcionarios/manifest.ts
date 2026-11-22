/**
 * Manifesto da célula `funcionarios` — autoatendimento do colaborador.
 *
 * Cada célula declara domínio, escopo, home e rótulos de navegação. O
 * `CellRegistry` usa este manifesto para registrar a célula SEM conceder
 * privilégios automaticamente: as permissões continuam sendo as de
 * `permissions/index.ts` e a linha visível é decidida pela RLS.
 */

export const funcionariosCellManifest = {
  id: 'funcionarios',
  name: 'Funcionários',
  domain: 'tenant',
  scope: 'tenant',
  profile: 'funcionario',
  description:
    'Área do colaborador: seus dados funcionais, documentos, contrato e jornada.',
  homeRoute: '/dashboard/funcionarios/painel',
  sidebarLabel: 'Funcionários',
  sidebarIcon: 'UserRound',
  isGlobal: false,
  enabled: true,
} as const;