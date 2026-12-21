import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOG_ARTICLES } from './blog-posts';
import { CURSOS_CONCEITOS } from './cursos';
import { BLOG_EDITORIAL_TOPICS } from '@/components/editorial/editorial-topics';

function publicAssetExists(src: string) {
  return existsSync(join(process.cwd(), 'public', src.replace(/^\//, '')));
}

describe('editorial premium media catalog', () => {
  it('keeps the banner, cover, card and gallery roles distinct for published articles', () => {
    expect(BLOG_ARTICLES).toHaveLength(6);
    for (const article of BLOG_ARTICLES) {
      expect(article.bannerImage).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/banner\.webp$/,
      );
      expect(article.coverImage).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/capa\.webp$/,
      );
      expect(article.cardImage).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/card\.webp$/,
      );
      expect(article.insideImage).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/inside-01\.webp$/,
      );
      for (const src of [
        article.bannerImage,
        article.coverImage,
        article.cardImage,
        article.insideImage,
        ...(article.gallery || []),
      ]) {
        expect(publicAssetExists(src as string)).toBe(true);
      }
    }
  });

  it('keeps all six course concepts on their own editorial media sessions', () => {
    expect(CURSOS_CONCEITOS).toHaveLength(6);
    for (const course of CURSOS_CONCEITOS) {
      expect(course.bannerImage).toMatch(
        /^\/images\/editorial-premium\/cursos\/.+\/banner\.webp$/,
      );
      expect(course.coverImage).toMatch(
        /^\/images\/editorial-premium\/cursos\/.+\/capa\.webp$/,
      );
      expect(course.cardImage).toMatch(
        /^\/images\/editorial-premium\/cursos\/.+\/card\.webp$/,
      );
      expect(course.gallery?.length).toBe(2);
      for (const src of [
        course.bannerImage,
        course.coverImage,
        course.cardImage,
        ...(course.gallery || []).map((image) => image.src),
      ]) {
        expect(publicAssetExists(src as string)).toBe(true);
      }
    }
  });

  it('uses package cards for each editorial topic without changing its destination', () => {
    expect(BLOG_EDITORIAL_TOPICS).toHaveLength(12);
    for (const topic of BLOG_EDITORIAL_TOPICS) {
      expect(topic.media?.src).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/card\.webp$/,
      );
      expect(publicAssetExists(topic.media?.src || '')).toBe(true);
    }
  });
});
