import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  cmsContentRepository,
  type CmsContentRecord,
} from '../services/cms-content.repository';
import {
  LayoutDashboard,
  FileText,
  Search,
  Settings,
  Plus,
  ExternalLink,
  Image as LucideImage,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { HelpTrigger } from '@/components/help';

interface ContentItem {
  id: string;
  title: string;
  type: 'page' | 'service' | 'article' | 'course' | 'banner' | 'category';
  status: CmsContentRecord['status'];
  slug: string;
  updatedAt: string;
  seoScore?: number;
}

type CmsContentItem = ContentItem & Pick<CmsContentRecord, 'kind'>;

/*
  {
    id: '1',
    title: 'Terceirização de Limpeza em Arujá',
    type: 'service',
    status: 'published',
    slug: '/servicos/terceirizacao-limpeza',
    updatedAt: '2026-12-05',
    seoScore: 87,
  },
  {
    id: '2',
    title: 'Como preparar seu currículo',
    type: 'article',
    status: 'published',
    slug: '/blog/como-preparar-curriculo',
    updatedAt: '2026-12-03',
    seoScore: 92,
  },
  {
    id: '3',
    title: 'Curso de Portaria e Controle de Acesso',
    type: 'course',
    status: 'draft',
    slug: '/cursos/portaria-controle-acesso',
    updatedAt: '2026-12-07',
    seoScore: 65,
  },
  {
    id: '4',
    title: 'Banner Hero - Vagas',
    type: 'banner',
    status: 'published',
    slug: '/vagas',
    updatedAt: '2026-11-28',
  },
  {
    id: '5',
    title: 'Empresas - Página Institucional',
    type: 'page',
    status: 'published',
    slug: '/empresas',
    updatedAt: '2026-11-20',
    seoScore: 78,
  },
  {
    id: '6',
    title: 'Vagas de Tecnologia em São Paulo',
    type: 'article',
    status: 'draft',
    slug: '/jornal/vagas-tecnologia-sp',
    updatedAt: '2026-12-06',
    seoScore: 71,
  },
];
*/

const statusLabels: Record<ContentItem['status'], string> = {
  draft: 'Rascunho',
  scheduled: 'Agendado',
  published: 'Publicado',
  archived: 'Arquivado',
};

const statusColors: Record<
  ContentItem['status'],
  'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'outline'
> = {
  draft: 'warning',
  scheduled: 'secondary',
  published: 'success',
  archived: 'default',
};

const typeIcons = {
  page: LayoutDashboard,
  service: FileText,
  article: FileText,
  course: FileText,
  banner: LucideImage,
  category: Settings,
};

export default function CmsPage() {
  const { currentTenantId } = useAuth();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('content');
  const [content, setContent] = useState<CmsContentItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [isImportingBlog, setIsImportingBlog] = useState(false);
  const [isImportingDraftCatalog, setIsImportingDraftCatalog] = useState(false);
  const [seoRebuildPending, setSeoRebuildPending] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const draftCatalogInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoadError(null);
    if (!currentTenantId) {
      setContent([]);
      return () => {
        active = false;
      };
    }
    cmsContentRepository
      .listByTenant(currentTenantId)
      .then((records) => {
        if (!active) return;
        setContent(
          records.map((record) => ({
            id: record.id,
            title: record.title,
            type:
              record.kind === 'service'
                ? 'service'
                : record.kind === 'course'
                  ? 'course'
                  : record.kind === 'faq'
                    ? 'category'
                    : record.kind === 'blog' || record.kind === 'news'
                      ? 'article'
                      : 'page',
            status: record.status,
            slug: record.slug,
            updatedAt: record.updatedAt,
            seoScore: record.seoScore,
            kind: record.kind,
          })),
        );
      })
      .catch((error: unknown) => {
        if (active) {
          setContent([]);
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Falha ao carregar conteúdo.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [currentTenantId, refreshVersion]);

  const importApprovedBlogCatalog = async () => {
    if (!currentTenantId) {
      setActionError('Não há tenant ativo para executar esta operação.');
      return;
    }
    setActionError(null);
    setImportNotice(null);
    setIsImportingBlog(true);
    try {
      const result =
        await cmsContentRepository.importApprovedBlogCatalog(currentTenantId);
      const totalPublished = result.articlesImported + result.draftsPublished;
      setImportNotice(
        `CMS confirmou: ${totalPublished} artigo(s) publicado(s), ${result.articlesAlreadyPublished} já publicados e ${result.categoriesCreated} categoria(s) criada(s).`,
      );
      setSeoRebuildPending(true);
      setRefreshVersion((version) => version + 1);
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Falha ao importar artigos aprovados.',
      );
    } finally {
      setIsImportingBlog(false);
    }
  };

  const importApprovedDraftCatalog = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!currentTenantId) {
      setActionError('Não há tenant ativo para executar esta operação.');
      return;
    }
    setActionError(null);
    setImportNotice(null);
    setIsImportingDraftCatalog(true);
    try {
      const input = JSON.parse(await file.text()) as unknown;
      const result = await cmsContentRepository.importApprovedBlogDraftCatalog(
        currentTenantId,
        input,
      );
      const totalPublished = result.articlesImported + result.draftsPublished;
      setImportNotice(
        `CMS confirmou: ${totalPublished} artigo(s) do lote editorial publicado(s), ${result.articlesAlreadyPublished} já publicados e ${result.categoriesCreated} categoria(s) criada(s).`,
      );
      setSeoRebuildPending(true);
      setRefreshVersion((version) => version + 1);
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Falha ao importar o lote editorial aprovado.',
      );
    } finally {
      setIsImportingDraftCatalog(false);
    }
  };

  const togglePublication = async (item: CmsContentItem) => {
    if (!currentTenantId) {
      setActionError('Não há tenant ativo para executar esta operação.');
      return;
    }
    setActionError(null);
    setImportNotice(null);
    setBusyId(item.id);
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      const confirmedStatus = await cmsContentRepository.updateStatus(
        currentTenantId,
        item,
        nextStatus,
      );
      setContent((previous) =>
        previous.map((entry) =>
          entry.id === item.id ? { ...entry, status: confirmedStatus } : entry,
        ),
      );

      // The database confirms the CMS change, but the external outbox worker
      // does not yet confirm a real SEO rebuild or artifact publication.
      setSeoRebuildPending(true);
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Falha ao atualizar publicação.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredContent = content.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.slug.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || item.type === filterType;
    const matchesStatus =
      filterStatus === 'all' || item.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const toggleSelect = (id: string) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    if (selectedItems.length === filteredContent.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredContent.map((i) => i.id));
    }
  };

  return (
    <div className="bg-background min-h-screen">
      <Section className="pt-8 pb-4">
        <Container>
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-foreground text-3xl font-bold">
                CMS Enterprise
              </h1>
              <p className="text-muted-foreground mt-1">
                Gestão unificada de conteúdo, mídia, SEO e publicação
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void importApprovedBlogCatalog()}
                disabled={isImportingBlog || !currentTenantId}
                title="Importa os seis artigos originais do catálogo aprovado, sem sobrescrever slugs existentes."
              >
                {isImportingBlog
                  ? 'Importando artigos…'
                  : 'Importar 6 artigos aprovados'}
              </Button>
              <input
                ref={draftCatalogInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => void importApprovedDraftCatalog(event)}
                aria-label="Arquivo JSON dos 15 artigos em revisão"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => draftCatalogInputRef.current?.click()}
                disabled={isImportingDraftCatalog || !currentTenantId}
                title="Seleciona o JSON local dos 15 artigos aprovados; o corpo não entra no bundle público."
              >
                {isImportingDraftCatalog
                  ? 'Importando 15 artigos...'
                  : 'Importar 15 artigos em revisão'}
              </Button>
              <HelpTrigger
                target={{
                  cellId: 'media',
                  routePattern: '/dashboard/media',
                  actionKey: 'import-blog-catalog',
                }}
                label="Ajuda sobre importação editorial"
              />
              <Button variant="outline" size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Novo Conteúdo
              </Button>
              <Button variant="outline" size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Configurações
              </Button>
              <Button size="sm">
                <ExternalLink className="mr-2 h-4 w-4" />
                Ver Site Público
              </Button>
            </div>
          </div>

          {loadError && (
            <p
              role="alert"
              className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700"
            >
              Não foi possível carregar o conteúdo real: {loadError}
            </p>
          )}
          {actionError && (
            <p
              role="alert"
              className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700"
            >
              Operação não concluída: {actionError}
            </p>
          )}
          {importNotice && (
            <p
              role="status"
              className="mb-6 rounded-lg border border-emerald-600/30 bg-emerald-600/10 p-4 text-sm text-emerald-800"
            >
              {importNotice}
            </p>
          )}
          {seoRebuildPending && (
            <p
              role="status"
              className="mb-6 rounded-lg border border-amber-600/30 bg-amber-600/10 p-4 text-sm text-amber-900"
            >
              A alteração do CMS foi confirmada; rebuild SEO não. O dispatcher
              remoto atual registra `sent` sem executar o pipeline, portanto
              sitemap, CSV e HTML prerender permanecem pendentes de uma entrega
              real.
            </p>
          )}

          <Tabs defaultValue={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="content">
                Conteúdo (
                {content.filter((c) => c.status === 'published').length}{' '}
                publicados)
              </TabsTrigger>
              <TabsTrigger value="media">
                Mídia ({content.filter((c) => c.type === 'banner').length}{' '}
                banners)
              </TabsTrigger>
              <TabsTrigger value="seo">
                SEO (
                {content.filter((c) => c.seoScore && c.seoScore >= 80).length}{' '}
                otimizados)
              </TabsTrigger>
              <TabsTrigger value="audit">Auditoria</TabsTrigger>
            </TabsList>

            <TabsContent value="content">
              <Card className="mt-6">
                <div className="border-border border-b p-4">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="relative max-w-md flex-1">
                      <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                      <Input
                        placeholder="Buscar por título, slug..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Select
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value)}
                    >
                      <option value="all">Todos os tipos</option>
                      <option value="page">Páginas</option>
                      <option value="service">Serviços</option>
                      <option value="article">Artigos</option>
                      <option value="course">Cursos</option>
                      <option value="banner">Banners</option>
                      <option value="category">Categorias</option>
                    </Select>
                    <Select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">Todos os status</option>
                      <option value="published">Publicado</option>
                      <option value="scheduled">Agendado</option>
                      <option value="draft">Rascunho</option>
                      <option value="archived">Arquivado</option>
                    </Select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-border border-b">
                        <th className="text-muted-foreground w-12 p-4 text-left font-medium">
                          <input
                            type="checkbox"
                            checked={
                              selectedItems.length === filteredContent.length &&
                              filteredContent.length > 0
                            }
                            onChange={toggleAll}
                            className="border-border rounded"
                          />
                        </th>
                        <th className="text-muted-foreground p-4 text-left font-medium">
                          Conteúdo
                        </th>
                        <th className="text-muted-foreground w-32 p-4 text-left font-medium">
                          Tipo
                        </th>
                        <th className="text-muted-foreground w-32 p-4 text-left font-medium">
                          Status
                        </th>
                        <th className="text-muted-foreground w-40 p-4 text-left font-medium">
                          SEO
                        </th>
                        <th className="text-muted-foreground w-48 p-4 text-left font-medium">
                          Atualizado
                        </th>
                        <th className="text-muted-foreground w-40 p-4 text-left font-medium">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredContent.map((item) => {
                        const Icon = typeIcons[item.type];
                        return (
                          <tr
                            key={item.id}
                            className="border-border/50 hover:bg-accent/30 border-b"
                          >
                            <td className="p-4">
                              <input
                                type="checkbox"
                                checked={selectedItems.includes(item.id)}
                                onChange={() => toggleSelect(item.id)}
                                className="border-border rounded"
                              />
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <Icon className="text-muted-foreground h-5 w-5" />
                                <div>
                                  <p className="text-foreground font-medium">
                                    {item.title}
                                  </p>
                                  <p className="text-muted-foreground max-w-xs truncate text-xs">
                                    {item.slug}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="text-muted-foreground p-4 text-sm capitalize">
                              {item.type}
                            </td>
                            <td className="p-4">
                              <Badge variant={statusColors[item.status]}>
                                {statusLabels[item.status]}
                              </Badge>
                            </td>
                            <td className="p-4">
                              {item.seoScore !== undefined ? (
                                <div className="flex items-center gap-2">
                                  <div className="bg-muted h-2 w-24 overflow-hidden rounded-full">
                                    <div
                                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-500"
                                      style={{ width: `${item.seoScore}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium">
                                    {item.seoScore}%
                                  </span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground text-xs">
                                  —
                                </span>
                              )}
                            </td>
                            <td className="text-muted-foreground p-4 text-sm">
                              {item.updatedAt}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  title="Editar"
                                >
                                  <Settings className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  title="Publicar/Despublicar"
                                  onClick={() => void togglePublication(item)}
                                  disabled={busyId === item.id}
                                >
                                  {item.status === 'published' ? (
                                    <svg
                                      className="h-4 w-4"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M17 18a5 5 0 0 0-10 0" />
                                      <path d="M12 2v20" />
                                      <path d="M9 18h6" />
                                    </svg>
                                  ) : (
                                    <svg
                                      className="h-4 w-4"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                    >
                                      <path d="M12 19v-6" />
                                      <path d="M12 5v-2" />
                                      <path d="M19 12H5" />
                                      <path d="M12 5a7 7 0 0 1 0 14" />
                                    </svg>
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0"
                                  title="Ver no site"
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredContent.length === 0 && (
                  <div className="p-12 text-center">
                    <FileText className="text-muted-foreground mx-auto mb-4 h-12 w-12" />
                    <h3 className="text-foreground text-lg font-medium">
                      Nenhum conteúdo encontrado
                    </h3>
                    <p className="text-muted-foreground mt-1">
                      Ajuste os filtros ou crie novo conteúdo
                    </p>
                  </div>
                )}

                <div className="border-border flex items-center justify-between border-t p-4">
                  <span className="text-muted-foreground text-sm">
                    {filteredContent.length} de {content.length} itens
                    {selectedItems.length > 0 && (
                      <span className="text-primary ml-2 font-medium">
                        ({selectedItems.length} selecionados)
                      </span>
                    )}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedItems.length === 0}
                    >
                      Publicar selecionados
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={selectedItems.length === 0}
                    >
                      Arquivar
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={selectedItems.length === 0}
                    >
                      Excluir
                    </Button>
                  </div>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="media">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">
                    Gerenciamento de Mídia
                  </h2>
                  <Button variant="outline" size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Upload
                  </Button>
                </div>
                <div className="text-muted-foreground p-8 text-center">
                  <LucideImage className="mx-auto mb-4 h-16 w-16 opacity-50" />
                  <p>
                    Integração com Media Studio — upload, variantes, focal
                    point, acessibilidade
                  </p>
                  <p className="mt-2 text-sm">
                    Conectar ao MediaAssetContract e ResponsiveMedia
                  </p>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="seo">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">SEO Intelligence</h2>
                  <Button variant="outline" size="sm">
                    <Search className="mr-2 h-4 w-4" />
                    Auditar
                  </Button>
                </div>
                <div className="text-muted-foreground p-8 text-center">
                  <Search className="mx-auto mb-4 h-16 w-16 opacity-50" />
                  <p>
                    Sugestões de títulos, descrições, entidades semânticas,
                    links internos
                  </p>
                  <p className="mt-2 text-sm">
                    Gemini Gateway — revisão humana antes da publicação
                  </p>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="audit">
              <Card className="mt-6">
                <div className="border-border flex items-center justify-between border-b p-4">
                  <h2 className="text-lg font-semibold">Auditoria Digital</h2>
                  <Button variant="outline" size="sm">
                    Executar
                  </Button>
                </div>
                <div className="text-muted-foreground p-8 text-center">
                  <svg
                    className="mx-auto mb-4 h-16 w-16 opacity-50"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                  <p>
                    Links quebrados, metadados ausentes, inconsistências de
                    schema, Core Web Vitals
                  </p>
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </Container>
      </Section>
    </div>
  );
}
