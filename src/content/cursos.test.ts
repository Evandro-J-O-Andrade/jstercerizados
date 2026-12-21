import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getSupabaseClient: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}));

import {
  getCursoPublicadoBySlug,
  getUnpublishedCourseConcepts,
  listarCursosPublicados,
} from './cursos';

afterEach(() => vi.clearAllMocks());

describe('catálogo público de cursos', () => {
  it('usa a RPC pública e não SELECT direto em courses', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        { slug: 'curso-real', title: 'Curso real', summary: 'Resumo real' },
      ],
      error: null,
    });
    mocks.getSupabaseClient.mockReturnValue({ rpc });

    await expect(listarCursosPublicados()).resolves.toEqual({
      status: 'ok',
      cursos: [
        { slug: 'curso-real', title: 'Curso real', summary: 'Resumo real' },
      ],
    });
    expect(rpc).toHaveBeenCalledWith('list_public_courses');
  });

  it('resolve o registro publicado pelo slug através da mesma RPC', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        { slug: 'outro-curso', title: 'Outro', summary: '' },
        { slug: 'curso-real', title: 'Curso real', summary: 'Resumo real' },
      ],
      error: null,
    });
    mocks.getSupabaseClient.mockReturnValue({ rpc });

    await expect(getCursoPublicadoBySlug('curso-real')).resolves.toEqual({
      slug: 'curso-real',
      title: 'Curso real',
      summary: 'Resumo real',
    });
  });

  it('remove do bloco de conceitos somente slugs confirmados como publicados', () => {
    const visible = getUnpublishedCourseConcepts([
      { slug: 'portaria-e-atendimento', title: 'Publicado', summary: '' },
    ]);

    expect(
      visible.some((course) => course.slug === 'portaria-e-atendimento'),
    ).toBe(false);
    expect(visible).toHaveLength(5);
  });
});
