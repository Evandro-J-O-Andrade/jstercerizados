/**
 * Conteúdos para Empresas — `/empresas/conteudos`.
 *
 * Página institucional pública, distinta de `/sobre` (apresentação da companhia)
 * e de `/empresas` (soluções comerciais). Reúne materiais de RH, gestão de
 * pessoas e facilities, com CTA para contratação.
 *
 * Conteúdo alinhado ao pacote institucional V4 (`pagina-empresas-conteudos.json`).
 * Política: nenhum número de clientes, idade da empresa, cidade atendida ou
 * certificação é afirmado. Destinos apontam para páginas reais.
 */
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  FileText,
  Handshake,
  Layers,
  TrendingUp,
  Users,
} from 'lucide-react';
import { SEO } from '@/components/ui/SEO';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';
import JSEEditorialPortal, {
  type JSEArticle,
  type JSECourse,
  type JSETopic,
} from '@/components/editorial/JSEEditorialPortal';
import { BLOG_ARTICLES } from '@/content/blog-posts';

interface Feature {
  title: string;
  description: string;
  target: string;
  icon: React.ComponentType<{ className?: string }>;
  image?: string;
  imageAlt?: string;
}

const FEATURES: Feature[] = [
  {
    title: 'Recrutamento e seleção',
    description: 'Como estruturar requisitos, etapas e comunicação de processos seletivos.',
    target: '/blog/recrutamento-e-selecao-como-funciona',
    icon: BriefcaseBusiness,
    image: '/images/blog/recrutamento-selecao/card-sem-texto.webp',
    imageAlt: 'Equipe em processo de recrutamento e seleção',
  },
  {
    title: 'Mão de obra temporária e efetiva',
    description: 'Entenda diferenças de objetivos, planejamento e responsabilidades.',
    target: '/blog/mao-de-obra-temporaria-ou-efetiva',
    icon: Layers,
    image: '/images/blog/mao-de-obra-temporaria-efetiva/card-sem-texto.webp',
    imageAlt: 'Planejamento de mão de obra em empresa',
  },
  {
    title: 'Contratação com mais agilidade',
    description: 'Orientações para definir escopo, critérios e prazos de contratação.',
    target: '/blog/como-reduzir-tempo-de-contratacao',
    icon: TrendingUp,
    image: '/images/blog/contratacao-agil/card-sem-texto.webp',
    imageAlt: 'Agilidade em processos de contratação',
  },
  {
    title: 'Facilities e serviços de apoio',
    description: 'Rotinas de portaria, limpeza, jardinagem e controle de acesso descritas em serviços reais.',
    target: '/servicos/facilities',
    icon: Building2,
    image: '/images/blog/empresas-facilities/card-sem-texto.webp',
    imageAlt: 'Operações de facilities e serviços de apoio',
  },
  {
    title: 'RH e gestão de pessoas',
    description: 'Artigos publicados sobre rotinas de RH, integração e desenvolvimento de equipes.',
    target: '/blog?categoria=RH',
    icon: Users,
    image: '/images/blog/rh-departamento-pessoal/card-sem-texto.webp',
    imageAlt: 'Gestão de pessoas e recursos humanos',
  },
  {
    title: 'Tendências do mercado',
    description: 'Análises editoriais sobre competências e mudanças no mercado de trabalho.',
    target: '/blog?categoria=Tend%C3%AAncias',
    icon: FileText,
    image: '/images/blog/tendencias-rh/card-sem-texto.webp',
    imageAlt: 'Tendências do mercado de trabalho',
  },
];

interface Blurb {
  title: string;
  text: string;
  cta: string;
  to: string;
}

const BLURBS: Blurb[] = [
  {
    title: 'Para o RH',
    text: 'Conteúdos sobre seleção, integração e desenvolvimento de profissionais para apoiar decisões mais bem fundamentadas.',
    cta: 'Explorar artigos de RH',
    to: '/blog?categoria=RH',
  },
  {
    title: 'Para gestores de operações',
    text: 'Organização de postos, rotinas de facilities e acompanhamento de serviços exigem objetivos claros e comunicação constante com a equipe.',
    cta: 'Conhecer serviços',
    to: '/servicos',
  },
  {
    title: 'Para empresas com demandas de contratação',
    text: 'Compartilhe função, localidade, turnos, quantidade estimada de postos e requisitos. Assim a equipe comercial entende a sua necessidade.',
    cta: 'Solicitar profissionais',
    to: '/empresas/divulgar-vaga',
  },
];

