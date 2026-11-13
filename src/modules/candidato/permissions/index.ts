/**
 * Permissões da célula Candidato — mapeamento funcional -> código RBAC real.
 *
 * Revisão documental (estado verificado em public.permissions):
 * - Códigos REAIS no banco: candidates.self.read, candidates.self.update,
 *   jobs.read, applications.read, candidate_job_alerts.manage,
 *   candidate_documents.read, notifications.read, account.read, account.update.
 * - NÃO existem no banco: `account.manage`, `candidate_favorite_jobs.manage`.
 *   Esses dois constam apenas em `public.candidate_portal_modules` e serão
 *   corrigidos por migration própria (fora do escopo desta célula). Por isso
 *   não são referenciados aqui e não devem ser inventados como permissões.
 *
 * Cada entrada abaixo usa exclusivamente códigos confirmados como reais.
 */
export const CANDIDATO_PERMISSIONS = {
  /** Dashboard/home da célula (auto-leitura do candidato). */
  dashboard: 'candidates.self.read',
  /** Listagem/visualização de vagas públicas. */
  vagas: 'jobs.read',
  /** Recomendações de vagas (leitura de vagas). */
  vagasRecomendadas: 'jobs.read',
  /** Busca de vagas (leitura de vagas). */
  buscarVagas: 'jobs.read',
  /** Candidaturas do próprio candidato. */
  candidaturas: 'applications.read',
  /**
   * Vagas favoritas. Usa `jobs.read` (real); gestão dedicada de favoritos
   * (`candidate_favorite_jobs.manage`) não existe em public.permissions.
   */
  favoritas: 'jobs.read',
  /** Alertas de vagas do candidato (gestão própria). */
  alertas: 'candidate_job_alerts.manage',
  /** Currículo (auto-leitura). */
  curriculo: 'candidates.self.read',
  /** Experiência profissional (auto-leitura). */
  experiencia: 'candidates.self.read',
  /** Formação acadêmica (auto-leitura). */
  formacao: 'candidates.self.read',
  /** Cursos (auto-leitura). */
  cursos: 'candidates.self.read',
  /** Habilidades (auto-leitura). */
  habilidades: 'candidates.self.read',
  /** Idiomas (auto-leitura). */
  idiomas: 'candidates.self.read',
  /** Documentos do candidato. */
  documentos: 'candidate_documents.read',
  /** Preferências (auto-atualização do perfil/candidato). */
  preferencias: 'candidates.self.update',
  /** Dados de conta (leitura). */
  conta: 'account.read',
  /** Perfil do candidato (auto-leitura). */
  perfil: 'candidates.self.read',
  /** Entrevistas vinculadas às candidaturas. */
  entrevistas: 'applications.read',
  /** Histórico de candidaturas/processos. */
  historico: 'applications.read',
  /** Notificações do candidato. */
  notificacoes: 'notifications.read',
  /** Configurações de conta (atualização). */
  configuracoes: 'account.update',
} as const;

export type CandidatoPermission =
  (typeof CANDIDATO_PERMISSIONS)[keyof typeof CANDIDATO_PERMISSIONS];
