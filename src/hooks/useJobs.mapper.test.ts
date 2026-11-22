import { describe, expect, it } from 'vitest';
import { mapJobListItemToVaga } from './useJobs';
import type { JobListItem } from '@/modules/recrutamento/types';

function makeJob(overrides: Partial<JobListItem> = {}): JobListItem {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    tenant_id: '22222222-2222-4222-8222-222222222222',
    company_id: null,
    company_relationship_id: null,
    title: 'Auxiliar Administrativo',
    slug: 'auxiliar-administrativo',
    description: 'Descrição real',
    responsibilities: null,
    requirements: null,
    benefits: null,
    salary_min: null,
    salary_max: null,
    salary_type: 'negotiate',
    contract_type: 'clt',
    seniority: null,
    work_hours: null,
    work_mode: 'onsite',
    city: 'Poá',
    state: 'SP',
    location_detail: null,
    status: 'published',
    published_at: '2026-11-19T10:00:00.000Z',
    closed_at: null,
    filled_at: null,
    views_count: 0,
    applications_count: 0,
    metadata: {},
    created_at: '2026-11-19T10:00:00.000Z',
    created_by: null,
    updated_at: '2026-11-19T10:00:00.000Z',
    updated_by: null,
    ...overrides,
  };
}

describe('mapJobListItemToVaga', () => {
  it('preserva campos editoriais reais armazenados em metadata', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        metadata: {
          area: 'Administrativo',
          workSchedule: 'Segunda a sexta, 8h às 17h',
          vacancies: 2,
          expires_at: '2026-12-20T23:59:59.000Z',
        },
      }),
    );

    expect(vaga.area).toBe('Administrativo');
    expect(vaga.workSchedule).toBe('Segunda a sexta, 8h às 17h');
    expect(vaga.vagas).toBe(2);
    expect(vaga.expiresAt).toBe('2026-12-20T23:59:59.000Z');
  });

  it('não converte metadata inválido em conteúdo público', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({ metadata: { area: 42, vacancies: 'muitas' } }),
    );

    expect(vaga.area).toBeUndefined();
    expect(vaga.vagas).toBeUndefined();
  });

  it('entrega site e WhatsApp empresariais validados à página da vaga', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        company_name: 'Abarca Móveis',
        company_logo_url: '/images/clientes/Abarca Moveis.jpg',
        metadata: {
          company_website: 'https://www.abarcamoveis.com.br/',
          company_whatsapp: '551123505222',
        },
      }),
    );

    expect(vaga.empresa).toBe('Abarca Móveis');
    expect(vaga.empresaLogo).toBe('/images/clientes/Abarca Moveis.jpg');
    expect(vaga.empresaSite).toBe('https://www.abarcamoveis.com.br/');
    expect(vaga.empresaWhatsapp).toBe('551123505222');
  });

  it('descarta o cartaz do anunciante e deixa a foto editorial assumir', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        imagem_url: 'https://cdn.example/cartaz-com-texto.jpeg',
        metadata: {
          source: 'banner_fornecido_pelo_proprietario',
          imagem_url: 'https://cdn.example/cartaz-com-texto.jpeg',
        },
      }),
    );

    expect(vaga.imagemUrl).toBeUndefined();
  });

  it('mantém a imagem aprovada quando não é arte promocional', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        imagem_url: 'https://cdn.example/foto-editorial.webp',
        metadata: { image_kind: 'photo' },
      }),
    );

    expect(vaga.imagemUrl).toBe('https://cdn.example/foto-editorial.webp');
  });

  it('omite mídia que o CMS marcou explicitamente como não publicável', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        imagem_url: 'https://cdn.example/foto-em-revisao.webp',
        metadata: { image_kind: 'photo', approved_for_publication: false },
      }),
    );

    expect(vaga.imagemUrl).toBeUndefined();
  });

  it('propaga a finalidade editorial declarada pelo CMS', () => {
    const vaga = mapJobListItemToVaga(
      makeJob({
        imagem_url: 'https://cdn.example/foto-card.webp',
        metadata: {
          image_kind: 'photo',
          approved_for_publication: true,
          media_purpose: ' CARD ',
        },
      }),
    );

    expect(vaga.imagemUrl).toBe('https://cdn.example/foto-card.webp');
    expect(vaga.imagemFinalidade).toBe('card');
  });
});
