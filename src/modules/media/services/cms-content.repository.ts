import { getSupabaseClient } from '@/lib/supabase';
import {
  CONTENT_REGISTRY,
  type CmsContentKind,
} from '@/modules/cms/contracts/content-registry';
import { BLOG_ARTICLES, type BlogArticle } from '@/content/blog-posts';
import {
  decodeCmsBlogArticle,
  encodeCmsBlogArticle,
} from '@/content/cms-blog-content';
import {
  buildPublishedBlogPostInsert,
  parseEditorialDraftCatalog,
  slugifyBlogCategory,
} from './blog-cms-import';
import {
  databaseCmsStatus,
  normalizeCmsStatus,
  type CmsStatus,
} from './cms-status';

export interface CmsContentRecord {
  id: string;
  kind: Exclude<CmsContentKind, 'media'>;
  title: string;
  slug: string;
  status: CmsStatus;
  updatedAt: string;
  seoScore?: number;
  seoTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  primaryKeyword?: string;
  schemaType?: string;
}

export interface CmsBlogCatalogImportResult {
  categoriesCreated: number;
  articlesImported: number;
  draftsPublished: number;
  articlesAlreadyPublished: number;
}

const CMS_KINDS: ReadonlyArray<Exclude<CmsContentKind, 'media'>> = [
  'company',
  'partner',
  'job',
  'service',
  'course',
  'blog',
  'news',
  'faq',
];

function asStatus(value: unknown): CmsContentRecord['status'] | null {
  return normalizeCmsStatus(value);
}

function asText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function mapRecord(
  kind: CmsContentRecord['kind'],
  row: Record<string, unknown>,
): CmsContentRecord | null {
  const id = asText(row.id);
  const title = asText(row.title) ?? asText(row.name) ?? asText(row.question);
  const status = asStatus(row.status);
  if (!id || !title || !status) return null;

  return {
    id,
    kind,
    title,
    slug: asText(row.slug) ?? '',
    status,
    updatedAt: asText(row.updated_at) ?? asText(row.created_at) ?? '',
    seoScore: typeof row.seo_score === 'number' ? row.seo_score : undefined,
    seoTitle: asText(row.seo_title),
    metaDescription: asText(row.meta_description),
    canonicalUrl: asText(row.canonical_url),
    primaryKeyword: asText(row.primary_keyword),
    schemaType: asText(row.schema_type),
  };
}

