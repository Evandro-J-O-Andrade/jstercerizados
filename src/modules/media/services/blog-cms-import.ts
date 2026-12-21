import type { BlogArticle, BlogArticleBlock } from '@/content/blog-posts';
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isBlogArticleBlock(value: unknown): value is BlogArticleBlock {
  if (!isRecord(value) || typeof value.type !== 'string') return false;
  if (value.type === 'paragraph' || value.type === 'heading') {
    return typeof value.text === 'string' && value.text.trim().length > 0;
  }
  if (value.type === 'list') {
    return (
      Array.isArray(value.items) &&
      value.items.length > 0 &&
      value.items.every(
        (item) => typeof item === 'string' && item.trim().length > 0,
      )
    );
  }
  if (value.type === 'image') {
    return (
      typeof value.src === 'string' &&
      value.src.trim().length > 0 &&
      typeof value.alt === 'string' &&
      value.alt.trim().length > 0 &&
      (value.caption === undefined || typeof value.caption === 'string')
    );
  }
  if (value.type === 'cta') {
    return (
      typeof value.label === 'string' &&
      value.label.trim().length > 0 &&
      typeof value.href === 'string' &&
      /^\/[a-z0-9]/i.test(value.href) &&
      !/^\/\//.test(value.href)
    );
  }
  return false;
}

/** Validates an editorial upload before it can reach the authenticated CMS. */
export function parseEditorialDraftCatalog(input: unknown): BlogArticle[] {
  if (!Array.isArray(input) || input.length !== 15) {
    throw new Error('O catálogo editorial deve conter exatamente 15 artigos.');
  }
  const slugs = new Set<string>();
  return input.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`Artigo ${index + 1} inválido.`);
    }
    const requiredStrings = [
      'slug',
      'title',
      'excerpt',
      'date',
      'readTime',
      'category',
      'authorName',
    ];
    for (const field of requiredStrings) {
      if (typeof item[field] !== 'string' || !String(item[field]).trim()) {
        throw new Error(`Artigo ${index + 1} sem ${field} válido.`);
      }
    }
    const slug = String(item.slug).trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Slug editorial inválido: ${slug}`);
    }
    if (slugs.has(slug)) throw new Error(`Slug editorial duplicado: ${slug}`);
    slugs.add(slug);
    if (item.status !== 'rascunho') {
      throw new Error(`O artigo ${slug} não está marcado como rascunho.`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(item.date))) {
      throw new Error(`Data editorial inválida: ${slug}`);
    }
    if (
      !Array.isArray(item.keywords) ||
      item.keywords.some((keyword) => typeof keyword !== 'string')
    ) {
      throw new Error(`Palavras-chave inválidas: ${slug}`);
    }
    if (
      !Array.isArray(item.blocks) ||
      item.blocks.length === 0 ||
      item.blocks.some((block) => !isBlogArticleBlock(block))
    ) {
      throw new Error(`Blocos editoriais inválidos: ${slug}`);
    }
    return item as unknown as BlogArticle;
  });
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
