import { describe, expect, it } from 'vitest';
import { searchPublicKnowledge } from './chat-knowledge-base';

describe('public chat knowledge', () => {
  it('uses public institutional services and FAQ routes', () => {
    expect(searchPublicKnowledge('RECRUTAMENTO e Seleção')[0]).toMatchObject({
      id: 'services',
      source: '/servicos',
      text: expect.stringContaining('Recrutamento e Seleção'),
    });
    expect(
      searchPublicKnowledge('Como solicitar um orçamento?')[0],
    ).toMatchObject({
      id: 'quote',
      source: '/faq',
      action: { type: 'navigate', href: '/contato' },
    });
    expect(
      searchPublicKnowledge('Quem é a J&S Empregos LTDA?')[0]?.text,
    ).toContain('J&S Empregos LTDA');
  });

  it.each([
    'SUPABASE_SERVICE_ROLE_KEY',
    'salário de Maria',
    'status interno',
    'chat_rooms',
    '    ',
  ])('does not supply unlisted context for %s', (query) =>
    expect(searchPublicKnowledge(query)).toEqual([]),
  );
});
