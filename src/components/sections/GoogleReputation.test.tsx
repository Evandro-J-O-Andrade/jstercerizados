import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';

const mockEnv = vi.hoisted(() => ({ googleMapsApiKey: '' }));

vi.mock('@/config', async (importOriginal) => {
  const orig = await importOriginal<typeof import('@/config')>();
  const appEnv = { ...orig.APP_ENV };
  Object.defineProperty(appEnv, 'googleMapsApiKey', {
    get: () => mockEnv.googleMapsApiKey,
  });
  return {
    ...orig,
    APP_ENV: appEnv,
  };
});

import GoogleReputation, { selectJSHQPlace } from './GoogleReputation';

const REVIEW_URL = 'https://g.page/jsempregos-avaliar';
const REVIEWS_URL = 'https://g.page/jsempregos-avaliacoes';
const PROFILE_URL = 'https://www.google.com/maps?cid=1433346103258921310';
const HQ_ADDRESS =
  'Rod. João Afonso de Souza Castellano, 411 - Vila Lucia, Poá - SP, 08557-700, Brasil';
const PLACE_ID = 'ChIJTestJSEmpregosHQ';

const API_WRITE_URL = 'https://www.google.com/maps/place/JSEmpregos/write';
const API_REVIEWS_URL = 'https://www.google.com/maps/place/JSEmpregos/reviews';

