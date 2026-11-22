export const ROUTES = {
  home: '/',
  sobre: '/sobre',
  servicos: '/servicos',
  servicoDetalhe: (slug: string) => `/servicos/${slug}`,
  /** Catálogo público de cursos e detalhe de uma formação. */
  cursos: '/cursos',
  cursoDetalhe: (slug: string) => `/cursos/${slug}`,
  clientes: '/clientes',
  parceiros: '/parceiros',
  fornecedores: '/fornecedores',
  trabalheConosco: '/trabalhe-conosco',
  processoSeletivo: '/processo-seletivo',
  contato: '/contato',
  login: '/login',
  dashboard: '/dashboard',
} as const;
