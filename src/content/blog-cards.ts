import { estimateReadTime, type BlogArticle } from '@/content/blog-posts';
import {
  decodeCmsBlogArticle,
  selectPublishedBlogPosts,
} from '@/content/cms-blog-content';

export type CmsBlogCardSource = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  content?: string | null;
  content_kind?: 'ARTICLE' | 'NEWS' | null;
  status?: string | null;
};

export type BlogArticleCard = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image?: string;
  imageAlt?: string;
};

function localCard(article: BlogArticle): BlogArticleCard {
  return {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category,
    date: article.date,
    readTime: article.readTime,
    image: article.cardImage || article.coverImage,
    imageAlt: article.imageAlt,
  };
}

/**
 * Published CMS rows are authoritative. The local catalogue is only the
 * offline fallback when the CMS source could not be read at all.
 */
export function buildBlogCards(
  localArticles: readonly BlogArticle[],
  remotePosts: readonly CmsBlogCardSource[],
  remoteSourceAvailable: boolean,
): BlogArticleCard[] {
  if (!remoteSourceAvailable) {
    return selectPublishedBlogPosts(localArticles, remotePosts, false).map(
      localCard,
    );
  }

  const source = selectPublishedBlogPosts(localArticles, remotePosts, true);
  return source
    .filter((post) => (post.content_kind || 'ARTICLE') === 'ARTICLE')
    .map((post) => {
      const article = decodeCmsBlogArticle(post.content, post.slug);
      const date =
        article?.date ||
        String(post.published_at || post.created_at || '').slice(0, 10);
      return {
        slug: post.slug,
        title: article?.title || post.title,
        excerpt: article?.excerpt || post.excerpt || '',
        category: article?.category || 'Blog',
        date,
        readTime:
          article?.readTime || estimateReadTime(post.content || post.excerpt),
        image:
          article?.cardImage ||
          article?.coverImage ||
          post.cover_image_url ||
          undefined,
        imageAlt: article?.imageAlt || article?.title || post.title,
      };
    });
}
