import { COMPANY } from '../config/company.ts';
import type { ChatAction } from '../types/chat.ts';
import { getIntentReply } from './chat-response-normalizer.ts';

type PublicKnowledge = {
  readonly id: string;
  readonly source:
    '/sobre' | '/servicos' | '/faq' | '/vagas' | '/cadastro/candidato';
  readonly text: string;
  readonly action?: ChatAction;
};

export const CHAT_CONTACT_ACTION = {
  type: 'navigate',
  label: 'Abrir formulário de contato',
  href: '/contato',
} as const satisfies ChatAction;

// Only public institutional facts. FAQ excerpts are curated from pages/FAQ.tsx
// without importing the React page, account instructions or commercial promises.
const KNOWLEDGE: ReadonlyArray<PublicKnowledge & { readonly topics: RegExp }> =
  [
    {
      id: 'company',
      source: '/sobre',
      text: `${COMPANY.name} — ${COMPANY.description}`,
      topics:
        /\b(?:js empregos|j s empregos|quem e a empresa|assessoria em recursos humanos)\b/,
    },
    {
      id: 'services',
      source: '/servicos',
      text: `Áreas de atuação da ${COMPANY.name}: ${COMPANY.businessAreas.join(', ')}.`,
      action: { type: 'navigate', label: 'Ver serviços', href: '/servicos' },
      topics:
        /\b(?:servicos?|recrutamento|selecao|mao de obra|terceirizacao|facilities|limpeza|seguranca patrimonial|portaria|jardinagem|zeladoria|rh)\b/,
    },
    {
      id: 'quote',
      source: '/faq',
      text: 'Você pode solicitar um orçamento pelo formulário de contato, pela página de cada serviço ou pelo WhatsApp.',
      action: CHAT_CONTACT_ACTION,
      topics:
        /\b(?:orcamento|proposta comercial|minha empresa pode contratar|how to hire|request quote)\b/,
    },
    {
      id: 'contact',
      source: '/faq',
      text: `Para entrar em contato com a ${COMPANY.name}, use o formulário de contato do site ou o WhatsApp ${COMPANY.phone}.`,
      action: CHAT_CONTACT_ACTION,
      topics: /\b(?:contato|whatsapp|atendimento|atendente)\b/,
    },
    {
      id: 'registration',
      source: '/faq',
      text: 'Para enviar seu currículo, use a opção Trabalhe Conosco no site e preencha seus dados.',
      action: {
        type: 'navigate',
        label: 'Cadastrar currículo',
        href: '/cadastro/candidato',
      },
      topics: /\b(?:curriculo|how to register)\b/,
    },
    {
      id: 'selection',
      source: '/cadastro/candidato',
      text: getIntentReply('how_selection_works'),
      action: {
        type: 'navigate',
        label: 'Cadastrar currículo',
        href: '/cadastro/candidato',
      },
      topics: /\b(?:processo seletivo|how selection works)\b/,
    },
    {
      id: 'jobs-page',
      source: '/vagas',
      text: 'Consulte a página de Vagas do site para verificar as oportunidades publicadas e as orientações de candidatura.',
      action: { type: 'navigate', label: 'Ir para Vagas', href: '/vagas' },
      topics:
        /^(?:where to see jobs|onde (?:vejo|encontro|posso ver) (?:as )?vagas)$/,
    },
  ];

export function searchPublicKnowledge(query: string): PublicKnowledge[] {
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  return KNOWLEDGE.filter(({ topics }) => topics.test(normalized)).map(
    ({ id, source, text, action }) => ({
      id,
      source,
      text,
      ...(action && { action: { ...action } }),
    }),
  );
}
