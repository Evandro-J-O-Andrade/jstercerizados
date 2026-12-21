/**
 * Catálogo único de navegação pública do portal J&S.
 *
 * Por que este arquivo existe: antes, o navbar, o menu inferior e o rodapé
 * mantinham arrays próprios de URLs. Qualquer página nova exigia três edições e
 * o portal rapidamente acumulava links repetidos ou inexistentes. Aqui ficam os
 * destinos reais e seus agrupamentos; os componentes apenas os apresentam.
 *
 * Regras de manutenção:
 * - Só cadastrar destinos que existam em `src/App.tsx`. Link que aponta para
 *   página inexistente é regressão de navegação, não "placeholder".
 * - Rótulos vêm do vocabulário comercial da J&S; não reescrever a identidade da
 *   empresa (J&S Empregos LTDA) nem criar marca alternativa.
 * - `isActivePath` é o único critério de destaque de rota ativa, para que
 *   navbar, drawer e rodapé concordem sobre rotas filhas (/blog/algum-slug).
 */
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Clock3,
  FileText,
  GraduationCap,
  Handshake,
  Home,
  Leaf,
  Mail,
  Newspaper,
  Package,
  Phone,
  Rss,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { CONTACTS } from './contacts';

const PUBLIC_WHATSAPP_URL = `https://wa.me/${CONTACTS.whatsapp}`;

/** Item de navegação com filhos opcionais (submenu desktop / accordion mobile). */
export interface PublicNavItem {
  /** Rótulo visível. */
  label: string;
  /** Destino interno absoluto ou canal externo oficial. */
  href: string;
  /** Ícone usado no drawer, menu inferior e agrupamentos. */
  icon: LucideIcon;
  /** Subitens; quando existe, o componente decide como apresentar. */
  children?: PublicNavItem[];
}

/**
 * Navegação principal do desktop: a barra mostra apenas estes destinos.
 *
 * COMPOSIÇÃO DEFINITIVA (decisão do proprietário, 2026-11-16): sete grupos —
 * Início, Vagas, Serviços, Empresas, Cursos, Conteúdos e **Contato**. Contato é
 * porta de entrada comercial e não pode desaparecer por falta de espaço: em
 * telas estreitas os rótulos viram ícone (com `title` + `aria-label`), nunca
 * `display:none`.
 *
 * REGRA: nenhum destino pode ser removido para ganhar espaço. Largura se
 * resolve com apresentação (ícone/tooltip/drawer), jamais com remoção de link.
 */
export const PUBLIC_PRIMARY_NAV: PublicNavItem[] = [
  { label: 'Início', href: '/', icon: Home },
  {
    label: 'Vagas',
    href: '/vagas/',
    icon: BriefcaseBusiness,
    children: [
      { label: 'Vagas', href: '/vagas/', icon: BriefcaseBusiness },
      { label: 'Candidatos', href: '/candidatos', icon: Users },
      {
        label: 'Cadastrar Currículo',
        href: '/trabalhe-conosco',
        icon: FileText,
      },
      {
        label: 'Processo Seletivo',
        href: '/processo-seletivo',
        icon: BookOpen,
      },
    ],
  },
  {
    label: 'Serviços',
    href: '/servicos',
    icon: Wrench,
    children: [
      { label: 'Todos os Serviços', href: '/servicos', icon: Wrench },
      {
        label: 'Assessoria em RH',
        href: '/servicos/assessoria-rh',
        icon: Users,
      },
      {
        label: 'Recrutamento e Seleção',
        href: '/servicos/recrutamento-selecao',
        icon: BriefcaseBusiness,
      },
      {
        label: 'Mão de Obra Temporária',
        href: '/servicos/mao-de-obra-temporaria',
        icon: Clock3,
      },
      {
        label: 'Mão de Obra Efetiva',
        href: '/servicos/mao-de-obra-efetiva',
        icon: UserCheck,
      },
      { label: 'Facilities', href: '/servicos/facilities', icon: Building2 },
      { label: 'Limpeza', href: '/servicos/facilities', icon: Sparkles },
      { label: 'Jardinagem', href: '/servicos/jardinagem', icon: Leaf },
      {
        label: 'Terceirização',
        href: '/servicos/terceirizacao',
        icon: Package,
      },
    ],
  },
  {
    label: 'Empresas',
    href: '/empresas',
    icon: Building2,
    children: [
      { label: 'Soluções para Empresas', href: '/empresas', icon: Building2 },
      {
        label: 'Divulgar Vaga',
        href: '/empresas/divulgar-vaga',
        icon: BriefcaseBusiness,
      },
      { label: 'Sobre Nós', href: '/sobre', icon: Home },
      { label: 'Clientes', href: '/clientes', icon: Handshake },
      { label: 'Parceiros', href: '/parceiros', icon: Handshake },
      { label: 'Fornecedores', href: '/fornecedores', icon: Package },
      // "Conteúdos para Empresas" aparece só aqui: repeti-lo no submenu
      // Conteúdos criaria dois caminhos de menu para o mesmo destino.
      {
        label: 'Conteúdos para Empresas',
        href: '/empresas/conteudos',
        icon: FileText,
      },
    ],
  },
  { label: 'Cursos', href: '/cursos', icon: GraduationCap },
  {
    label: 'Conteúdos',
    href: '/noticias',
    icon: Rss,
    children: [
      { label: 'Jornal J&S', href: '/noticias', icon: Rss },
      { label: 'Blog', href: '/blog', icon: Newspaper },
      { label: 'RH e Gestão', href: '/blog?categoria=RH', icon: Users },
      {
        label: 'Tendências',
        href: '/blog?categoria=Tend%C3%AAncias',
        icon: TrendingUp,
      },
    ],
  },
  {
    // Contato é o 7º grupo principal: link direto para /contato + acionador
    // próprio para o dropdown (o link nunca é substituído pelo submenu).
    label: 'Contato',
    href: '/contato',
    icon: Mail,
    children: [
      { label: 'Fale Conosco', href: '/contato', icon: Mail },
      { label: 'WhatsApp', href: PUBLIC_WHATSAPP_URL, icon: Phone },
      { label: 'Suporte', href: '/suporte', icon: BookOpen },
      { label: 'FAQ', href: '/faq', icon: BookOpen },
    ],
  },
];

