/**
 * Galeria "Conheça o ambiente de trabalho" por categoria profissional.
 *
 * Fonte: `JSE_GALERIAS_INSIDER_STAGE_03_WEBP.zip` — `manifesto.json`, campo
 * `arquivos` (categoria, arquivo, alt_sugerido, largura, altura). Os alt abaixo
 * são os textos do próprio manifesto, não invenção deste módulo.
 *
 * Regras aplicadas:
 *  - todas as imagens são ilustrativas (`illustrative`), nunca registro de
 *    instalações ou colaboradores da contratante;
 *  - nenhuma imagem é reaproveitada entre profissões diferentes: cada
 *    categoria tem seu próprio conjunto;
 *  - quando a categoria não possui acervo, o resolvedor devolve vazio e a
 *    seção não é renderizada (lacuna explícita em vez de foto errada).
 *
 * Este módulo é só dado. A seleção é feita pelo resolvedor canônico
 * `resolveVacancyGallery` em `vacancyVisual.ts`.
 */

export interface VacancyGalleryImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const LAMINACAO: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/laminacao/insider-01-processo-operador.webp',
    alt: 'Operador com proteção auditiva aplicando laminado de madeira em máquina industrial',
    width: 1500,
    height: 844,
  },
  {
    src: '/images/vagas/galerias/laminacao/insider-02-alimentacao-da-laminadora.webp',
    alt: 'Profissional conduzindo lâmina de revestimento em equipamento de laminação',
    width: 1500,
    height: 844,
  },
  {
    src: '/images/vagas/galerias/laminacao/insider-03-linha-de-laminacao.webp',
    alt: 'Trabalhador acompanhando processo de laminação em fábrica de móveis',
    width: 1500,
    height: 844,
  },
  {
    src: '/images/vagas/galerias/laminacao/insider-04-cena-1.webp',
    alt: 'Operador conduzindo painel laminado entre cilindros metálicos',
    width: 836,
    height: 470,
  },
];

const MARCENARIA: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/producao-marcenaria/insider-01-linha-de-producao.webp',
    alt: 'Colaborador e área de operação em fábrica industrial',
    width: 1122,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/producao-marcenaria/insider-02-operador-de-producao.webp',
    alt: 'Profissional de produção em ambiente industrial',
    width: 965,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/producao-marcenaria/insider-03-operador-madeira.webp',
    alt: 'Trabalhador manipulando painel de madeira em linha de acabamento',
    width: 1500,
    height: 1000,
  },
  {
    src: '/images/vagas/galerias/producao-marcenaria/insider-04-painel-de-mdf.webp',
    alt: 'Operador de marcenaria preparando painel para acabamento',
    width: 1500,
    height: 1000,
  },
];

const ADMINISTRATIVO_RH: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/administrativo-rh/insider-01-escritorio-organizado.webp',
    alt: 'Profissional administrativa trabalhando em computador em escritório',
    width: 1274,
    height: 822,
  },
  {
    src: '/images/vagas/galerias/administrativo-rh/insider-02-selecao-de-candidatos.webp',
    alt: 'Entrevista profissional entre recrutadora e candidato em escritório',
    width: 1122,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/administrativo-rh/insider-03-recrutadora.webp',
    alt: 'Profissional de recrutamento durante entrevista de emprego',
    width: 965,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/administrativo-rh/insider-04-equipe-corporativa.webp',
    alt: 'Equipe de profissionais de diferentes áreas reunida em escritório',
    width: 1122,
    height: 724,
  },
];

const FACILITIES: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/limpeza-facilities/insider-01-limpeza-de-superficie.webp',
    alt: 'Profissional higienizando superfície em instalação comercial',
    width: 1122,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/limpeza-facilities/insider-02-equipamentos-de-higienizacao.webp',
    alt: 'Auxiliar de limpeza com equipamentos de proteção em ambiente corporativo',
    width: 965,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/limpeza-facilities/insider-03-limpeza-corporativa.webp',
    alt: 'Trabalhadora limpando bancada em ambiente de escritório',
    width: 1122,
    height: 724,
  },
];

const PORTARIA: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/portaria-seguranca/insider-01-portaria-entrada.webp',
    alt: 'Controlador de acesso em entrada de prédio corporativo',
    width: 1122,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/portaria-seguranca/insider-02-controle-de-acesso.webp',
    alt: 'Profissional de portaria em posto de controle de entrada',
    width: 965,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/portaria-seguranca/insider-03-vigilancia-na-portaria.webp',
    alt: 'Vigilante em uniforme próximo a catracas de acesso',
    width: 1122,
    height: 724,
  },
];

const LOGISTICA: readonly VacancyGalleryImage[] = [
  {
    src: '/images/vagas/galerias/operacional-logistica/insider-01-supervisao-de-estoque.webp',
    alt: 'Supervisor com tablet acompanhando operação em armazém',
    width: 1122,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/operacional-logistica/insider-02-equipe-operacional.webp',
    alt: 'Profissional de gestão operacional em ambiente de trabalho',
    width: 965,
    height: 724,
  },
  {
    src: '/images/vagas/galerias/operacional-logistica/insider-03-gestao-de-armazem.webp',
    alt: 'Equipe de logística acompanhando tarefas em armazém',
    width: 1122,
    height: 724,
  },
];

/** Conjunto padrão por categoria inferida da vaga. */
export const VACANCY_GALLERY_BY_CATEGORY: Record<string, readonly VacancyGalleryImage[]> = {
  rh: ADMINISTRATIVO_RH,
  administrativo: ADMINISTRATIVO_RH,
  atendimento: ADMINISTRATIVO_RH,
  facilities: FACILITIES,
  portaria: PORTARIA,
  logistica: LOGISTICA,
};

/**
 * Conjuntos por família de cargo, avaliados antes da categoria para separar
 * laminação de marcenaria/produção — ambas caem em `industria`, mas são
 * profissões distintas e não podem compartilhar as mesmas quatro fotos.
 * Mecânica, elétrica, pintura e tecnologia ficam de fora de propósito: o
 * manifesto do Stage 03 registra que essas profissões ainda não têm acervo.
 */
export const VACANCY_GALLERY_BY_SLUG: readonly {
  slugPattern: RegExp;
  images: readonly VacancyGalleryImage[];
}[] = [
  { slugPattern: /laminacao|laminador/, images: LAMINACAO },
  { slugPattern: /marcenaria|marceneir|producao/, images: MARCENARIA },
];
