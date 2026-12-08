import { buildFaqPageSchema } from '../schema';

describe('buildFaqPageSchema', () => {
  it('builds Question and Answer nodes from published FAQ content', () => {
    expect(
      buildFaqPageSchema([
        {
          question: 'Como solicitar um orçamento?',
          answer: 'Pelo formulário de contato.',
        },
      ]),
    ).toEqual({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Como solicitar um orçamento?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Pelo formulário de contato.',
          },
        },
      ],
    });
  });

  it('omits incomplete FAQ entries instead of publishing empty structured data', () => {
    expect(
      buildFaqPageSchema([{ question: 'Sem resposta', answer: ' ' }]),
    ).toEqual({
      '@type': 'FAQPage',
      mainEntity: [],
    });
  });
});
