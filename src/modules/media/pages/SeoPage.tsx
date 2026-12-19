import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  cmsContentRepository,
  type CmsContentRecord,
} from '../services/cms-content.repository';
import {
  Search,
  Target,
  Link2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  BarChart3 as LucideBarChart3,
  Plus,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';

interface SEOEntity {
  id: string;
  entityType: 'service' | 'page' | 'article' | 'course' | 'job' | 'category';
  title: string;
  slug: string;
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  primaryKeyword?: string;
  schemaType?: string;
  hreflang?: string;
  score: number;
  issues: string[];
  lastAudit: string;
  indexable: boolean;
}

function toSeoEntity(record: CmsContentRecord): SEOEntity {
  const entityType: SEOEntity['entityType'] =
    record.kind === 'job'
      ? 'job'
      : record.kind === 'service'
        ? 'service'
        : record.kind === 'course'
          ? 'course'
          : record.kind === 'blog' || record.kind === 'news'
            ? 'article'
            : record.kind === 'faq'
              ? 'category'
              : 'page';
  const score = record.seoScore ?? 0;
  return {
    id: record.id,
    entityType,
    title: record.title,
    slug: record.slug,
    seoTitle: record.seoTitle,
    metaDescription: record.metaDescription,
    canonicalUrl: record.canonicalUrl,
    primaryKeyword: record.primaryKeyword,
    schemaType: record.schemaType,
    score,
    issues: score > 0 ? [] : ['Não auditado'],
    lastAudit: record.updatedAt,
    indexable: record.status === 'published' && Boolean(record.slug),
  };
}

interface SeoArtifact {
  name: string;
  type: string;
  urls: number;
  status: 'ok' | 'warning';
  updated: string;
}

// Artefatos efetivamente servidos em / (gerados por scripts/generate-seo-files.mjs
// e copiados ao dist pelo prerender). Contagens vêm do corpo HTTP real.
const SEO_ARTIFACT_PATHS: ReadonlyArray<{
  name: string;
  type: string;
  path: string;
}> = [
  { name: 'sitemap.xml', type: 'XML', path: '/sitemap.xml' },
  { name: 'sitemap-pages.xml', type: 'XML', path: '/sitemap-pages.xml' },
  { name: 'sitemap-vagas.xml', type: 'XML', path: '/sitemap-vagas.xml' },
  { name: 'sitemap-servicos.xml', type: 'XML', path: '/sitemap-servicos.xml' },
  { name: 'sitemap-blog.xml', type: 'XML', path: '/sitemap-blog.xml' },
  { name: 'sitemap-regional.xml', type: 'XML', path: '/sitemap-regional.xml' },
  { name: 'seo-inventory.csv', type: 'CSV', path: '/seo-inventory.csv' },
  { name: 'robots.txt', type: 'TXT', path: '/robots.txt' },
  { name: 'manifest.webmanifest', type: 'JSON', path: '/manifest.webmanifest' },
];

function countArtifactRecords(name: string, body: string): number {
  if (name.endsWith('.csv')) {
    return Math.max(0, body.split(/\r?\n/).filter((l) => l.trim()).length - 1);
  }
  return (
    (body.match(/<url>/g) ?? []).length ||
    (body.match(/<sitemap>/g) ?? []).length
  );
}

/*
  {
    id: '1',
    entityType: 'service',
    title: 'Terceirização de Limpeza em Arujá',
    slug: '/servicos/terceirizacao-limpeza',
    seoTitle: 'Terceirização de Limpeza em Arujá | J&S Empregos',
    metaDescription:
      'Soluções de limpeza profissional e terceirização de mão de obra para empresas em Arujá.',
    canonicalUrl: 'https://jsempregos.com.br/servicos/terceirizacao-limpeza',
    primaryKeyword: 'terceirização de limpeza Arujá',
    schemaType: 'Service',
    score: 87,
    issues: ['Meta description poderia ser mais longa', 'Faltam FAQ schema'],
    lastAudit: '2026-12-05',
    indexable: true,
  },
  {
    id: '2',
    entityType: 'article',
    title: 'Como preparar seu currículo para o primeiro emprego',
    slug: '/blog/como-preparar-curriculo-primeiro-emprego',
    seoTitle: 'Como Preparar Currículo para Primeiro Emprego | Guia Completo',
    metaDescription:
      'Dicas práticas para criar seu primeiro currículo: estrutura, palavras-chave, formatação e exemplos.',
    canonicalUrl:
      'https://jsempregos.com.br/blog/como-preparar-curriculo-primeiro-emprego',
    primaryKeyword: 'como fazer currículo primeiro emprego',
    schemaType: 'Article',
    score: 92,
    issues: [],
    lastAudit: '2026-12-03',
    indexable: true,
  },
  {
    id: '3',
    entityType: 'course',
    title: 'Curso de Portaria e Controle de Acesso',
    slug: '/cursos/portaria-controle-acesso',
    seoTitle: 'Curso de Portaria e Controle de Acesso | J&S Qualificação',
    metaDescription:
      'Curso completo de portaria: controle de acesso, procedimentos de segurança, atendimento e legislação.',
    canonicalUrl: 'https://jsempregos.com.br/cursos/portaria-controle-acesso',
    primaryKeyword: 'curso portaria controle de acesso',
    schemaType: 'Course',
    score: 65,
    issues: [
      'Meta description curta (145 chars)',
      'Faltam breadcrumbs',
      'Schema Course incompleto',
      'Sem FAQ',
    ],
    lastAudit: '2026-12-07',
    indexable: true,
  },
  {
    id: '4',
    entityType: 'page',
    title: 'Empresas - Página Institucional',
    slug: '/empresas',
    seoTitle:
      'Para Empresas — Recrutamento, Terceirização e Facilities | J&S Empregos',
    metaDescription:
      'Soluções em recrutamento, seleção, mão de obra temporária, terceirização e facilities para sua empresa.',
    canonicalUrl: 'https://jsempregos.com.br/empresas',
    primaryKeyword: 'empresa recrutamento terceirização facilities',
    schemaType: 'WebPage',
    score: 78,
    issues: ['H1 duplicado no hero', 'Faltam links internos para serviços'],
    lastAudit: '2026-11-20',
    indexable: true,
  },
  {
    id: '5',
    entityType: 'job',
    title: 'Vaga: Desenvolvedor React Sênior',
    slug: '/vagas/desenvolvedor-react-senior',
    seoTitle: 'Desenvolvedor React Sênior — São Paulo/SP | J&S Empregos',
    metaDescription:
      'Vaga para Desenvolvedor React Sênior em São Paulo. Salário competitivo, benefícios e crescimento.',
    canonicalUrl: 'https://jsempregos.com.br/vagas/desenvolvedor-react-senior',
    primaryKeyword: 'vaga desenvolvedor react sênior são paulo',
    schemaType: 'JobPosting',
    score: 84,
    issues: ['Salary range não informado', 'Faltam hiringOrganization details'],
    lastAudit: '2026-12-06',
    indexable: true,
  },
  {
    id: '6',
    entityType: 'category',
    title: 'Facilities - Categoria',
    slug: '/servicos/categoria/facilities',
    seoTitle: 'Serviços de Facilities | J&S Empregos',
    metaDescription:
      'Limpeza, controle de acesso, jardinagem, recepção e manutenção. Serviços operacionais integrados.',
    canonicalUrl: 'https://jsempregos.com.br/servicos/categoria/facilities',
    primaryKeyword: 'serviços facilities',
    schemaType: 'CollectionPage',
    score: 71,
    issues: ['Conteúdo fino (thin content)', 'Faltam entidades semânticas'],
    lastAudit: '2026-11-28',
    indexable: true,
  },
];
*/

const scoreColor = (score: number) => {
  if (score >= 90) return 'bg-emerald-500';
  if (score >= 75) return 'bg-amber-500';
  return 'bg-rose-500';
};

const scoreLabel = (score: number) => {
  if (score >= 90) return 'Excelente';
  if (score >= 75) return 'Bom';
  return 'Atenção';
};

const typeIcons = {
  service: 'Briefcase',
  page: 'LayoutDashboard',
  article: 'FileText',
  course: 'FileText',
  job: 'Briefcase',
  category: 'FolderOpen',
};

export default function SeoPage() {
  const { currentTenantId } = useAuth();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterScore, setFilterScore] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('entities');
  const [entities, setEntities] = useState<SEOEntity[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [artifacts, setArtifacts] = useState<SeoArtifact[]>([]);

  const loadArtifacts = async () => {
    const loaded = await Promise.all(
      SEO_ARTIFACT_PATHS.map(async (def) => {
        try {
          const response = await fetch(def.path, { cache: 'no-store' });
          const body = response.ok ? await response.text() : '';
          const lastModified = response.headers.get('last-modified');
          const parsed = lastModified ? new Date(lastModified) : null;
          return {
            name: def.name,
            type: def.type,
            urls: response.ok ? countArtifactRecords(def.name, body) : 0,
            status: response.ok ? ('ok' as const) : ('warning' as const),
            updated:
              parsed && !Number.isNaN(parsed.getTime())
                ? parsed.toLocaleString('pt-BR')
                : '—',
          } satisfies SeoArtifact;
        } catch {
          return {
            name: def.name,
            type: def.type,
            urls: 0,
            status: 'warning' as const,
            updated: '—',
          } satisfies SeoArtifact;
        }
      }),
    );
    setArtifacts(loaded);
  };

  useEffect(() => {
    void loadArtifacts();
  }, []);

  useEffect(() => {
    setLoadError(null);
    if (!currentTenantId) {
      setEntities([]);
      return;
    }
    cmsContentRepository
      .listByTenant(currentTenantId)
      .then((records) => setEntities(records.map(toSeoEntity)))
      .catch((error: unknown) => {
        setEntities([]);
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Falha ao carregar entidades SEO.',
        );
      });
  }, [currentTenantId]);

  const filtered = entities.filter((e) => {
    const matchesSearch =
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.slug.toLowerCase().includes(search.toLowerCase()) ||
      e.primaryKeyword?.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || e.entityType === filterType;
    const matchesScore =
      filterScore === 'all' ||
      (filterScore === 'excellent' && e.score >= 90) ||
      (filterScore === 'good' && e.score >= 75 && e.score < 90) ||
      (filterScore === 'attention' && e.score < 75);
    return matchesSearch && matchesType && matchesScore;
  });

  const avgScore = entities.length
    ? entities.reduce((a, b) => a + b.score, 0) / entities.length
    : 0;
  const excellentCount = entities.filter((e) => e.score >= 90).length;
  const attentionCount = entities.filter((e) => e.score < 75).length;
  const totalIssues = entities.reduce((a, b) => a + b.issues.length, 0);

  return (
    <div className="bg-background min-h-screen">
      <Section className="pt-8 pb-4">
        <Container>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-foreground text-3xl font-bold">
                SEO Intelligence
              </h1>
              <p className="text-muted-foreground mt-1">
                Auditoria, otimização e geração de metadados semânticos
              </p>
            </div>
            <Button variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Re-auditar tudo
            </Button>
          </div>

          {loadError && (
            <p
              role="alert"
              className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700"
            >
              Não foi possível carregar os dados SEO reais: {loadError}
            </p>
          )}

          {/* KPI Cards */}
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Score Médio</p>
                  <p className="text-foreground text-3xl font-bold">
                    {Math.round(avgScore)}%
                  </p>
                </div>
                <LucideBarChart3 className="text-muted-foreground/30 h-8 w-8" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Otimizados (≥90%)
                  </p>
                  <p className="text-3xl font-bold text-emerald-600">
                    {excellentCount}
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-emerald-500/30" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Precisam Atenção (&lt;75%)
                  </p>
                  <p className="text-3xl font-bold text-rose-600">
                    {attentionCount}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-rose-500/30" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Problemas Totais
                  </p>
                  <p className="text-foreground text-3xl font-bold">
                    {totalIssues}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-amber-500/30" />
              </div>
            </Card>
          </div>

          <Tabs defaultValue={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="entities">
                Entidades ({entities.length})
              </TabsTrigger>
              <TabsTrigger value="keywords">Palavras-chave</TabsTrigger>
              <TabsTrigger value="artifacts">Artefatos</TabsTrigger>
            </TabsList>

            <TabsContent value="entities">
              <Card className="mt-6">
                <div className="border-border border-b p-4">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative max-w-md flex-1">
                      <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                      <Input
                        placeholder="Buscar entidade, slug, palavra-chave..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                    >
                      <option value="all">Todos</option>
                      <option value="service">Serviços</option>
                      <option value="page">Páginas</option>
                      <option value="article">Artigos</option>
                      <option value="course">Cursos</option>
                      <option value="job">Vagas</option>
                      <option value="category">Categorias</option>
                    </Select>
                    <Select
                      value={filterScore}
                      onChange={(e) => setFilterScore(e.target.value)}
                    >
                      <option value="all">Todos</option>
                      <option value="excellent">Excelente (≥90%)</option>
                      <option value="good">Bom (75-89%)</option>
                      <option value="attention">Atenção (&lt;75%)</option>
                    </Select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-border border-b">
                        <th className="text-muted-foreground w-10 p-4 text-left font-medium">
                          Tipo
                        </th>
                        <th className="text-muted-foreground p-4 text-left font-medium">
                          Entidade
                        </th>
                        <th className="text-muted-foreground w-48 p-4 text-left font-medium">
                          Score
                        </th>
                        <th className="text-muted-foreground w-40 p-4 text-left font-medium">
                          Palavra-chave
                        </th>
                        <th className="text-muted-foreground w-32 p-4 text-left font-medium">
                          Schema
                        </th>
                        <th className="text-muted-foreground w-32 p-4 text-left font-medium">
                          Status
                        </th>
                        <th className="text-muted-foreground w-40 p-4 text-left font-medium">
                          Auditoria
                        </th>
                        <th className="text-muted-foreground w-48 p-4 text-left font-medium">
                          Problemas
                        </th>
                        <th className="text-muted-foreground w-40 p-4 text-left font-medium">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((entity) => (
                        <tr
                          key={entity.id}
                          className="border-border/50 hover:bg-accent/30 border-b"
                        >
                          <td className="p-4">
                            <span className="bg-primary/10 text-primary inline-flex h-8 w-8 items-center justify-center rounded-lg">
                              {typeIcons[entity.entityType] === 'Briefcase' && (
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                  <path d="M22 21H2" />
                                  <path d="M6 14V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8" />
                                </svg>
                              )}
                              {typeIcons[entity.entityType] ===
                                'LayoutDashboard' && (
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <rect
                                    x="3"
                                    y="3"
                                    width="7"
                                    height="7"
                                    rx="1"
                                  />
                                  <rect
                                    x="14"
                                    y="3"
                                    width="7"
                                    height="7"
                                    rx="1"
                                  />
                                  <rect
                                    x="3"
                                    y="14"
                                    width="7"
                                    height="7"
                                    rx="1"
                                  />
                                  <rect
                                    x="14"
                                    y="14"
                                    width="7"
                                    height="7"
                                    rx="1"
                                  />
                                </svg>
                              )}
                              {typeIcons[entity.entityType] === 'FileText' && (
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                                  <polyline points="14 2 14 8 20 8" />
                                </svg>
                              )}
                            </span>
                          </td>
                          <td className="p-4">
                            <p className="text-foreground font-medium">
                              {entity.title}
                            </p>
                            <p className="text-muted-foreground max-w-xs truncate text-xs">
                              {entity.slug}
                            </p>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="bg-muted h-2 w-32 overflow-hidden rounded-full">
                                <div
                                  className="h-full"
                                  style={{
                                    backgroundColor: scoreColor(entity.score),
                                    width: `${entity.score}%`,
                                  }}
                                />
                              </div>
                              <span className="text-foreground text-sm font-medium">
                                {entity.score}%
                              </span>
                              <Badge
                                variant={
                                  entity.score >= 90
                                    ? 'success'
                                    : entity.score >= 75
                                      ? 'warning'
                                      : 'danger'
                                }
                                className="text-xs"
                              >
                                {scoreLabel(entity.score)}
                              </Badge>
                            </div>
                          </td>
                          <td className="text-muted-foreground max-w-xs truncate p-4 text-sm">
                            {entity.primaryKeyword || '—'}
                          </td>
                          <td className="text-muted-foreground p-4 text-sm">
                            {entity.schemaType || '—'}
                          </td>
                          <td className="p-4">
                            <Badge
                              variant={
                                entity.indexable ? 'secondary' : 'danger'
                              }
                              className="text-xs"
                            >
                              {entity.indexable ? 'Indexável' : 'Noindex'}
                            </Badge>
                          </td>
                          <td className="text-muted-foreground p-4 text-sm">
                            {entity.lastAudit}
                          </td>
                          <td className="p-4">
                            {entity.issues.length === 0 ? (
                              <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-500" />
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {entity.issues.slice(0, 2).map((issue, i) => (
                                  <Badge
                                    key={i}
                                    variant="outline"
                                    className="text-xs"
                                  >
                                    {issue}
                                  </Badge>
                                ))}
                                {entity.issues.length > 2 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{entity.issues.length - 2} mais
                                  </Badge>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Otimizar com IA"
                              >
                                <Target className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Ver metadados"
                              >
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                >
                                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                                  <polyline points="14 2 14 8 20 8" />
                                </svg>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Ver no site"
                              >
                                <Link2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="keywords">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">
                    Gestão de Palavras-chave
                  </h2>
                  <Button variant="outline" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Adicionar
                  </Button>
                </div>
                <div className="text-muted-foreground p-8 text-center">
                  <Target className="mx-auto mb-4 h-16 w-16 opacity-50" />
                  <p>
                    Intenções de busca, volume, dificuldade, clustering
                    semântico
                  </p>
                  <p className="mt-2 text-sm">
                    Integração com Search Console e Gemini para sugestões
                  </p>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="artifacts">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">
                    Artefatos SEO Gerados
                  </h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadArtifacts()}
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Atualizar
                  </Button>
                </div>
                <div className="space-y-3 p-4">
                  {artifacts.length === 0 && (
                    <p className="text-muted-foreground text-sm">
                      Carregando artefatos publicados…
                    </p>
                  )}
                  {artifacts.map((artifact) => (
                    <div
                      key={artifact.name}
                      className="bg-accent/30 flex items-center justify-between rounded-lg p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-foreground font-mono text-sm">
                          {artifact.name}
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {artifact.type}
                        </Badge>
                        <Badge
                          variant={
                            artifact.status === 'ok' ? 'success' : 'warning'
                          }
                          className="text-xs"
                        >
                          {artifact.status === 'ok' ? 'Válido' : 'Atenção'}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground flex items-center gap-4 text-sm">
                        <span>
                          {artifact.urls > 0
                            ? `${artifact.urls} URLs`
                            : 'Configuração'}
                        </span>
                        <span>{artifact.updated}</span>
                        <Button variant="ghost" size="sm" className="h-7 px-2">
                          Baixar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </Container>
      </Section>
    </div>
  );
}