function mockPlacesApi() {
  mockEnv.googleMapsApiKey = 'test-browser-key';
  const fetchMock = vi.fn(async (url: unknown) => {
    const u = String(url);
    if (u.includes('places:searchText')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          places: [
            {
              id: PLACE_ID,
              displayName: { text: 'J&S EMPREGOS' },
              formattedAddress: HQ_ADDRESS,
            },
          ],
        }),
      };
    }
    if (u.includes(`places/${PLACE_ID}`)) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: PLACE_ID,
          displayName: { text: 'J&S EMPREGOS' },
          formattedAddress: HQ_ADDRESS,
          googleMapsLinks: {
            writeAReviewUri: API_WRITE_URL,
            reviewsUri: API_REVIEWS_URL,
          },
          rating: 4.8,
          userRatingCount: 21,
        }),
      };
    }
    throw new Error(`unexpected fetch: ${u}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

beforeEach(() => {
  mockEnv.googleMapsApiKey = '';
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error('network disabled in test');
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('GoogleReputation — Avalie-nos no Google', () => {
  it('sem API key: os três botões abrem a ficha J&S EMPREGOS confirmada', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    render(
      <GoogleReputation
        showReviewActions
        title="Sua opinião é importante para nós"
        description="Se você já foi atendido pela J&S, compartilhe sua experiência."
      />,
    );

    expect(
      screen.getByRole('heading', {
        name: 'Sua opinião é importante para nós',
      }),
    ).toBeTruthy();

    const reviewLink = screen.getByRole('link', {
      name: /Avalie-nos no Google/,
    });
    const reviewsLink = screen.getByRole('link', {
      name: /Ver avaliações no Google/,
    });
    const mapsLink = screen.getByRole('link', { name: /Ver no Google Maps/ });
    for (const link of [reviewLink, reviewsLink, mapsLink]) {
      expect(link.getAttribute('href')).toBe(PROFILE_URL);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener noreferrer');
    }
    expect(reviewLink.parentElement?.className).toContain('flex-wrap');
    expect(fetchMock).not.toHaveBeenCalled();

    expect(screen.getByText(/selecione “Avaliar” para escrever/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(
      /\b[1-5][.,][0-9]\s*\/\s*5\b/,
    );
  });

  it('URLs via props SEM verificação continuam fail-closed (sem âncoras)', async () => {
    render(
      <GoogleReputation
        showReviewActions
        verified={false}
        reviewUrl={REVIEW_URL}
        reviewsUrl={REVIEWS_URL}
      />,
    );

    expect(
      screen.queryByRole('link', { name: /Avalie-nos no Google/ }),
    ).toBeNull();
    expect(
      screen.queryByRole('link', { name: /Ver avaliações no Google/ }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: /Avalie-nos no Google/ }),
    ).toBeTruthy();

    expect(
      (
        screen.getByRole('button', {
          name: /Avalie-nos no Google/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it('perfil verificado: os dois links abrem as ações oficiais em nova guia', () => {
    render(
      <GoogleReputation
        showReviewActions
        verified
        reviewUrl={REVIEW_URL}
        reviewsUrl={REVIEWS_URL}
      />,
    );

    const reviewLink = screen.getByRole('link', {
      name: /Avalie-nos no Google/,
    });
    const reviewsLink = screen.getByRole('link', {
      name: /Ver avaliações no Google/,
    });

    expect(reviewLink.getAttribute('href')).toBe(REVIEW_URL);
    expect(reviewsLink.getAttribute('href')).toBe(REVIEWS_URL);
    for (const link of [reviewLink, reviewsLink]) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
      expect(link.getAttribute('rel')).toContain('noreferrer');
    }
    expect(
      screen.queryByRole('button', { name: /Avalie-nos no Google/ }),
    ).toBeNull();
  });

  it('variante compacta (páginas regionais) não ganha botões de avaliação', () => {
    render(<GoogleReputation mode="LINK_ONLY" />);

    expect(
      screen.getByRole('heading', { name: 'Reputação no Google' }),
    ).toBeTruthy();
    expect(screen.queryByText(/Avalie-nos no Google/)).toBeNull();
    expect(
      screen
        .getByRole('link', { name: /Ver no Google Maps/ })
        .getAttribute('href'),
    ).toBe(PROFILE_URL);
  });

  it('Places API: valida a ficha J&S EMPREGOS e usa links e nota reais retornados', async () => {
    const fetchMock = mockPlacesApi();

    render(
      <GoogleReputation
        showReviewActions
        title="Sua opinião é importante para nós"
      />,
    );

    const reviewLink = screen.getByRole('link', {
      name: /Avalie-nos no Google/,
    });
    await waitFor(() =>
      expect(reviewLink.getAttribute('href')).toBe(API_WRITE_URL),
    );
    const reviewsLink = screen.getByRole('link', {
      name: /Ver avaliações no Google/,
    });

    expect(reviewsLink.getAttribute('href')).toBe(API_REVIEWS_URL);
    expect(reviewLink.getAttribute('target')).toBe('_blank');
    expect(reviewLink.getAttribute('rel')).toContain('noopener noreferrer');

    // O CID não é tratado como Place ID; o Place ID vem da resposta da API.
    const calledUrls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(calledUrls.some((u) => u.includes(`places/${PLACE_ID}`))).toBe(true);
    expect(
      calledUrls.filter((u) => u.includes('places:searchText')),
    ).toHaveLength(1);
    expect(
      calledUrls.some((u) => u.includes('ChIJ77ON9H57zpQRECALWtQjDUE')),
    ).toBe(false);

    // Nota/contagem exibidas somente porque vieram da API (mock).
    expect(await screen.findByText(/4,8/)).toBeTruthy();
    expect(screen.getByText(/21 avaliações no Google/)).toBeTruthy();
  });

  it('Places API com erro: ficha identificada continua acessível, nenhuma nota', async () => {
    mockEnv.googleMapsApiKey = 'test-browser-key';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 403, json: async () => ({}) })),
    );

    render(
      <GoogleReputation
        showReviewActions
        title="Sua opinião é importante para nós"
      />,
    );

    expect(
      await screen.findByText(/Os botões abrem a ficha pública/),
    ).toBeTruthy();
    const reviewLink = screen.getByRole('link', {
      name: /Avalie-nos no Google/,
    });
    expect(reviewLink.getAttribute('href')).toBe(PROFILE_URL);
    expect(document.body.textContent).not.toMatch(
      /\b[1-5][.,][0-9]\s*\/\s*5\b/,
    );
    expect(
      screen
        .getByRole('link', { name: /Ver avaliações no Google/ })
        .getAttribute('href'),
    ).toBe(PROFILE_URL);
    expect(
      screen
        .getByRole('link', { name: /Ver no Google Maps/ })
        .getAttribute('href'),
    ).toBe(PROFILE_URL);
  });

  it('não usa a ficha antiga quando a Text Search retorna a marca anterior', async () => {
    mockEnv.googleMapsApiKey = 'test-browser-key';
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        places: [
          {
            id: 'legacy-profile-id',
            displayName: {
              text: 'J&S Terceirizados - Facilities e Mão de Obra Temporária e Efetiva',
            },
            formattedAddress: HQ_ADDRESS,
          },
        ],
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    render(<GoogleReputation showReviewActions />);

    expect(
      await screen.findByText(/selecione “Avaliar” para escrever/),
    ).toBeTruthy();
    for (const link of [
      screen.getByRole('link', { name: /Avalie-nos no Google/ }),
      screen.getByRole('link', { name: /Ver avaliações no Google/ }),
    ]) {
      expect(link.getAttribute('href')).toBe(PROFILE_URL);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('selectJSHQPlace', () => {
  it('aceita a ficha J&S EMPREGOS no endereço da sede', () => {
    const places = [
      {
        id: 'a',
        displayName: { text: 'J&S EMPREGOS' },
        formattedAddress: HQ_ADDRESS,
      },
    ];
    expect(selectJSHQPlace(places)?.id).toBe('a');
  });

  it('rejeita a ficha antiga J&S Terceirizados mesmo no endereço da sede', () => {
    const places = [
      {
        id: 'legacy',
        displayName: {
          text: 'J&S Terceirizados - Facilities e Mão de Obra Temporária e Efetiva',
        },
        formattedAddress: HQ_ADDRESS,
      },
    ];
    expect(selectJSHQPlace(places)).toBeUndefined();
  });

  it('rejeita outra empresa no mesmo endereço', () => {
    const places = [
      {
        id: 'b',
        displayName: { text: 'Imobiliária Vila Lucia' },
        formattedAddress: HQ_ADDRESS,
      },
    ];
    expect(selectJSHQPlace(places)).toBeUndefined();
  });

  it('rejeita empresa de nome certo em outra cidade/endereço', () => {
    const places = [
      {
        id: 'c',
        displayName: { text: 'J&S Empregos' },
        formattedAddress:
          'Av. Paulista, 1000, São Paulo - SP, 01310-100, Brasil',
      },
      {
        id: 'd',
        displayName: { text: 'J&S Terceirizados' },
        formattedAddress:
          'Av. Paulista, 1000, São Paulo - SP, 01310-100, Brasil',
      },
    ];
    expect(selectJSHQPlace(places)).toBeUndefined();
  });
});
