import { describe, expect, it } from 'vitest';
import {
  evaluateRegionalEditorialContent,
  isRegionalEditorialIndexable,
} from './regional-editorial';

const area = {
  headline: 'Atendimento de facilities com operação acompanhada na região',
  description:
    'Nossa equipe coordena rotinas de facilities conforme o escopo e os horários definidos com cada empresa atendida. O planejamento considera o acesso aos locais, a distribuição das equipes e o acompanhamento dos serviços contratados. A operação é alinhada com o responsável de cada unidade para registrar solicitações, monitorar a execução e ajustar o atendimento às condições reais da operação local.',
  seoTitle: 'Facilities com atendimento regional acompanhado',
  seoDescription:
    'Entenda como a operação de facilities é planejada, acompanhada e alinhada ao escopo de cada empresa atendida na região.',
};

describe('regional editorial publish gate', () => {
  it('blocks pages without a published regional description', () => {
    expect(
      evaluateRegionalEditorialContent({ headline: area.headline }),
    ).toMatchObject({
      eligible: false,
      reason: 'missing_or_thin_regional_editorial',
    });
  });

  it('allows copied service copy when another published service adds useful regional context', () => {
    const serviceDescription =
      'A J&S oferece assessoria e gestão de facilities para empresas, com planejamento operacional, equipes treinadas, acompanhamento das rotinas e foco na continuidade dos serviços contratados.';
    const copiedArea = {
      ...area,
      description: `Em Poá, ${serviceDescription} O atendimento considera a região de Poá e municípios próximos.`,
    };
    const context = {
      relatedServiceIds: ['service-facilities', 'service-rh'],
      publishedJobIds: [],
    };

    expect(
      evaluateRegionalEditorialContent(
        copiedArea,
        {
          id: 'service-facilities',
          description: serviceDescription,
        },
        context,
      ),
    ).toEqual({ eligible: true, reason: null, missingFields: [] });
    expect(
      isRegionalEditorialIndexable(
        copiedArea,
        {
          id: 'service-facilities',
          description: serviceDescription,
        },
        context,
      ),
    ).toBe(true);
  });

  it('does not make reused base copy indexable without other published local facts', () => {
    const serviceDescription =
      'A J&S oferece assessoria e gestão de facilities para empresas, com planejamento operacional, equipes treinadas, acompanhamento das rotinas e foco na continuidade dos serviços contratados.';
    const copiedArea = {
      ...area,
      description: `Em Poá, ${serviceDescription} O atendimento considera a região de Poá e municípios próximos.`,
    };

    expect(
      evaluateRegionalEditorialContent(copiedArea, {
        id: 'service-facilities',
        description: serviceDescription,
      }),
    ).toMatchObject({
      eligible: false,
      reason: 'insufficient_regional_context',
    });
  });

  it('allows a single-service region when it has a real published local vacancy', () => {
    expect(
      evaluateRegionalEditorialContent(
        area,
        {},
        {
          relatedServiceIds: [],
          publishedJobIds: ['job-published-in-the-same-municipality'],
        },
      ),
    ).toEqual({ eligible: true, reason: null, missingFields: [] });
  });

  it('does not count the current service as its own related-service evidence', () => {
    expect(
      evaluateRegionalEditorialContent(
        area,
        { id: 'service-facilities' },
        {
          relatedServiceIds: ['service-facilities'],
          publishedJobIds: [],
        },
      ),
    ).toMatchObject({
      eligible: false,
      reason: 'insufficient_regional_context',
    });
  });

  it('allows sufficiently complete regional copy with verified related-service context', () => {
    expect(
      evaluateRegionalEditorialContent(
        area,
        {
          id: 'service-facilities',
          description:
            'A J&S oferece facilities com equipe e planejamento para empresas.',
          shortDescription: 'Gestão operacional de facilities.',
        },
        {
          relatedServiceIds: ['service-facilities', 'service-rh'],
          publishedJobIds: [],
        },
      ),
    ).toEqual({ eligible: true, reason: null, missingFields: [] });
  });
});