/**
 * Destinos comerciais do menu inferior mobile. O atalho Menu, renderizado por
 * PublicBottomNavigation, abre o mesmo drawer do header (sem menu duplicado).
 */
export const PUBLIC_BOTTOM_NAV: PublicNavItem[] = [
  { label: 'Início', href: '/', icon: Home },
  { label: 'Vagas', href: '/vagas/', icon: BriefcaseBusiness },
  { label: 'Serviços', href: '/servicos', icon: Wrench },
  { label: 'Cursos', href: '/cursos', icon: GraduationCap },
];

/** Seções do drawer mobile, na ordem de leitura. */
export interface PublicNavSection {
  title: string;
  items: PublicNavItem[];
}

export const PUBLIC_DRAWER_SECTIONS: PublicNavSection[] = [
  {
    title: 'Empresas',
    items: [
      { label: 'Soluções para Empresas', href: '/empresas', icon: Building2 },
      {
        label: 'Divulgar Vaga',
        href: '/empresas/divulgar-vaga',
        icon: BriefcaseBusiness,
      },
      {
        label: 'Conteúdos para Empresas',
        href: '/empresas/conteudos',
        icon: FileText,
      },
    ],
  },
  {
    title: 'Candidatos',
    items: [
      { label: 'Candidatos', href: '/candidatos', icon: Users },
      {
        label: 'Cadastrar Currículo',
        href: '/trabalhe-conosco',
        icon: FileText,
      },
      {
        label: 'Processo Seletivo',
        href: '/processo-seletivo',
        icon: BookOpen,
      },
    ],
  },
  {
    title: 'Conteúdos',
    items: [
      { label: 'Jornal J&S', href: '/noticias', icon: Rss },
      { label: 'Blog e Guias', href: '/blog', icon: Newspaper },
      { label: 'Cursos', href: '/cursos', icon: GraduationCap },
    ],
  },
  {
    title: 'Institucional',
    items: [
      { label: 'Sobre a J&S', href: '/sobre', icon: Home },
      { label: 'Clientes', href: '/clientes', icon: Handshake },
      { label: 'Parceiros', href: '/parceiros', icon: Handshake },
      { label: 'Fornecedores', href: '/fornecedores', icon: Package },
    ],
  },
  {
    title: 'Atendimento',
    items: [
      { label: 'Contato', href: '/contato', icon: Mail },
      { label: 'WhatsApp', href: PUBLIC_WHATSAPP_URL, icon: Phone },
      { label: 'Suporte', href: '/suporte', icon: BookOpen },
      { label: 'FAQ', href: '/faq', icon: BookOpen },
    ],
  },
];

/**
 * Colunas do rodapé. O rodapé tem organização própria (não repete a ordem do
 * navbar) porque é uma superfície de leitura, não de conversão imediata.
 *
 * "RH e Gestão" e "Tendências" apontam para filtros reais da listagem do Blog,
 * que já conhece essas categorias; não existe página própria para elas.
 */
export interface PublicFooterColumn {
  title: string;
  items: PublicNavItem[];
}

