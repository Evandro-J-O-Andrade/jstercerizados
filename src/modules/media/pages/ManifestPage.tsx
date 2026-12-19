import { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  FileJson,
  FileText,
  Download,
  Upload,
  RefreshCw,
  Settings,
  Eye,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Globe,
  Link2,
  Search,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Label } from '@/components/ui/Label';

interface ManifestArtifact {
  id: string;
  name: string;
  type: 'csv' | 'json' | 'xml' | 'txt' | 'webmanifest';
  description: string;
  records: number;
  size: string;
  status: 'valid' | 'warning' | 'error' | 'generating';
  lastGenerated: string;
  version: string;
  checksum: string;
  autoGenerate: boolean;
  schedule?: string;
  path: string;
}

const ARTIFACT_PATHS: ReadonlyArray<
  Pick<ManifestArtifact, 'name' | 'type' | 'path' | 'description'>
> = [
  {
    name: 'sitemap.xml',
    type: 'xml',
    path: '/sitemap.xml',
    description: 'Índice principal de sitemaps publicado.',
  },
  {
    name: 'sitemap-index.xml',
    type: 'xml',
    path: '/sitemap-index.xml',
    description: 'Índice alternativo publicado.',
  },
  {
    name: 'sitemap-pages.xml',
    type: 'xml',
    path: '/sitemap-pages.xml',
    description: 'Sitemap de páginas públicas.',
  },
  {
    name: 'sitemap-servicos.xml',
    type: 'xml',
    path: '/sitemap-servicos.xml',
    description: 'Sitemap de serviços.',
  },
  {
    name: 'sitemap-vagas.xml',
    type: 'xml',
    path: '/sitemap-vagas.xml',
    description: 'Sitemap de vagas.',
  },
  {
    name: 'sitemap-blog.xml',
    type: 'xml',
    path: '/sitemap-blog.xml',
    description: 'Sitemap editorial.',
  },
  {
    name: 'sitemap-regional.xml',
    type: 'xml',
    path: '/sitemap-regional.xml',
    description: 'Sitemap de serviços regionais publicados.',
  },
  {
    name: 'seo-inventory.csv',
    type: 'csv',
    path: '/seo-inventory.csv',
    description: 'Inventário SEO gerado na mesma fonte dos sitemaps.',
  },
  {
    name: 'robots.txt',
    type: 'txt',
    path: '/robots.txt',
    description: 'Diretrizes públicas de rastreamento.',
  },
  {
    name: 'manifest.webmanifest',
    type: 'webmanifest',
    path: '/manifest.webmanifest',
    description: 'Manifesto PWA publicado.',
  },
  {
    name: 'llms.txt',
    type: 'txt',
    path: '/llms.txt',
    description: 'Índice público para agentes.',
  },
];

