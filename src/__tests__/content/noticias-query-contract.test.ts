import { beforeEach, describe, expect, it, vi } from 'vitest';

const fromMock = vi.fn();

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({ from: fromMock }),
}));

describe('consulta pública do Jornal', () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it('descobre a coluna e permanece fail-closed quando ela ainda não existe', async () => {
    const query = {
      select: vi.fn(() => query),
      eq: vi.fn(() => query),
      not: vi.fn(() => query),
      order: vi.fn(() => query),
      limit: vi.fn(() => query),
      then: (resolve: (value: unknown) => unknown) =>
        Promise.resolve({
          data: null,
          error: { message: 'column blog_posts.content_kind does not exist' },
        }).then(resolve),
    };
    fromMock.mockReturnValue(query);

    const { listarNoticias } = await import('@/content/noticias');

    const resultado = await listarNoticias();

    expect(resultado).toEqual({
      status: 'vazio',
      noticias: [],
      reason: 'classificacao_editorial_indisponivel',
    });
    expect(fromMock).toHaveBeenCalledWith('blog_posts');
    expect(query.select).toHaveBeenCalledWith(
      expect.stringContaining('content_kind'),
    );
  });
});
