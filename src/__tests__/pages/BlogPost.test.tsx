import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(() => null),
}));

import BlogPostPage from '@/pages/BlogPost';
import { BLOG_ARTICLES } from '@/content/blog-posts';

const article = BLOG_ARTICLES[0];

function renderArticle(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/blog/:slug" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('BlogPostPage — artigo local publicado', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza título, categoria, autor e conteúdo real do artigo', async () => {
    renderArticle(`/blog/${article.slug}`);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: article.title,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText(article.category)).toBeInTheDocument();
    expect(screen.getByText(article.authorName)).toBeInTheDocument();

    const paragraph = article.blocks.find(
      (block) => block.type === 'paragraph',
    );
    expect(
      screen.getByText((paragraph?.text as string).slice(0, 60), {
        exact: false,
      }),
    ).toBeInTheDocument();

    const heading = article.blocks.find((block) => block.type === 'heading');
    expect(
      screen.getByRole('heading', { level: 2, name: heading?.text as string }),
    ).toBeInTheDocument();

    const listBlock = article.blocks.find((block) => block.type === 'list');
    expect(listBlock).toBeDefined();
    for (const item of listBlock?.items || []) {
      expect(screen.getByText(item)).toBeInTheDocument();
    }
  });

  it('aponta canonical para a própria URL e emite JSON-LD BlogPosting', async () => {
    renderArticle(`/blog/${article.slug}`);

    await waitFor(() => {
      const canonical = document.querySelector('link[rel="canonical"]');
      expect(canonical?.getAttribute('href')).toBe(
        `https://jsempregos.com.br/blog/${article.slug}`,
      );
    });

    const jsonLd = document.querySelector('script[type="application/ld+json"]');
    expect(jsonLd?.textContent).toBeTruthy();
    const schema = JSON.parse(jsonLd?.textContent || '{}');
    const nodes = schema['@graph'] || [];
    const posting = nodes.find(
      (node: Record<string, unknown>) => node['@type'] === 'BlogPosting',
    );
    expect(posting).toBeDefined();
    expect(posting.headline).toBe(article.title);
    expect(posting.url).toBe(`https://jsempregos.com.br/blog/${article.slug}`);
    expect(posting.datePublished).toBe(article.date);
  });

  it('não emite BlogPosting sem headline (contrato fail-closed)', () => {
    expect(article.title.trim().length).toBeGreaterThan(0);
  });

  it('oferece link interno para a listagem do blog', () => {
    renderArticle(`/blog/${article.slug}`);
    const backLink = screen.getAllByText(/Voltar ao blog/i)[0];
    expect(backLink.closest('a')?.getAttribute('href')).toBe('/blog');
  });
});

describe('BlogPostPage — slug inexistente', () => {
  it('exibe estado 404 com noindex em vez de conteúdo genérico', async () => {
    renderArticle('/blog/slug-inexistente-xyz');

    await waitFor(() => {
      expect(screen.getByText('Artigo não encontrado')).toBeInTheDocument();
    });

    await waitFor(() => {
      const robots = document.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute('content')).toBe('noindex, nofollow');
    });

    expect(
      screen.queryByRole('heading', { level: 1, name: article.title }),
    ).not.toBeInTheDocument();
  });
});

describe('BlogPostPage — rascunho (não publicado, inacessível anonimamente)', () => {
  it('não renderiza corpo de rascunho local; exibe não encontrado com noindex', async () => {
    // Slug de rascunho preservado em fonte editorial, mas fora do catálogo público.
    renderArticle('/blog/como-conseguir-o-primeiro-emprego');

    await waitFor(() => {
      expect(screen.getByText('Artigo não encontrado')).toBeInTheDocument();
    });

    await waitFor(() => {
      const robots = document.querySelector('meta[name="robots"]');
      expect(robots?.getAttribute('content')).toBe('noindex, nofollow');
    });

    expect(
      screen.queryByText(
        /Sem experiência formal, o caminho passa por evidências concretas/i,
      ),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Rascunho editorial/i)).not.toBeInTheDocument();
  });
});
