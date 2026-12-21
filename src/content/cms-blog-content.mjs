const CMS_BLOG_ARTICLE_FORMAT = 'jse-blog-article';
const CMS_BLOG_ARTICLE_VERSION = 1;

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isSafeImageUrl(value) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value !== value.trim() ||
    /[\u0000-\u001f\\]/.test(value)
  ) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isSafeInternalHref(value) {
  return typeof value === 'string' && value.startsWith('/') &&
    !value.startsWith('//') && !/[\u0000-\u001f\\]/.test(value);
}

function isArticleBlock(value) {
  if (!isRecord(value)) return false;
  if (value.type === 'paragraph' || value.type === 'heading') return typeof value.text === 'string';
  if (value.type === 'list') return Array.isArray(value.items) && value.items.every((item) => typeof item === 'string');
  if (value.type === 'image') {
    return isSafeImageUrl(value.src) && typeof value.alt === 'string' && !!value.alt.trim() &&
      (value.caption === undefined || typeof value.caption === 'string');
  }
  if (value.type === 'cta') return typeof value.label === 'string' && !!value.label.trim() && isSafeInternalHref(value.href);
  return false;
}

function isBlogArticle(value, expectedSlug) {
  if (!isRecord(value)) return false;
  if (
    typeof value.slug !== 'string' ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug) ||
    (expectedSlug !== undefined && value.slug !== expectedSlug) ||
    typeof value.title !== 'string' ||
    typeof value.excerpt !== 'string' ||
    !isIsoDate(value.date) ||
    (value.updatedDate !== undefined && !isIsoDate(value.updatedDate)) ||
    typeof value.readTime !== 'string' ||
    typeof value.category !== 'string' ||
    typeof value.authorName !== 'string' ||
    !Array.isArray(value.keywords) ||
    !value.keywords.every((keyword) => typeof keyword === 'string') ||
    !Array.isArray(value.blocks) ||
    !value.blocks.every(isArticleBlock)
  ) return false;

  for (const key of ['coverImage', 'cardImage', 'bannerImage', 'insideImage']) {
    if (value[key] !== undefined && !isSafeImageUrl(value[key])) return false;
  }
  if (value.gallery !== undefined && (!Array.isArray(value.gallery) || !value.gallery.every(isSafeImageUrl))) return false;
  if (value.galleryAlt !== undefined && (!isRecord(value.galleryAlt) ||
    Object.entries(value.galleryAlt).some(([src, alt]) =>
      !isSafeImageUrl(src) || !value.gallery?.includes(src) || typeof alt !== 'string' || !alt.trim()
    ))) return false;
  if (value.imageAlt !== undefined && typeof value.imageAlt !== 'string') return false;
  if (value.status !== undefined && value.status !== 'rascunho' && value.status !== 'publicado') return false;
  return true;
}

/** Serializa a estrutura editorial inteira em `blog_posts.content` (text). */
export function encodeCmsBlogArticle(article) {
  if (!isBlogArticle(article, article?.slug)) throw new Error('Artigo editorial inválido para gravação no CMS.');
  return JSON.stringify({ format: CMS_BLOG_ARTICLE_FORMAT, version: CMS_BLOG_ARTICLE_VERSION, article });
}

/** Lê somente o envelope versionado e validado; legado/inválido retorna null. */
export function decodeCmsBlogArticle(content, expectedSlug) {
  if (typeof content !== 'string' || !content.trim()) return null;
  try {
    const envelope = JSON.parse(content);
    if (!isRecord(envelope) || envelope.format !== CMS_BLOG_ARTICLE_FORMAT ||
        envelope.version !== CMS_BLOG_ARTICLE_VERSION || !isBlogArticle(envelope.article, expectedSlug)) return null;
    return envelope.article;
  } catch {
    return null;
  }
}

/** Identifica envelopes deste contrato para nunca os exibir como texto bruto. */
export function isCmsBlogArticleEnvelope(content) {
  if (typeof content !== 'string' || !content.trim()) return false;
  try {
    const envelope = JSON.parse(content);
    return isRecord(envelope) && envelope.format === CMS_BLOG_ARTICLE_FORMAT;
  } catch {
    return false;
  }
}

/** CMS is authoritative when reachable; local real content is an offline fallback only. */
export function selectPublishedBlogPosts(localPosts, remotePosts, remoteSourceAvailable) {
  const source = remoteSourceAvailable ? remotePosts : localPosts;
  const seen = new Set();
  const selected = [];
  for (const post of Array.isArray(source) ? source : []) {
    if (!isRecord(post) || typeof post.slug !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) continue;
    if (seen.has(post.slug)) continue;
    const status = typeof post.status === 'string' ? post.status.toUpperCase() : post.status;
    const published = status === undefined || status === null ||
      status === 'PUBLISHED' || (!remoteSourceAvailable && status === 'PUBLICADO');
    const kind = String(post.content_kind || 'ARTICLE').toUpperCase();
    if (!published || (kind !== 'ARTICLE' && kind !== 'NEWS')) continue;
    seen.add(post.slug);
    selected.push(post);
  }
  return selected;
}

/** Shared HTML/React gallery: do not render the hero or inline insiders twice. */
export function getArticleGallery(article) {
  const used = new Set([
    article.bannerImage,
    article.cardImage,
    article.coverImage,
    article.insideImage,
  ]);
  for (const block of article.blocks || []) {
    if (block?.type === 'image') used.add(block.src);
  }
  const gallery = [];
  for (const src of Array.isArray(article.gallery) ? article.gallery : []) {
    if (!isSafeImageUrl(src) || used.has(src)) continue;
    used.add(src);
    gallery.push({
      src,
      alt: article.galleryAlt?.[src] || `Imagem complementar — ${article.title}`,
    });
  }
  return gallery;
}

/** The authenticated/public query row is authoritative for publication. */
export function getPublishedCmsBlogArticle(post) {
  if (!isRecord(post) || post.status !== 'PUBLISHED' || post.content_kind === 'NEWS') return null;
  const article = decodeCmsBlogArticle(post.content, post.slug);
  return article ? { ...article, status: 'publicado' } : null;
}
