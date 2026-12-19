import type { BlogArticle } from './blog-posts';

export function encodeCmsBlogArticle(article: BlogArticle): string;
export function decodeCmsBlogArticle(
  content: string | null | undefined,
  expectedSlug?: string,
): BlogArticle | null;
export function isCmsBlogArticleEnvelope(content: string | null | undefined): boolean;
export function selectPublishedBlogPosts<TLocal, TRemote>(
  localPosts: readonly TLocal[],
  remotePosts: readonly TRemote[],
  remoteSourceAvailable: true,
): TRemote[];
export function selectPublishedBlogPosts<TLocal, TRemote>(
  localPosts: readonly TLocal[],
  remotePosts: readonly TRemote[],
  remoteSourceAvailable: false,
): TLocal[];
export function selectPublishedBlogPosts<TLocal, TRemote>(
  localPosts: readonly TLocal[],
  remotePosts: readonly TRemote[],
  remoteSourceAvailable: boolean,
): Array<TLocal | TRemote>;
