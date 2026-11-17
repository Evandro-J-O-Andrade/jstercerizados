import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePublicServices, usePublicServiceBySlug } from '../useServices';

const { mockFindPublicServices, mockFindPublicServiceBySlug } = vi.hoisted(
  () => ({
    mockFindPublicServices: vi.fn(),
    mockFindPublicServiceBySlug: vi.fn(),
  }),
);

vi.mock('@/repositories/services.repository', () => ({
  servicesRepository: {
    findPublicServices: mockFindPublicServices,
    findPublicServiceBySlug: mockFindPublicServiceBySlug,
  },
}));

const sampleRow = {
  id: 'svc-1',
  name: 'Recrutamento e Seleção',
  slug: 'recrutamento-selecao',
  category: 'rh',
  short_description: 'short',
  description: 'desc',
  card_image_url: '/img/card.jpg',
  hero_image_url: null,
  hero_title: null,
  hero_subtitle: null,
  icon: 'users',
  benefits: ['Acesso a talentos'],
  process_steps: null,
  cta_title: null,
  cta_description: null,
  cta_button_text: null,
  cta_button_url: null,
  gallery: null,
  status: 'published',
  published_at: '2026-09-01T00:00:00+00:00',
  display_order: 10,
  metadata: {},
  seo_title: null,
  seo_description: null,
  seo_keywords: null,
};

describe('usePublicServices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna serviços reais quando a consulta é bem-sucedida', async () => {
    mockFindPublicServices.mockResolvedValue([sampleRow]);

    const { result } = renderHook(() => usePublicServices());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.services).toHaveLength(1);
    expect(result.current.services[0].slug).toBe('recrutamento-selecao');
    expect(result.current.services[0].title).toBe('Recrutamento e Seleção');
    expect(mockFindPublicServices).toHaveBeenCalledTimes(1);
  });

  it('retorna estado vazio quando não há serviços publicados', async () => {
    mockFindPublicServices.mockResolvedValue([]);

    const { result } = renderHook(() => usePublicServices());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.services).toEqual([]);
  });

  it('retorna erro real em falha de consulta sem usar fallback mock', async () => {
    mockFindPublicServices.mockRejectedValue(new Error('falha de rede'));

    const { result } = renderHook(() => usePublicServices());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe('falha de rede');
    expect(result.current.services).toEqual([]);
    expect(result.current.isEmpty).toBe(false);
    expect('source' in result.current).toBe(false);
  });
});

describe('usePublicServiceBySlug', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna serviço real para slug válido', async () => {
    mockFindPublicServiceBySlug.mockResolvedValue(sampleRow);

    const { result } = renderHook(() =>
      usePublicServiceBySlug('recrutamento-selecao'),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.isNotFound).toBe(false);
    expect(result.current.service?.slug).toBe('recrutamento-selecao');
    expect(mockFindPublicServiceBySlug).toHaveBeenCalledWith(
      'recrutamento-selecao',
    );
  });

  it('retorna não encontrado para slug inexistente', async () => {
    mockFindPublicServiceBySlug.mockResolvedValue(null);

    const { result } = renderHook(() => usePublicServiceBySlug('inexistente'));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBeNull();
    expect(result.current.service).toBeNull();
    expect(result.current.isNotFound).toBe(true);
  });

  it('retorna erro real em falha de consulta sem fallback mock', async () => {
    mockFindPublicServiceBySlug.mockRejectedValue(new Error('falha de rede'));

    const { result } = renderHook(() =>
      usePublicServiceBySlug('recrutamento-selecao'),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.error).toBe('falha de rede');
    expect(result.current.service).toBeNull();
    expect(result.current.isNotFound).toBe(false);
  });
});
