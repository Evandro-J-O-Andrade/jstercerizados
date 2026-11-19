import { describe, expect, it } from 'vitest';
import {
  buildJobWhatsAppShareUrl,
  normalizeWhatsAppNumber,
} from '@/utils/job-whatsapp';

describe('normalizeWhatsAppNumber', () => {
  it('preserva o DDI brasileiro do contato oficial da Abarca', () => {
    expect(normalizeWhatsAppNumber('+55 11 2350-5222')).toBe('551123505222');
  });

  it('adiciona o DDI brasileiro a um telefone nacional', () => {
    expect(normalizeWhatsAppNumber('(11) 2350-5222')).toBe('551123505222');
  });

  it.each([undefined, null, '', '2350-5222', 'telefone inválido'])(
    'rejeita contato ausente ou inválido: %s',
    (value) => {
      expect(normalizeWhatsAppNumber(value)).toBeNull();
    },
  );
});

describe('buildJobWhatsAppShareUrl', () => {
  it('gera a conversa da empresa com os dados públicos da vaga', () => {
    const canonicalUrl =
      'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa-2026-11';

    const result = buildJobWhatsAppShareUrl({
      phone: '+55 11 2350-5222',
      title: 'Auxiliar de Laminação',
      company: 'Abarca Móveis',
      city: 'Poá',
      state: 'SP',
      canonicalUrl,
    });

    expect(result).not.toBeNull();

    const url = new URL(result!);
    const message = url.searchParams.get('text');

    expect(url.origin + url.pathname).toBe('https://wa.me/551123505222');
    expect(message).toContain('Auxiliar de Laminação');
    expect(message).toContain('Abarca Móveis');
    expect(message).toContain('Poá, SP');
    expect(message).toContain(canonicalUrl);
  });

  it('não expõe identificadores e campos internos na mensagem', () => {
    const result = buildJobWhatsAppShareUrl({
      phone: '11 2350-5222',
      title: 'Auxiliar de Laminação',
      company: 'Abarca Móveis',
      city: 'Poá',
      state: 'SP',
      canonicalUrl:
        'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa-2026-11',
    });

    const message = new URL(result!).searchParams.get('text') ?? '';

    expect(message).not.toMatch(
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i,
    );
    expect(message).not.toContain('tenant_id');
    expect(message).not.toContain('company_id');
    expect(message).not.toContain('job_id');
    expect(message).not.toContain('payload');
  });

  it('não cria link quando o contato empresarial é inválido', () => {
    expect(
      buildJobWhatsAppShareUrl({
        phone: '2350-5222',
        title: 'Auxiliar de Laminação',
        company: 'Abarca Móveis',
        city: 'Poá',
        state: 'SP',
        canonicalUrl:
          'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa-2026-11',
      }),
    ).toBeNull();
  });
});
