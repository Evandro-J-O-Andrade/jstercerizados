/** Assets ilustrativos SEM texto embutido. Mantenha identidade e títulos no HTML. */
const folder = '/images/editorial-js';
export const editorialAssets = {
  hero: `${folder}/equipe-profissional-carreira.webp`,
  jornal: `${folder}/mercado-trabalho-reuniao.webp`,
  curriculo: `${folder}/curriculo-planejamento-carreira.webp`,
  entrevista: `${folder}/entrevista-emprego-recrutamento.webp`,
  primeiroEmprego: `${folder}/primeiro-emprego-estudante.webp`,
  processoSeletivo: `${folder}/processo-seletivo-entrevista.webp`,
  linkedin: `${folder}/networking-mercado-trabalho.webp`,
  cursos: `${folder}/qualificacao-profissional-estudos.webp`,
  rh: `${folder}/gestao-pessoas-reuniao.webp`,
  empresas: `${folder}/empresas-negocios-equipe.webp`,
  tendencias: `${folder}/tendencias-mercado-equipes.webp`,
  facilities: `${folder}/facilities-equipe-operacional.webp`,
  vagas: `${folder}/vagas-entrevista-profissional.webp`,
  legislacao: `${folder}/legislacao-trabalhista-negocios.webp`,
} as const;

export const topicImages: Record<string, string> = {
  'currículo profissional': editorialAssets.curriculo,
  'entrevista de emprego': editorialAssets.entrevista,
  'primeiro emprego': editorialAssets.primeiroEmprego,
  'processo seletivo': editorialAssets.processoSeletivo,
  'linkedin e oportunidades': editorialAssets.linkedin,
  'cursos e qualificação': editorialAssets.cursos,
  'rh e gestão de pessoas': editorialAssets.rh,
  'empresas e negócios': editorialAssets.empresas,
  'tendências do mercado': editorialAssets.tendencias,
  'facilities e terceirização': editorialAssets.facilities,
  'vagas e oportunidades': editorialAssets.vagas,
  'legislação e direitos trabalhistas': editorialAssets.legislacao,
};
