import { beforeEach, describe, expect, it, vi } from 'vitest';

const fromMock = vi.fn();

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({ from: fromMock }),
}));

describe('consulta pública do Jornal', () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it('não envia content_kind enquanto a coluna não existir no schema publicado', async () => {
    const { listarNoticias } = await import('@/content/noticias');

    const resultado = await listarNoticias();

    expect(resultado).toEqual({
      status: 'vazio',
      noticias: [],
      reason: 'classificacao_editorial_indisponivel',
    });
    expect(fromMock).not.toHaveBeenCalled();
  });
});