export class CmsContentRepository {
  async listByTenant(tenantId: string): Promise<CmsContentRecord[]> {
    const supabase = getSupabaseClient();
    if (!supabase || !tenantId) return [];

    const batches = await Promise.all(
      CMS_KINDS.map(async (kind) => {
        const table = CONTENT_REGISTRY[kind].sourceTable;
        let query = supabase.from(table).select('*').eq('tenant_id', tenantId);
        if (kind === 'blog') query = query.eq('content_kind', 'ARTICLE');
        if (kind === 'news') query = query.eq('content_kind', 'NEWS');
        const { data, error } = await query
          .order('updated_at', { ascending: false })
          .limit(100);
        if (error) throw error;
        return (data ?? [])
          .map((row) => mapRecord(kind, row as Record<string, unknown>))
          .filter((row): row is CmsContentRecord => row !== null);
      }),
    );

    const unique = new Map<string, CmsContentRecord>();
    batches
      .flat()
      .forEach((record) => unique.set(`${record.kind}:${record.id}`, record));
    return [...unique.values()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
  }

  async updateStatus(
    tenantId: string,
    record: Pick<CmsContentRecord, 'id' | 'kind'>,
    status: CmsContentRecord['status'],
    publishedAt?: string,
  ): Promise<CmsContentRecord['status']> {
    const supabase = getSupabaseClient();
    if (!supabase || !tenantId) throw new Error('Tenant ativo ausente.');
    const table = CONTENT_REGISTRY[record.kind].sourceTable;
    const { data, error } = await supabase
      .from(table)
      .update({
        status: databaseCmsStatus(record.kind, status),
        ...(status === 'published'
          ? { published_at: publishedAt ?? new Date().toISOString() }
          : {}),
      })
      .eq('id', record.id)
      .eq('tenant_id', tenantId)
      .select('id,status')
      .maybeSingle();
    if (error) throw error;
    if (!data)
      throw new Error(
        'O CMS não confirmou a alteração; verifique o tenant e as permissões efetivas.',
      );
    const confirmedStatus = asStatus((data as Record<string, unknown>).status);
    if (confirmedStatus !== status) {
      throw new Error(
        'O CMS confirmou um estado diferente do solicitado; nenhuma conclusão foi registrada.',
      );
    }
    return confirmedStatus;
  }

  /**
   * Imports only the six approved source articles, using the current authenticated
   * Supabase session so tenant/RBAC/RLS and authorship triggers remain in force.
   */
  private async importBlogCatalog(
    tenantId: string,
    articles: readonly BlogArticle[],
    expectedCount: number,
  ): Promise<CmsBlogCatalogImportResult> {
    const supabase = getSupabaseClient();
    if (!supabase || !tenantId)
      throw new Error('Tenant ativo e sessão autenticada são obrigatórios.');
    if (articles.length !== expectedCount) {
      throw new Error(
        `Esperados ${expectedCount} artigos aprovados; o catálogo atual contém ${articles.length}.`,
      );
    }

    const slugs = new Set(articles.map((article) => article.slug));
    if (slugs.size !== articles.length) {
      throw new Error('O lote contém slugs duplicados.');
    }
    // Validate every envelope before creating categories or mutating the CMS.
    articles.forEach(encodeCmsBlogArticle);

    const categories = [
      ...new Map(
        articles.map((article) => [
          slugifyBlogCategory(article.category),
          article.category,
        ]),
      ),
    ].map(([slug, name]) => ({ slug, name }));
    const [categoryResult, postResult] = await Promise.all([
      supabase
        .from('blog_categories')
        .select('id,name,slug,active')
        .eq('tenant_id', tenantId),
      supabase
        .from('blog_posts')
        .select('id,slug,content,status,title,category_id')
        .eq('tenant_id', tenantId)
        .in(
          'slug',
          articles.map((article) => article.slug),
        ),
    ]);
    if (categoryResult.error) throw categoryResult.error;
    if (postResult.error) throw postResult.error;

    const existingCategories = new Map<
      string,
      { id: string; name: string; active: boolean }
    >();
    for (const row of categoryResult.data ?? []) {
      const slug = typeof row.slug === 'string' ? row.slug : '';
      if (!slug) continue;
      existingCategories.set(slug, {
        id: String(row.id),
        name: String(row.name ?? ''),
        active: row.active === true,
      });
    }
    const missingCategories = categories.filter((category) => {
      const existing = existingCategories.get(category.slug);
      if (existing && (existing.name !== category.name || !existing.active)) {
        throw new Error(
          `Categoria CMS conflitante ou inativa: ${category.name}. Nenhum artigo foi sobrescrito.`,
        );
      }
      return !existing;
    });

    const existingPosts = new Map<string, Record<string, unknown>>();
    for (const row of postResult.data ?? []) {
      const slug = typeof row.slug === 'string' ? row.slug : '';
      if (slug) existingPosts.set(slug, row as Record<string, unknown>);
    }
    const draftsToPublish: Array<{
      id: string;
      slug: string;
      publishedAt: string;
    }> = [];
    let articlesAlreadyPublished = 0;
    for (const article of articles) {
      const existing = existingPosts.get(article.slug);
      if (!existing) continue;
      const currentArticle = decodeCmsBlogArticle(
        String(existing.content ?? ''),
        article.slug,
      );
      const categorySlug = slugifyBlogCategory(article.category);
      const category = existingCategories.get(categorySlug);
      if (
        !currentArticle ||
        JSON.stringify(currentArticle) !== JSON.stringify(article) ||
        String(existing.title ?? '') !== article.title ||
        (category && String(existing.category_id ?? '') !== category.id)
      ) {
        throw new Error(
          `Slug CMS já existe com conteúdo diferente: ${article.slug}. Nenhum conteúdo foi substituído.`,
        );
      }
      const currentStatus = normalizeCmsStatus(existing.status);
      if (currentStatus === 'published') {
        articlesAlreadyPublished += 1;
      } else if (currentStatus === 'draft') {
        draftsToPublish.push({
          id: String(existing.id),
          slug: article.slug,
          publishedAt: `${article.date}T12:00:00.000Z`,
        });
      } else {
        throw new Error(
          `O artigo ${article.slug} está em estado ${String(existing.status)}; revisão manual necessária.`,
        );
      }
    }

    let categoriesCreated = 0;
    if (missingCategories.length) {
      const { data, error } = await supabase
        .from('blog_categories')
        .insert(
          missingCategories.map(({ name, slug }) => ({
            tenant_id: tenantId,
            name,
            slug,
            active: true,
          })),
        )
        .select('id,name,slug,active');
      if (error) throw error;
      if (!Array.isArray(data) || data.length !== missingCategories.length) {
        throw new Error(
          'O CMS não confirmou a criação de todas as categorias; importação interrompida.',
        );
      }
      for (const row of data) {
        existingCategories.set(String(row.slug), {
          id: String(row.id),
          name: String(row.name ?? ''),
          active: row.active === true,
        });
      }
      categoriesCreated = data.length;
    }

    const newArticles = articles.filter(
      (article) => !existingPosts.has(article.slug),
    );
    let articlesImported = 0;
    if (newArticles.length) {
      const rows = newArticles.map((article) => {
        const category = existingCategories.get(
          slugifyBlogCategory(article.category),
        );
        if (!category?.id || !category.active) {
          throw new Error(
            `Categoria CMS ausente para o artigo ${article.slug}; importação interrompida.`,
          );
        }
        return buildPublishedBlogPostInsert(article, tenantId, category.id);
      });
      const { data, error } = await supabase
        .from('blog_posts')
        .insert(rows)
        .select('id,slug,status');
      if (error) throw error;
      if (!Array.isArray(data) || data.length !== rows.length) {
        throw new Error(
          'O CMS não confirmou todas as publicações; não será exibido sucesso parcial.',
        );
      }
      const confirmed = new Map(
        data.map((row) => [String(row.slug), normalizeCmsStatus(row.status)]),
      );
      if (
        newArticles.some(
          (article) => confirmed.get(article.slug) !== 'published',
        )
      ) {
        throw new Error(
          'O CMS retornou estados diferentes de PUBLISHED; revisão manual necessária.',
        );
      }
      articlesImported = data.length;
    }

    let draftsPublished = 0;
    for (const draft of draftsToPublish) {
      const status = await this.updateStatus(
        tenantId,
        { id: draft.id, kind: 'blog' },
        'published',
        draft.publishedAt,
      );
      if (status !== 'published') {
        throw new Error(
          `O CMS não confirmou a publicação do artigo ${draft.slug}.`,
        );
      }
      draftsPublished += 1;
    }

    return {
      categoriesCreated,
      articlesImported,
      draftsPublished,
      articlesAlreadyPublished,
    };
  }

  /** Imports the six approved articles from the canonical public catalog. */
  async importApprovedBlogCatalog(
    tenantId: string,
  ): Promise<CmsBlogCatalogImportResult> {
    return this.importBlogCatalog(tenantId, BLOG_ARTICLES, 6);
  }

  /** One authenticated operation for all 21 approved original records. */
  async importApprovedCompleteBlogCatalog(
    tenantId: string,
    input: unknown,
  ): Promise<CmsBlogCatalogImportResult> {
    const draftArticles = parseEditorialDraftCatalog(input);
    return this.importBlogCatalog(
      tenantId,
      [...BLOG_ARTICLES, ...draftArticles],
      21,
    );
  }

  /** Imports the 15 approved draft records supplied by the authenticated CMS operator. */
  async importApprovedBlogDraftCatalog(
    tenantId: string,
    input: unknown,
  ): Promise<CmsBlogCatalogImportResult> {
    const articles = parseEditorialDraftCatalog(input);
    return this.importBlogCatalog(tenantId, articles, 15);
  }
}

export const cmsContentRepository = new CmsContentRepository();
