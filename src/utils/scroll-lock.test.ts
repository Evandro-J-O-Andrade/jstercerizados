import { describe, expect, it, beforeEach } from 'vitest';
import { acquireScrollLock } from './scroll-lock';

describe('scroll-lock', () => {
  beforeEach(() => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  });

  it('keeps the document locked until every owner releases it', () => {
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'scroll';

    const releaseCinema = acquireScrollLock();
    const releaseDrawer = acquireScrollLock();

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('hidden');

    releaseCinema();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('hidden');

    releaseDrawer();
    expect(document.documentElement.style.overflow).toBe('auto');
    expect(document.body.style.overflow).toBe('scroll');
  });

  it('makes release idempotent', () => {
    const release = acquireScrollLock();
    release();
    release();
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
  });
});
