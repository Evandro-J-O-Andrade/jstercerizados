import {
  CHAT_MAX_MESSAGE_LENGTH,
  type ChatAction,
  type RouteChatInput,
  type RouteDecision,
} from '../types/chat.ts';
import { getIntentReply, type Intent } from './chat-response-normalizer.ts';

const MIN_CONFIDENCE = 0.9;

// Match complete commands; a destination is never constructed from user input.
const NAVIGATION: ReadonlyArray<{
  command: RegExp;
  label: string;
  href: ChatAction['href'];
}> = [
  {
    command: /^goto_register$/,
    label: 'Cadastrar currículo',
    href: '/cadastro/candidato',
  },
  {
    command: /^goto_login$/,
    label: 'Entrar na área do candidato',
    href: '/entrar/candidato',
  },
  {
    command: /^(?:goto_jobs|(?:abra|abrir) a pagina de vagas)$/,
    label: 'Ir para Vagas',
    href: '/vagas',
  },
  {
    command: /^goto_(?:quote|post_job)$/,
    label: 'Divulgar vaga',
    href: '/empresas/divulgar-vaga',
  },
  {
    command: /^goto_(?:rh_)?services$/,
    label: 'Ver serviços',
    href: '/servicos',
  },
  {
    command: /^goto_contact$/,
    label: 'Formulário de contato',
    href: '/contato',
  },
];

// The legacy intent detector also matches isolated keywords; open questions
// that merely mention those topics should not get a canned answer.
const FAQ: ReadonlyArray<{ question: RegExp; intent: Intent }> = [
  {
    question:
      /^(?:how_to_register|como (?:faco para )?cadastr(?:o|ar) (?:o |meu )?curriculo)$/,
    intent: 'how_to_register',
  },
  {
    question: /^(?:how_selection_works|como funciona o processo seletivo)$/,
    intent: 'how_selection_works',
  },
  {
    question:
      /^(?:where_to_see_jobs|onde (?:vejo|encontro|posso ver) (?:as )?vagas)$/,
    intent: 'where_to_see_jobs',
  },
  {
    question: /^(?:rh_services|quais sao os servicos de rh)$/,
    intent: 'rh_services',
  },
  {
    question: /^(?:how_to_hire|como minha empresa pode contratar)$/,
    intent: 'how_to_hire',
  },
  {
    question: /^(?:request_quote|solicitar orcamento)$/,
    intent: 'request_quote',
  },
];

const HUMAN_REQUESTS = [
  /^(?:human_support|support|(?:quero |preciso de |solicito )?atendimento humano)$/,
  /^(?:por favor,? )?(?:(?:quero|preciso|gostaria de|posso) )?falar com (?:(?:um |uma |o |a )?(?:atendente(?: humano)?|human[oa])|atendimento humano|uma pessoa|alguem)(?: sobre .+)?$/,
  /^(?:por favor,? )?(?:(?:pode |voce pode )?me (?:passe|passar|transfira|transferir|encaminhe|encaminhar)|(?:passe|transfira|encaminhe)-me) (?:para|a) (?:(?:um |uma |o |a )?(?:atendente(?: human[oa])?|human[oa])|atendimento humano|uma pessoa)(?:,? por favor)?$/,
];

export function routeChatMessage({
  text,
  role,
  confidence,
}: RouteChatInput): RouteDecision {
  if (typeof text !== 'string' || (role !== undefined && role !== 'user')) {
    return {
      route: 'deterministic',
      reply: 'Envie uma mensagem para continuar.',
    };
  }

  if (text.length > CHAT_MAX_MESSAGE_LENGTH) {
    return {
      route: 'deterministic',
      reply: 'Envie uma mensagem com até 4.000 caracteres.',
    };
  }

  const message = text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '')
    .trimEnd();

  if (
    !message ||
    (confidence !== undefined &&
      (!Number.isFinite(confidence) || confidence < 0 || confidence > 1))
  ) {
    return {
      route: 'deterministic',
      reply: 'Envie uma mensagem para continuar.',
    };
  }

  if (HUMAN_REQUESTS.some((request) => request.test(message))) {
    return { route: 'human', reason: 'explicit_request' };
  }

  if (confidence !== undefined && confidence < MIN_CONFIDENCE) {
    return { route: 'human', reason: 'low_confidence' };
  }

  const destination = NAVIGATION.find(({ command }) => command.test(message));
  if (destination) {
    const { href, label } = destination;
    return {
      route: 'action',
      reply: label,
      actions: [{ type: 'navigate', label, href }],
    };
  }

  const answer = FAQ.find(({ question }) => question.test(message));
  if (answer) {
    return { route: 'deterministic', reply: getIntentReply(answer.intent) };
  }

  return { route: 'ai' };
}