/*
  {
    id: '1',
    name: 'seo-inventory.csv',
    type: 'csv',
    description:
      'Inventário mestre de SEO — todas as entidades indexáveis com metadados completos',
    records: 247,
    size: '184 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:05',
    version: 'v1.47.0',
    checksum: 'sha256:a3f2...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '2',
    name: 'media-manifest.json',
    type: 'json',
    description:
      'Catálogo de mídia com variantes, focal points, acessibilidade e metadados',
    records: 156,
    size: '2.3 MB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:05',
    version: 'v1.12.0',
    checksum: 'sha256:b7e9...',
    autoGenerate: true,
    schedule: 'Diário 06:05',
  },
  {
    id: '3',
    name: 'sitemap.xml',
    type: 'xml',
    description: 'Sitemap índice principal — todas as URLs públicas canônicas',
    records: 247,
    size: '42 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.89.0',
    checksum: 'sha256:c1d4...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '4',
    name: 'sitemap-images.xml',
    type: 'xml',
    description: 'Sitemap de imagens para indexação no Google Imagens',
    records: 89,
    size: '18 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.34.0',
    checksum: 'sha256:d5e8...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '5',
    name: 'sitemap-jobs.xml',
    type: 'xml',
    description: 'Sitemap dedicado a vagas (JobPosting schema)',
    records: 42,
    size: '12 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.21.0',
    checksum: 'sha256:e9f2...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '6',
    name: 'sitemap-blog.xml',
    type: 'xml',
    description: 'Sitemap de artigos do blog (Article schema)',
    records: 18,
    size: '8 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.15.0',
    checksum: 'sha256:f3a7...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '7',
    name: 'sitemap-news.xml',
    type: 'xml',
    description: 'Sitemap de notícias elegíveis para Google News',
    records: 12,
    size: '6 KB',
    status: 'warning',
    lastGenerated: '2026-12-05 14:30',
    version: 'v1.08.0',
    checksum: 'sha256:0b1c...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '8',
    name: 'sitemap-courses.xml',
    type: 'xml',
    description: 'Sitemap de cursos publicados (Course schema)',
    records: 8,
    size: '4 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.05.0',
    checksum: 'sha256:1d4f...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
  {
    id: '9',
    name: 'robots.txt',
    type: 'txt',
    description: 'Diretrizes de rastreamento para crawlers',
    records: 0,
    size: '1.2 KB',
    status: 'valid',
    lastGenerated: '2026-12-01 10:00',
    version: 'v1.03.0',
    checksum: 'sha256:2e8b...',
    autoGenerate: false,
  },
  {
    id: '10',
    name: 'manifest.webmanifest',
    type: 'webmanifest',
    description: 'Web App Manifest — identidade PWA, ícones, shortcuts, theme',
    records: 0,
    size: '3.8 KB',
    status: 'valid',
    lastGenerated: '2026-11-20 15:00',
    version: 'v1.02.0',
    checksum: 'sha256:3f1a...',
    autoGenerate: false,
  },
  {
    id: '11',
    name: 'rss.xml',
    type: 'xml',
    description: 'Feed RSS para distribuição editorial',
    records: 18,
    size: '14 KB',
    status: 'valid',
    lastGenerated: '2026-12-07 06:00',
    version: 'v1.11.0',
    checksum: 'sha256:4a2d...',
    autoGenerate: true,
    schedule: 'Diário 06:00',
  },
];
*/

const typeIcons = {
  csv: FileSpreadsheet,
  json: FileJson,
  xml: FileText,
  txt: FileText,
  webmanifest: Globe,
};

const statusConfig = {
  valid: { label: 'Válido', variant: 'success' as const, icon: CheckCircle2 },
  warning: { label: 'Atenção', variant: 'warning' as const, icon: AlertCircle },
  error: { label: 'Erro', variant: 'danger' as const, icon: AlertCircle },
  generating: {
    label: 'Gerando...',
    variant: 'secondary' as const,
    icon: RefreshCw,
  },
};

