import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(process.cwd(), 'src/pages/Blog.tsx'),
  'utf8',
);

describe('Blog editorial publication boundary', () => {
  it('does not render the draft metadata catalog as a public preparation section', () => {
    expect(source).not.toContain('BLOG_DRAFTS_PUBLIC_META');
    expect(source).not.toContain('jse-ep__section');
  });
});
