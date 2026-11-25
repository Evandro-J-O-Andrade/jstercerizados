import { COMPANY } from './company';
import { STATIC_SEO_PAGES } from '@/seo/registry';

export interface PageSEO {
  title: string;
  description: string;
  keywords?: string[];
  path: string;
  h1?: string;
}

const base: Record<string, PageSEO> = {
  '/': {
    title: `${COMPANY.name} — Assessoria em RH, Recrutamento, Mão de Obra e Facilities em Poá/SP`,
    description:
      'Assessoria em RH, recrutamento e seleção, mão de obra temporária e efetiva, terceirização e facilities em Poá/SP. Mais eficiência para sua empresa.',
    keywords: [
      'assessoria em RH',
      'recrutamento',
      'seleção de pessoas',
      'mão de obra',
      'facilities',
      'terceirização',
      'vagas de emprego',
      'vagas em Poá',
      'empregos Poá SP',
    ],
    path: '/',
  },
  '/vagas': {
    title: `Vagas de Emprego em Poá/SP — Seu talento encontra novas oportunidades | ${COMPANY.name}`,
    description:
      'Portal de vagas da J&S Empregos em Poá/SP: busque oportunidades por cargo, cidade, contrato e modalidade e candidate-se às vagas disponíveis.',
    keywords: [
      'vagas de emprego',
      'vagas em Poá',
      'empregos Poá SP',
      'empregos',
      'trabalho',
      'oportunidades',
    ],
    path: '/vagas',
  },
  '/servicos': {
    title: `Serviços de RH e Terceirização | ${COMPANY.name}`,
    description:
      'Conheça os serviços de recrutamento, mão de obra temporária e efetiva, terceirização e facilities da J&S Empregos.',
    keywords: ['serviços de RH', 'recrutamento', 'terceirização', 'facilities'],
    path: '/servicos',
  },
};

for (const p of STATIC_SEO_PAGES) {
  if (!base[p.path]) {
    base[p.path] = {
      title: p.title,
      description: p.description,
      path: p.path,
      h1: p.h1,
    };
  } else {
    base[p.path] = {
      ...base[p.path],
      title: p.title,
      description: p.description,
      h1: p.h1,
    };
  }
}

export const SEO_PAGES: Record<string, PageSEO> = base;