export default function ManifestPage() {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('artifacts');
  const [artifacts, setArtifacts] = useState<ManifestArtifact[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadArtifacts = async () => {
    setLoadError(null);
    const loaded = await Promise.all(
      ARTIFACT_PATHS.map(async (definition) => {
        try {
          const response = await fetch(definition.path, { cache: 'no-store' });
          const body = await response.text();
          const records =
            (body.match(/<url>/g) ?? []).length ||
            (body.match(/\n/g) ?? []).length;
          return {
            ...definition,
            id: definition.path,
            records,
            size: `${new Blob([body]).size.toLocaleString()} B`,
            status: response.ok ? 'valid' : 'error',
            lastGenerated: new Date().toISOString(),
            version: response.headers.get('etag') ?? 'runtime',
            checksum: 'unavailable',
            autoGenerate: false,
          } satisfies ManifestArtifact;
        } catch {
          return {
            ...definition,
            id: definition.path,
            records: 0,
            size: 'indisponível',
            status: 'error',
            lastGenerated: '',
            version: 'runtime',
            checksum: 'unavailable',
            autoGenerate: false,
          } satisfies ManifestArtifact;
        }
      }),
    );
    if (loaded.every((item) => item.status === 'error')) {
      setLoadError('Nenhum artefato público respondeu com sucesso.');
    }
    setArtifacts(loaded);
  };

  useEffect(() => {
    void loadArtifacts();
  }, []);

  const downloadArtifact = async (artifact: ManifestArtifact) => {
    const response = await fetch(artifact.path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Falha HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = artifact.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const filtered = artifacts.filter((a) => {
    const matchesSearch =
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || a.type === filterType;
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const validCount = artifacts.filter((a) => a.status === 'valid').length;
  const warningCount = artifacts.filter((a) => a.status === 'warning').length;
  const totalRecords = artifacts.reduce((a, b) => a + b.records, 0);

  return (
    <div className="bg-background min-h-screen">
      <Section className="pt-8 pb-4">
        <Container>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-foreground text-3xl font-bold">
                CSV & Manifest Studio
              </h1>
              <p className="text-muted-foreground mt-1">
                Geração, versão, validação e exportação de artefatos SEO e mídia
              </p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" size="sm">
                <Upload className="mr-2 h-4 w-4" />
                Importar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadArtifacts()}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Regenerar Tudo
              </Button>
              <Button size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Configurar Agendamento
              </Button>
            </div>
          </div>

          {loadError && (
            <p
              role="alert"
              className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700"
            >
              {loadError}
            </p>
          )}

          {/* KPI Cards */}
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Artefatos Válidos
                  </p>
                  <p className="text-3xl font-bold text-emerald-600">
                    {validCount}/{artifacts.length}
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-emerald-500/30" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">Com Avisos</p>
                  <p className="text-3xl font-bold text-amber-600">
                    {warningCount}
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-amber-500/30" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Registros Totais
                  </p>
                  <p className="text-foreground text-3xl font-bold">
                    {totalRecords.toLocaleString()}
                  </p>
                </div>
                <FileSpreadsheet className="text-muted-foreground/30 h-8 w-8" />
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm">
                    Última Geração
                  </p>
                  <p className="text-foreground text-3xl font-bold">06:05</p>
                </div>
                <Globe className="text-muted-foreground/30 h-8 w-8" />
              </div>
            </Card>
          </div>

          <Tabs defaultValue={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="artifacts">
                Artefatos ({artifacts.length})
              </TabsTrigger>
              <TabsTrigger value="csv">CSV Inventory</TabsTrigger>
              <TabsTrigger value="config">Configuração</TabsTrigger>
            </TabsList>

            <TabsContent value="artifacts">
              <Card className="mt-6">
                <div className="border-border border-b p-4">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative max-w-md flex-1">
                      <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                      <Input
                        placeholder="Buscar artefato, descrição..."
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
                      <option value="csv">CSV</option>
                      <option value="json">JSON</option>
                      <option value="xml">XML</option>
                      <option value="txt">TXT</option>
                      <option value="webmanifest">WebManifest</option>
                    </Select>
                    <Select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">Todos</option>
                      <option value="valid">Válido</option>
                      <option value="warning">Atenção</option>
                      <option value="error">Erro</option>
                      <option value="generating">Gerando</option>
                    </Select>
                  </div>
                </div>

                <div className="divide-border divide-y">
                  {filtered.map((artifact) => {
                    const Icon = typeIcons[artifact.type];
                    const sConfig = statusConfig[artifact.status];
                    return (
                      <div
                        key={artifact.id}
                        className="hover:bg-accent/30 flex items-center justify-between p-4 transition-colors"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-4">
                          <span className="bg-primary/10 text-primary inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-foreground truncate font-medium">
                                {artifact.name}
                              </p>
                              <Badge
                                variant="secondary"
                                className="text-xs capitalize"
                              >
                                {artifact.type}
                              </Badge>
                              <Badge
                                variant={sConfig.variant}
                                className="text-xs"
                              >
                                {sConfig.label}
                              </Badge>
                            </div>
                            <p className="text-muted-foreground truncate text-sm">
                              {artifact.description}
                            </p>
                            <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-3 text-xs">
                              <span>
                                {artifact.records > 0
                                  ? `${artifact.records.toLocaleString()} registros`
                                  : 'Configuração'}
                              </span>
                              <span>{artifact.size}</span>
                              <span>v{artifact.version}</span>
                              {artifact.schedule && (
                                <span>⏰ {artifact.schedule}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Visualizar"
                            onClick={() =>
                              window.open(
                                artifact.path,
                                '_blank',
                                'noopener,noreferrer',
                              )
                            }
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Editar configuração"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Baixar"
                            onClick={() =>
                              void downloadArtifact(artifact).catch(
                                (error: unknown) =>
                                  setLoadError(
                                    error instanceof Error
                                      ? error.message
                                      : 'Falha ao baixar artefato.',
                                  ),
                              )
                            }
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <div className="flex items-center gap-2">
                            <Label className="text-muted-foreground text-xs">
                              Auto
                            </Label>
                            <input
                              type="checkbox"
                              checked={artifact.autoGenerate}
                              onChange={() => {}}
                              disabled
                              className="border-border rounded"
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-500/10"
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filtered.length === 0 && (
                  <div className="p-12 text-center">
                    <FileText className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
                    <h3 className="text-foreground text-lg font-medium">
                      Nenhum artefato encontrado
                    </h3>
                    <p className="text-muted-foreground mt-1">
                      Ajuste os filtros
                    </p>
                  </div>
                )}
              </Card>
            </TabsContent>

            <TabsContent value="csv">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">
                    SEO Inventory CSV — Estrutura de Campos
                  </h2>
                  <Button variant="outline" size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Baixar Template
                  </Button>
                </div>
                <div className="overflow-x-auto p-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-border border-b">
                        <th className="text-muted-foreground p-3 text-left font-medium">
                          Domínio
                        </th>
                        <th className="text-muted-foreground p-3 text-left font-medium">
                          Campo
                        </th>
                        <th className="text-muted-foreground p-3 text-left font-medium">
                          Tipo
                        </th>
                        <th className="text-muted-foreground p-3 text-left font-medium">
                          Obrigatório
                        </th>
                        <th className="text-muted-foreground p-3 text-left font-medium">
                          Descrição
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-border/50 divide-y">
                      {[
                        [
                          'Identidade',
                          'entity_id',
                          'string',
                          true,
                          'ID único da entidade no banco',
                        ],
                        [
                          'Identidade',
                          'tenant_id',
                          'string',
                          true,
                          'ID do tenant (isolamento multi-tenant)',
                        ],
                        [
                          'Identidade',
                          'entity_type',
                          'enum',
                          true,
                          'service|page|article|course|job|category',
                        ],
                        [
                          'Identidade',
                          'slug',
                          'string',
                          true,
                          'Slug canônico da URL',
                        ],
                        [
                          'Identidade',
                          'url',
                          'url',
                          true,
                          'URL absoluta completa',
                        ],
                        [
                          'Identidade',
                          'canonical_url',
                          'url',
                          true,
                          'Canonical para evitar duplicação',
                        ],
                        [
                          'Identidade',
                          'publication_status',
                          'enum',
                          true,
                          'draft|published|archived',
                        ],
                        [
                          'Identidade',
                          'language',
                          'string',
                          true,
                          'Código ISO (pt-BR)',
                        ],
                        [
                          'SEO On-page',
                          'seo_title',
                          'string',
                          true,
                          'Title tag otimizado (≤60 chars)',
                        ],
                        [
                          'SEO On-page',
                          'meta_description',
                          'string',
                          true,
                          'Meta description (≤160 chars)',
                        ],
                        [
                          'SEO On-page',
                          'h1',
                          'string',
                          true,
                          'H1 único da página',
                        ],
                        [
                          'SEO On-page',
                          'h2_structure',
                          'json',
                          false,
                          'Array de H2s para estrutura',
                        ],
                        [
                          'SEO On-page',
                          'primary_keyword',
                          'string',
                          true,
                          'Palavra-chave principal',
                        ],
                        [
                          'SEO On-page',
                          'secondary_keywords',
                          'json',
                          false,
                          'Array de palavras-chave secundárias',
                        ],
                        [
                          'SEO On-page',
                          'search_intent',
                          'enum',
                          true,
                          'informational|commercial|transactional|navigational',
                        ],
                        [
                          'SEO On-page',
                          'robots_directive',
                          'string',
                          true,
                          'index, follow | noindex, nofollow',
                        ],
                        [
                          'SEO On-page',
                          'indexable',
                          'boolean',
                          true,
                          'Se deve ser indexado',
                        ],
                        [
                          'Semântica',
                          'semantic_entities',
                          'json',
                          false,
                          'Entidades reconhecidas (schema.org)',
                        ],
                        [
                          'Semântica',
                          'topic_cluster',
                          'string',
                          false,
                          'Cluster temático',
                        ],
                        [
                          'Semântica',
                          'content_category',
                          'string',
                          false,
                          'Categoria editorial',
                        ],
                        [
                          'Semântica',
                          'schema_type',
                          'string',
                          true,
                          'Service|Article|Course|JobPosting|CollectionPage',
                        ],
                        [
                          'Semântica',
                          'internal_links',
                          'json',
                          false,
                          'Array de slugs internos relacionados',
                        ],
                        [
                          'Semântica',
                          'related_content',
                          'json',
                          false,
                          'Array de entidades relacionadas',
                        ],
                        ['Geolocalização', 'country', 'string', true, 'BR'],
                        ['Geolocalização', 'state', 'string', true, 'SP'],
                        [
                          'Geolocalização',
                          'city',
                          'string',
                          false,
                          'Arujá, Guarulhos, São Paulo...',
                        ],
                        [
                          'Geolocalização',
                          'neighborhood',
                          'string',
                          false,
                          'Bairro',
                        ],
                        [
                          'Geolocalização',
                          'postal_code',
                          'string',
                          false,
                          'CEP',
                        ],
                        [
                          'Geolocalização',
                          'latitude',
                          'number',
                          false,
                          'Lat para Maps',
                        ],
                        [
                          'Geolocalização',
                          'longitude',
                          'number',
                          false,
                          'Lng para Maps',
                        ],
                        [
                          'Geolocalização',
                          'service_area',
                          'json',
                          false,
                          'Array de cidades atendidas',
                        ],
                        [
                          'Geolocalização',
                          'regional_keywords',
                          'json',
                          false,
                          'Keywords com geo-modificadores',
                        ],
                        [
                          'Mídia',
                          'media_id',
                          'string',
                          false,
                          'FK para media_assets',
                        ],
                        [
                          'Mídia',
                          'image_url',
                          'url',
                          false,
                          'URL da imagem principal',
                        ],
                        [
                          'Mídia',
                          'image_alt',
                          'string',
                          true,
                          'Alt text acessível',
                        ],
                        [
                          'Mídia',
                          'image_title',
                          'string',
                          false,
                          'Title da imagem',
                        ],
                        [
                          'Mídia',
                          'image_description',
                          'string',
                          false,
                          'Descrição editorial',
                        ],
                        [
                          'Mídia',
                          'caption',
                          'string',
                          false,
                          'Legenda visível',
                        ],
                        [
                          'Mídia',
                          'audio_description',
                          'string',
                          false,
                          'Audiodescrição para screen readers',
                        ],
                        [
                          'Mídia',
                          'width',
                          'number',
                          false,
                          'Largura em pixels',
                        ],
                        [
                          'Mídia',
                          'height',
                          'number',
                          false,
                          'Altura em pixels',
                        ],
                        [
                          'Mídia',
                          'mime_type',
                          'string',
                          false,
                          'image/webp, image/jpeg...',
                        ],
                        [
                          'Mídia',
                          'focal_x',
                          'number',
                          false,
                          'Ponto focal X (0-1)',
                        ],
                        [
                          'Mídia',
                          'focal_y',
                          'number',
                          false,
                          'Ponto focal Y (0-1)',
                        ],
                        [
                          'Mídia',
                          'image_variants',
                          'json',
                          false,
                          'Array de {src, width, height, media}',
                        ],
                        [
                          'Social',
                          'og_title',
                          'string',
                          false,
                          'Open Graph title',
                        ],
                        [
                          'Social',
                          'og_description',
                          'string',
                          false,
                          'Open Graph description',
                        ],
                        [
                          'Social',
                          'og_image',
                          'url',
                          false,
                          'Open Graph image',
                        ],
                        [
                          'Social',
                          'twitter_card',
                          'string',
                          false,
                          'summary_large_image',
                        ],
                        [
                          'Social',
                          'social_links',
                          'json',
                          false,
                          'Links redes sociais oficiais',
                        ],
                        [
                          'Publicação',
                          'published_at',
                          'datetime',
                          false,
                          'Data de publicação',
                        ],
                        [
                          'Publicação',
                          'updated_at',
                          'datetime',
                          true,
                          'Última atualização',
                        ],
                        [
                          'Publicação',
                          'last_audit_at',
                          'datetime',
                          false,
                          'Última auditoria SEO',
                        ],
                        [
                          'Publicação',
                          'seo_score',
                          'number',
                          false,
                          'Score 0-100',
                        ],
                        [
                          'Publicação',
                          'validation_status',
                          'enum',
                          true,
                          'valid|warning|error',
                        ],
                        [
                          'Publicação',
                          'http_status',
                          'number',
                          false,
                          '200, 301, 404...',
                        ],
                        [
                          'Publicação',
                          'content_version',
                          'string',
                          true,
                          'Versão semântica do conteúdo',
                        ],
                        [
                          'Publicação',
                          'checksum',
                          'string',
                          true,
                          'SHA256 para detecção de mudança',
                        ],
                      ].map((row, i) => (
                        <tr key={i} className="hover:bg-accent/30">
                          <td className="text-foreground p-3 font-medium">
                            {row[0]}
                          </td>
                          <td className="text-foreground p-3 font-mono text-sm">
                            {row[1]}
                          </td>
                          <td className="text-muted-foreground p-3">
                            {row[2]}
                          </td>
                          <td className="p-3">
                            <Badge
                              variant={row[3] ? 'secondary' : 'outline'}
                              className="text-xs"
                            >
                              {row[3] ? 'Sim' : 'Não'}
                            </Badge>
                          </td>
                          <td className="text-muted-foreground p-3">
                            {row[4]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="config">
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-6">
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                    <Settings className="h-5 w-5" />
                    Geração Automática
                  </h3>
                  <div className="space-y-4">
                    {artifacts
                      .filter((a) => a.autoGenerate)
                      .map((artifact) => (
                        <div
                          key={artifact.id}
                          className="bg-accent/30 flex items-center justify-between rounded-lg p-3"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm">
                              {artifact.name}
                            </span>
                            <Badge variant="secondary" className="text-xs">
                              {artifact.schedule || 'Manual'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={artifact.autoGenerate}
                              onChange={() => {}}
                              disabled
                              className="border-border rounded"
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                            >
                              Executar agora
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                </Card>

                <Card className="p-6">
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                    <Globe className="h-5 w-5" />
                    Publicação e Distribuição
                  </h3>
                  <div className="space-y-3">
                    <div className="bg-accent/30 flex items-center justify-between rounded-lg p-3">
                      <div>
                        <p className="font-medium">
                          Google Search Console — Ping de sitemap
                        </p>
                        <p className="text-muted-foreground text-sm">
                          Notifica o Google sobre sitemaps atualizados
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Enviar ping
                      </Button>
                    </div>
                    <div className="bg-accent/30 flex items-center justify-between rounded-lg p-3">
                      <div>
                        <p className="font-medium">
                          Google Indexing API — URLs prioritárias
                        </p>
                        <p className="text-muted-foreground text-sm">
                          Submete URLs novas/atualizadas para indexação rápida
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Submeter
                      </Button>
                    </div>
                    <div className="bg-accent/30 flex items-center justify-between rounded-lg p-3">
                      <div>
                        <p className="font-medium">Bing Webmaster — Sitemap</p>
                        <p className="text-muted-foreground text-sm">
                          Notifica Bing sobre alterações
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Enviar
                      </Button>
                    </div>
                    <div className="bg-accent/30 flex items-center justify-between rounded-lg p-3">
                      <div>
                        <p className="font-medium">
                          RSS Feed — Distribuição editorial
                        </p>
                        <p className="text-muted-foreground text-sm">
                          Atualiza feed RSS com novos artigos/notícias
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        Regenerar
                      </Button>
                    </div>
                  </div>
                </Card>

                <Card className="p-6 md:col-span-2">
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                    <Link2 className="h-5 w-5" />
                    Validação Contínua
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <h4 className="font-medium text-emerald-800">
                          Schema.org Validation
                        </h4>
                      </div>
                      <p className="text-sm text-emerald-700">
                        JSON-LD válido em todas as páginas publicadas
                      </p>
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                        <h4 className="font-medium text-amber-800">
                          Sitemap News — 12 URLs
                        </h4>
                      </div>
                      <p className="text-sm text-amber-700">
                        Alguns artigos sem data de publicação válida para Google
                        News
                      </p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <h4 className="font-medium text-emerald-800">
                          Robots.txt
                        </h4>
                      </div>
                      <p className="text-sm text-emerald-700">
                        Direcionando crawlers corretamente, sem bloquear
                        recursos
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </Container>
      </Section>
    </div>
  );
}