export const PUBLIC_FOOTER_COLUMNS: PublicFooterColumn[] = [
  {
    title: 'Institucional',
    items: [
      { label: 'Sobre Nós', href: '/sobre', icon: Home },
      { label: 'Clientes', href: '/clientes', icon: Handshake },
      { label: 'Parceiros', href: '/parceiros', icon: Handshake },
      { label: 'Fornecedores', href: '/fornecedores', icon: Package },
      {
        label: 'Conteúdos para Empresas',
        href: '/empresas/conteudos',
        icon: FileText,
      },
    ],
  },
  {
    title: 'Soluções',
    items: [
      { label: 'Serviços', href: '/servicos', icon: Wrench },
      {
        label: 'Assessoria em RH',
        href: '/servicos/assessoria-rh',
        icon: Users,
      },
      {
        label: 'Recrutamento e Seleção',
        href: '/servicos/recrutamento-selecao',
        icon: BriefcaseBusiness,
      },
      {
        label: 'Mão de Obra Temporária',
        href: '/servicos/mao-de-obra-temporaria',
        icon: Clock3,
      },
      {
        label: 'Mão de Obra Efetiva',
        href: '/servicos/mao-de-obra-efetiva',
        icon: UserCheck,
      },
      { label: 'Facilities', href: '/servicos/facilities', icon: Building2 },
      // "Limpeza" usa o destino real do catálogo (`/servicos/facilities`),
      // o mesmo que o rodapé antigo usava. Não existe slug `/servicos/limpeza`;
      // criá-lo aqui produziria um link 404 dentro do rodapé.
      { label: 'Limpeza', href: '/servicos/facilities', icon: Sparkles },
      { label: 'Jardinagem', href: '/servicos/jardinagem', icon: Leaf },
      {
        label: 'Terceirização',
        href: '/servicos/terceirizacao',
        icon: Package,
      },
      {
        label: 'Divulgar Vaga',
        href: '/empresas/divulgar-vaga',
        icon: BriefcaseBusiness,
      },
    ],
  },
  {
    title: 'Carreira',
    items: [
      { label: 'Vagas', href: '/vagas/', icon: BriefcaseBusiness },
      { label: 'Candidatos', href: '/candidatos', icon: Users },
      {
        label: 'Cadastrar Currículo',
        href: '/trabalhe-conosco',
        icon: FileText,
      },
      {
        label: 'Processo Seletivo',
        href: '/processo-seletivo',
        icon: BookOpen,
      },
      { label: 'Cursos', href: '/cursos', icon: GraduationCap },
    ],
  },
  {
    title: 'Conteúdos',
    items: [
      { label: 'Jornal J&S', href: '/noticias', icon: Rss },
      { label: 'Blog', href: '/blog', icon: Newspaper },
      { label: 'RH e Gestão', href: '/blog?categoria=RH', icon: BookOpen },
      {
        label: 'Tendências',
        href: '/blog?categoria=Tend%C3%AAncias',
        icon: Newspaper,
      },
    ],
  },
  {
    title: 'Atendimento',
    items: [
      { label: 'Contato', href: '/contato', icon: Mail },
      { label: 'WhatsApp', href: PUBLIC_WHATSAPP_URL, icon: Phone },
      { label: 'Suporte', href: '/suporte', icon: BookOpen },
      { label: 'FAQ', href: '/faq', icon: BookOpen },
      { label: 'Entrar', href: '/entrar', icon: Users },
    ],
  },
];

/** Links legais preservados no rodapé (não entram nos agrupamentos comerciais). */
export const PUBLIC_LEGAL_LINKS: PublicNavItem[] = [
  { label: 'Política de Privacidade', href: '/privacidade', icon: FileText },
  { label: 'Termos de Uso', href: '/termos', icon: FileText },
];

/**
 * Destinos comerciais que merecem destaque como ação primária.
 * O navbar exibe no máximo dois: "Cadastrar Currículo" e "Divulgar Vaga".
 */
export const PUBLIC_PRIMARY_ACTIONS = {
  cadastrarCurriculo: '/trabalhe-conosco',
  divulgarVaga: '/empresas/divulgar-vaga',
} as const;

/**
 * Critério único de destaque de rota ativa.
 *
 * - Casamento exato vence (assim /empresas não fica "aceso" quando a rota é
 *   /empresas/conteudos, que tem item próprio).
 * - Sem casamento exato, descendência marca o pai (ex.: /blog/meu-artigo acende
 *   /blog; /cursos/portaria acende /cursos).
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';

  const [path, query] = href.split('?');
  // Destinos com filtro de listagem (ex.: /blog?categoria=RH) só acendem quando
  // o parâmetro realmente está presente, senão toda navegação em /blog ficaria
  // com dois itens destacados.
  if (query) {
    if (pathname !== path) return false;
    const params = new URLSearchParams(query);
    for (const [key, value] of params) {
      if (new URLSearchParams(window.location.search).get(key) !== value)
        return false;
    }
    return true;
  }

  return pathname === path || pathname.startsWith(`${path}/`);
}