const RELATED_LINKS = [
  { label: 'Sobre a J&S', href: '/sobre' },
  { label: 'Soluções para empresas', href: '/empresas' },
  { label: 'Serviços', href: '/servicos' },
  { label: 'Blog', href: '/blog' },
  { label: 'Cursos', href: '/cursos' },
  { label: 'Contato', href: '/contato' },
];

function toPortalArticles(): JSEArticle[] {
  const wanted = new Set([
    'recrutamento-e-selecao-como-funciona',
    'mao-de-obra-temporaria-ou-efetiva',
    'como-reduzir-tempo-de-contratacao',
    'tendencias-de-rh-2026',
  ]);
  return BLOG_ARTICLES.filter(
    (a) => a.status !== 'rascunho' && wanted.has(a.slug),
  ).map((a) => ({
    id: a.slug,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    category: a.category,
    media: a.cardImage || a.coverImage ? { src: (a.cardImage || a.coverImage) as string, alt: a.imageAlt || a.title } : undefined,
    publishedAt: a.date ? `${a.date}T12:00:00Z` : undefined,
    href: `/blog/${a.slug}`,
  }));
}

const PORTAL_TOPICS: JSETopic[] = FEATURES.map((f, i) => ({
  id: String(i),
  title: f.title,
  description: f.description,
  href: f.target,
  icon: 'companies' as const,
  media: f.image ? { src: f.image, alt: f.imageAlt || f.title } : undefined,
}));

export default function EmpresasConteudos() {
  return (
    <div className="min-h-screen">
      <SEO
        title="Conteúdos para Empresas | Gestão de Pessoas, RH e Facilities | J&S Empregos"
        description="Guias para empresas sobre recrutamento, equipes, contratação, RH e facilities. Conteúdo técnico e caminhos para melhorar a operação."
        keywords={[
          'conteúdos para empresas',
          'gestão de pessoas',
          'RH',
          'recrutamento e seleção',
          'facilities',
          'terceirização',
          COMPANY.name,
        ]}
        type="WebPage"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Empresas', href: '/empresas' },
          { label: 'Conteúdos para Empresas', href: '/empresas/conteudos' },
        ]}
      />

      <JSEEditorialPortal
        hero={{
          eyebrow: 'J&S Empregos · Empresas e RH',
          title: 'Conteúdos e soluções para empresas',
          description:
            'Planeje equipes, contratações e operações com mais clareza. Informação prática sobre recrutamento, gestão de pessoas e serviços de apoio.',
          media: {
            src: '/images/blog/banner-hero-institucional.webp',
            alt: 'Profissionais em ambiente corporativo',
            objectPosition: 'center 35%',
          },
          action: { label: 'Solicitar profissionais', href: '/empresas/divulgar-vaga' },
        }}
        journal={{
          eyebrow: 'Jornal J&S',
          title: 'Jornal J&S Empregos',
          description: 'Notícias e análises do mercado de trabalho para empresas e profissionais.',
          media: {
            src: '/images/blog/mercado-de-trabalho/capa.webp',
            alt: 'Leitura de notícias e tendências do mercado de trabalho',
            objectPosition: 'center 30%',
          },
          action: { label: 'Acessar Jornal', href: '/noticias' },
        }}
        topics={PORTAL_TOPICS}
        articles={toPortalArticles()}
        courses={[] as JSECourse[]}
        socials={[
          { type: 'instagram', label: 'Instagram J&S Empregos', href: 'https://www.instagram.com/jsempregos_/' },
        ]}
      />

      <Section className="pt-4 pb-16">
        <Container>
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {BLURBS.map((blurb) => (
              <div
                key={blurb.title}
                className="border-border bg-card flex flex-col rounded-3xl border p-6"
              >
                <h2 className="text-foreground text-lg font-bold">{blurb.title}</h2>
                <p className="text-muted-foreground mt-3 flex-1 text-sm leading-relaxed">
                  {blurb.text}
                </p>
                <Link
                  to={blurb.to}
                  className="text-primary mt-5 inline-flex items-center text-sm font-medium"
                >
                  {blurb.cta}
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="border-border mt-12 rounded-3xl border p-8">
            <h2 className="text-foreground text-2xl font-bold">Conteúdos relacionados</h2>
            <div className="mt-5 flex flex-wrap gap-3">
              {RELATED_LINKS.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="bg-muted text-muted-foreground hover:text-foreground rounded-full px-4 py-2 text-sm font-medium transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <Handshake className="text-primary h-6 w-6" />
                <p className="text-muted-foreground text-sm">
                  Precisa conversar sobre uma necessidade específica da sua operação?
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button to="/servicos" variant="secondary" size="md">Ver serviços</Button>
                <Button to="/contato" variant="primary" size="md">Falar com a J&amp;S</Button>
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}