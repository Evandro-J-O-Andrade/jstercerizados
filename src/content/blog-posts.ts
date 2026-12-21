export type BlogArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] }
  /**
   * Imagem interna inserida entre seções (não é a capa). O kit editorial
   * fornece `galeria/foto-0N.webp` sem texto impresso, portanto pode usar
   * `object-cover` sem risco de cortar letras. `caption` é opcional e deve
   * descrever a figura; `alt` é obrigatório.
   */
  | { type: 'image'; src: string; alt: string; caption?: string }
  /**
   * Chamada contextual ao fim do artigo. Existe para que um guia aponte para o
   * próximo passo real (serviço, vaga, curso ou contato) sem inventar destino:
   * `href` precisa ser uma rota interna existente.
   */
  | { type: 'cta'; label: string; href: string };

export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  updatedDate?: string;
  readTime: string;
  category: string;
  authorName: string;
  keywords: string[];
  blocks: BlogArticleBlock[];
  /**
   * Arte editorial do kit bronze (`public/images/blog/<tema>/`). Opcional de
   * propósito: nem todo artigo tem capa produzida e nenhum artigo deve exibir
   * imagem quebrada. As artes são propostas editoriais — não são registros do
   * `blog_posts` no Supabase (ver `manifesto-blog.json`).
   */
  coverImage?: string;
  cardImage?: string;
  bannerImage?: string;
  insideImage?: string;
  insideAlt?: string;
  gallery?: string[];
  galleryAlt?: Record<string, string>;
  imageAlt?: string;
  /**
   * Estado editorial. `rascunho` = conteúdo em revisão: a rota pública existe
   * para preview, mas o artigo NÃO entra em sitemap, não recebe HTML
   * prerenderizado indexável e não é anunciado como publicado no Supabase.
   * Ausência do campo significa `publicado` (comportamento dos 6 artigos
   * originais, preservado).
   */
  status?: 'rascunho' | 'publicado';
}

/**
 * Catálogo editorial real, preservado para fallback offline/migração.
 *
 * Quando o CMS público está inicializado, `blog_posts` é a fonte autoritativa;
 * este JSON só é usado quando a fonte remota não está disponível/ativada.
 * O prerender lê o mesmo envelope versionado quando o artigo já foi importado.
 *
 * IMPORTANTE (segurança editorial): rascunhos NÃO são importados aqui. O arquivo
 * completo `blog-posts-rascunhos.json` permanece como fonte editorial preservada
 * para revisão/migração futura ao CMS, mas seu conteúdo (corpo/blocos/imagens/
 * slugs) não deve entrar no bundle público de produção nem ser acessível a
 * visitantes anônimos. Para a seção pública "Em preparação" expomos apenas
 * metadados informativos sem corpo nem links de preview (`*-meta.json`).
 */
import catalogoJson from './blog-posts.json';
import rascunhosMetaJson from './blog-posts-rascunhos-meta.json';

/** Metadado público e seguro de um tema em preparação (sem corpo/slug/preview). */
export interface BlogDraftPublicMeta {
  title: string;
  category: string;
}

export const BLOG_DRAFTS_PUBLIC_META: BlogDraftPublicMeta[] = (
  rascunhosMetaJson as unknown as BlogDraftPublicMeta[]
).filter(
  (item) =>
    !!item &&
    typeof item.title === 'string' &&
    item.title.trim().length > 0 &&
    typeof item.category === 'string',
);

/** Apenas artigos publicados — catálogo seguro para renderização pública. */
export const BLOG_ARTICLES: BlogArticle[] = (
  catalogoJson as unknown as BlogArticle[]
).filter(
  (article) =>
    !!article &&
    typeof article.slug === 'string' &&
    typeof article.title === 'string' &&
    Array.isArray(article.blocks),
);

/**
 * Formata 'YYYY-MM-DD' sem passar por `new Date()`, que interpretaria a data em
 * UTC e poderia exibir o dia anterior em fusos negativos (ex.: America/Sao_Paulo).
 */
export function formatIsoDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!match) return '';
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/** Estima o tempo de leitura a partir do texto bruto de um artigo. */
export function estimateReadTime(text?: string | null): string {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (!words) return '3 min';
  return `${Math.max(1, Math.round(words / 200))} min`;
}

/** Concatena o texto puro dos blocos editoriais (para leitura/estimativas). */
export function blogArticlePlainText(article: BlogArticle): string {
  return article.blocks
    .map((block) => {
      if (block.type === 'list') return (block.items || []).join(' ');
      // Bloco de imagem não contribui com texto de leitura; a legenda entra
      // como conteúdo textual quando existir.
      if (block.type === 'image') return block.caption || '';
      // CTA contextual: entra no texto de leitura para que busca, resumo e
      // acessibilidade não percam a chamada (o destino fica no href do bloco).
      if (block.type === 'cta') return block.label || '';
      return block.text || '';
    })
    .join(' ')
    .trim();
}

export function getBlogArticleBySlug(
  slug: string | undefined,
): BlogArticle | null {
  if (!slug) return null;
  return BLOG_ARTICLES.find((article) => article.slug === slug) ?? null;
}

export function getAdjacentBlogArticles(slug: string): {
  previous: BlogArticle | null;
  next: BlogArticle | null;
} {
  const index = BLOG_ARTICLES.findIndex((article) => article.slug === slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? BLOG_ARTICLES[index - 1] : null,
    next: index < BLOG_ARTICLES.length - 1 ? BLOG_ARTICLES[index + 1] : null,
  };
}
