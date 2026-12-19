import type { BlogArticle } from '@/content/blog-posts';
import { encodeCmsBlogArticle } from '@/content/cms-blog-content';

export function slugifyBlogCategory(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Maps one approved source article to the installed CMS table contract. */
export function buildPublishedBlogPostInsert(
  article: BlogArticle,
  tenantId: string,
  categoryId: string,
) {
  if (!tenantId.trim() || !categoryId.trim()) {
    throw new Error(
      'Tenant e categoria reais são obrigatórios para importar o artigo.',
    );
  }
  const content = encodeCmsBlogArticle(article);
  return {
    tenant_id: tenantId,
    category_id: categoryId,
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    content,
    cover_image_url: article.coverImage ?? null,
    status: 'PUBLISHED' as const,
    published_at: `${article.date}T12:00:00.000Z`,
    seo_title: article.title,
    seo_description: article.excerpt,
    content_kind: 'ARTICLE' as const,
  };
}
