/**
 * Manifesto da célula candidato — célula de primeira classe do SaaS.
 *
 * O Candidato não é mais um portal separado: é uma célula operacional
 * montada no shell compartilhado, com home em /dashboard/candidato.
 * O caminho /candidato permanece apenas como redirecionamento de
 * compatibilidade (CandidatoLegacyRedirect).
 *
 * Cada célula declara seu domínio, rotas, permissões e contratos.
 * O CellRegistry utiliza este manifesto para registrar a célula
 * sem conceder privilégios automaticamente.
 */

export const candidatoCellManifest = {
  id: 'candidato',
  name: 'Área do Candidato',
  domain: 'tenant',
  scope: 'tenant',
  profile: 'candidato',
  description:
    'Vagas, candidaturas, currículo e configurações do candidato.',
  homeRoute: '/dashboard/candidato',
  sidebarLabel: 'Área do Candidato',
  sidebarIcon: 'Briefcase',
  isGlobal: false,
  enabled: true,
} as const;
