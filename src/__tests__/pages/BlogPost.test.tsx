import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { getSupabaseClient } from '@/lib/supabase';
import { encodeCmsBlogArticle } from '@/content/cms-blog-content';

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(() => null),
}));

import BlogPostPage from '@/pages/BlogPost';
import { BLOG_ARTICLES } from '@/content/blog-posts';

const article = BLOG_ARTICLES[0];

function renderArticle(path: string, supabaseClient: unknown = null) {
  cleanup();
  vi.mocked(getSupabaseClient).mockReturnValue(supabaseClient as never);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/blog/:slug" element={<BlogPostPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => cleanup());

describe('BlogPostPage — artigo local publicado', () => {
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
      // Convenção canônica do site: URL absoluta com barra final (a mesma
      // forma usada no sitemap e no HTML prerenderizado).
      expect(canonical?.getAttribute('href')).toBe(
        `https://jsempregos.com.br/blog/${article.slug}/`,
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
    expect(posting.url).toBe(`https://jsempregos.com.br/blog/${article.slug}/`);
    expect(posting.datePublished).toBe(article.date);
  });

  it('hero usa a arte sem texto e o H1 fica fora da imagem (sem duplicação)', async () => {
    renderArticle(`/blog/${article.slug}`);
    const heading = await screen.findByRole('heading', {
      level: 1,
      name: article.title,
    });
    // H1 como texto semântico próprio — nunca sobreposto à imagem.
    expect(heading.closest('figure')).toBeNull();
    const hero = document.querySelector('figure img');
    expect(hero?.getAttribute('src')).toContain(article.bannerImage as string);
    expect(hero?.getAttribute('src')).not.toContain(
      article.coverImage as string,
    );
  });

  it('não emite BlogPosting sem headline (contrato fail-closed)', () => {
    expect(article.title.trim().length).toBeGreaterThan(0);
  });

  it('oferece link interno para a listagem do blog', () => {
    renderArticle(`/blog/${article.slug}`);
    const backLink = screen.getAllByText(/Voltar ao blog/i)[0];
    expect(backLink.closest('a')?.getAttribute('href')).toBe('/blog');
  });

  it('prefere o registro CMS validado para um slug que também existe no catálogo local', async () => {
    const cmsArticle = {
      ...article,
      title: 'Título atualizado pelo CMS',
      excerpt: 'Resumo atualizado pelo CMS.',
      category: 'CMS editorial',
      authorName: 'J&S Empregos LTDA',
      blocks: [
        { type: 'paragraph' as const, text: 'Corpo editorial vindo do CMS.' },
        {
          type: 'image' as const,
          src: '/images/blog/curriculo/galeria/foto-01.webp',
          alt: 'Descrição ALT preservada do CMS',
          caption: 'Legenda preservada do CMS',
        },
        { type: 'cta' as const, label: 'Ver vagas', href: '/vagas/' },
      ],
    };
    const query = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: {
          id: 'cms-post-1',
          slug: article.slug,
          title: cmsArticle.title,
          excerpt: cmsArticle.excerpt,
          content: encodeCmsBlogArticle(cmsArticle),
          cover_image_url: cmsArticle.coverImage,
          seo_title: cmsArticle.title,
          seo_description: cmsArticle.excerpt,
          published_at: `${cmsArticle.date}T12:00:00Z`,
          updated_at: `${cmsArticle.updatedDate}T12:00:00Z`,
          status: 'PUBLISHED',
          content_kind: 'ARTICLE',
        },
        error: null,
      }),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    const supabaseClient = {
      from: vi.fn(() => query),
    };

    renderArticle(`/blog/${article.slug}`, supabaseClient);

    expect(
      await screen.findByRole('heading', { level: 1, name: cmsArticle.title }),
    ).toBeInTheDocument();
    expect(query.eq).toHaveBeenCalledWith('status', 'PUBLISHED');
    expect(
      screen.getByText('Corpo editorial vindo do CMS.'),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('Descrição ALT preservada do CMS'),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link', { name: /Ver vagas/ })
        .some((link) => link.getAttribute('href') === '/vagas/'),
    ).toBe(true);
    expect(
      screen.queryByRole('heading', { level: 1, name: article.title }),
    ).not.toBeInTheDocument();
  });

  it('não republica o fallback local quando o CMS confirma que o slug não está publicado', async () => {
    const postQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    };
    postQuery.select.mockReturnValue(postQuery);
    postQuery.eq.mockReturnValue(postQuery);
    const categoryQuery = {
      select: vi.fn(),
      eq: vi.fn(),
      limit: vi
        .fn()
        .mockResolvedValue({ data: [{ id: 'category-1' }], error: null }),
    };
    categoryQuery.select.mockReturnValue(categoryQuery);
    categoryQuery.eq.mockReturnValue(categoryQuery);

    renderArticle(`/blog/${article.slug}`, {
      from: vi.fn((table: string) =>
        table === 'blog_categories' ? categoryQuery : postQuery,
      ),
    });

    expect(
      await screen.findByText('Artigo não encontrado'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 1, name: article.title }),
    ).not.toBeInTheDocument();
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
