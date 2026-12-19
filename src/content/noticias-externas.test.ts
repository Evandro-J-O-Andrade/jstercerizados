import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  limparCacheNoticiasExternas,
  listarNoticiasExternas,
  stripHtml,
} from './noticias-externas';

const GDELT_BODY = {
  articles: [
    {
      url: 'https://www.exemplo.com.br/mercado-trabalho-alta',
      title: 'Mercado de trabalho segue aquecido',
      domain: 'exemplo.com.br',
      seendate: '20261214T120000Z',
    },
    {
      url: 'https://www.exemplo.com.br/mercado-trabalho-alta/',
      title: 'Mercado de trabalho segue aquecido',
      domain: 'exemplo.com.br',
      seendate: '20261214T120000Z',
    },
    {
      url: 'http://inseguro.exemplo.com.br/noticia',
      title: 'Link sem HTTPS deve ser descartado',
      domain: 'inseguro.exemplo.com.br',
      seendate: '20261214T120000Z',
    },
  ],
};

const RSS_BODY = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<item>
<title><![CDATA[CAGED: vagas de emprego formais sobem no mês]]></title>
<link>https://agenciabrasil.ebc.com.br/economia/noticia/caged-vagas</link>
<description><![CDATA[<p>Foram criadas vagas com <strong>carteira assinada</strong> no período.</p>]]></description>
<pubDate>Mon, 15 Dec 2026 10:00:00 -0300</pubDate>
</item>
<item>
<title>Clima influencia safra no campo</title>
<link>https://agenciabrasil.ebc.com.br/economia/noticia/clima-safra</link>
<description>Chuvas afetam a colheita regional.</description>
<pubDate>Mon, 15 Dec 2026 09:00:00 -0300</pubDate>
</item>
</channel></rss>`;

function stubFetch(handlers: {
  gdelt?: () => Promise<unknown>;
  rss?: () => Promise<unknown>;
}) {
  const fetchMock = vi.fn(async (input: unknown) => {
    const url = String(input);
    if (url.includes('gdeltproject.org')) {
      if (!handlers.gdelt) throw new Error('GDELT indisponível no teste');
      return handlers.gdelt();
    }
    if (url.includes('agenciabrasil.ebc.com.br')) {
      if (!handlers.rss) throw new Error('RSS indisponível no teste');
      return handlers.rss();
    }
    throw new Error(`fetch inesperado: ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function okJson(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => '',
  };
}

function okText(body: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({}),
    text: async () => body,
  };
}

beforeEach(() => {
  limparCacheNoticiasExternas();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  limparCacheNoticiasExternas();
});

describe('listarNoticiasExternas', () => {
  it('normaliza GDELT, deduplica e descarta URL sem HTTPS', async () => {
    stubFetch({
      gdelt: async () => okJson(GDELT_BODY),
      rss: async () => okText(RSS_BODY),
    });

    const itens = await listarNoticiasExternas();

    const gdelt = itens.filter((item) => item.provider === 'GDELT');
    expect(gdelt).toHaveLength(1);
    expect(gdelt[0].title).toBe('Mercado de trabalho segue aquecido');
    expect(gdelt[0].publishedAt).toBe('2026-12-14');
    expect(gdelt[0].url).toMatch(/^https:\/\//);
  });

  it('parseia RSS da Agência Brasil com sanitização e filtro de relevância', async () => {
    stubFetch({
      gdelt: async () => {
        throw new Error('429');
      },
      rss: async () => okText(RSS_BODY),
    });

    const itens = await listarNoticiasExternas();

    // Os dois feeds (economia/educação) retornam o mesmo corpo mockado:
    // a deduplicação por URL mantém um único item, e o item sem relação
    // com trabalho é descartado pelo filtro de relevância.
    expect(itens).toHaveLength(1);
    expect(itens[0].provider).toBe('Agência Brasil');
    expect(itens[0].title).toContain('CAGED');
    expect(itens[0].summary).toContain('carteira assinada');
    expect(itens[0].summary).not.toContain('<strong>');
    expect(itens[0].publishedAt).toBe('2026-12-15');
  });

  it('todas as fontes falhando devolve vazio honesto (sem mock)', async () => {
    stubFetch({});
    await expect(listarNoticiasExternas()).resolves.toEqual([]);
  });

  it('cache em memória evita nova chamada dentro do TTL', async () => {
    const fetchMock = stubFetch({
      gdelt: async () => okJson(GDELT_BODY),
      rss: async () => {
        throw new Error('503');
      },
    });

    const primeira = await listarNoticiasExternas();
    const chamadas = fetchMock.mock.calls.length;
    const segunda = await listarNoticiasExternas();

    expect(segunda).toEqual(primeira);
    expect(fetchMock.mock.calls.length).toBe(chamadas);
  });
});

describe('stripHtml', () => {
  it('remove tags, decodifica entidades e normaliza espaços', () => {
    expect(stripHtml('<p>Olá &amp; <strong>mundo</strong>&#33;</p>')).toBe(
      'Olá & mundo!',
    );
    expect(stripHtml(null)).toBe('');
    expect(stripHtml(undefined)).toBe('');
  });
});
