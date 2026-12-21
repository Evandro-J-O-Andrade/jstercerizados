import { describe, it, expect } from 'vitest';
import {
  normalizeChatResponse,
  detectChatIntent,
  detectChatDepartment,
  getHumanHandoffMessage,
  getIntentReply,
} from '@/lib/chat-response-normalizer';
import type { Intent } from '@/lib/chat-response-normalizer';

describe('chat-response-normalizer', () => {
  it('trims and returns the input unchanged for valid messages', () => {
    const input = 'Olá, gostaria de saber mais sobre vagas';
    const result = normalizeChatResponse(input);
    expect(result).toBe(input);
  });

  it('trims whitespace', () => {
    const result = normalizeChatResponse('  mensagem com espaços  ');
    expect(result).toBe('mensagem com espaços');
  });

  it('returns fallback for empty string', () => {
    const result = normalizeChatResponse('');
    expect(result).toContain('atendente');
  });

  it('returns fallback for whitespace-only string', () => {
    const result = normalizeChatResponse('   ');
    expect(result).toContain('atendente');
  });

  it('preserves internal keys as-is (no longer replaces them)', () => {
    const result = normalizeChatResponse('how_to_register');
    expect(result).toBe('how_to_register');
  });

  it('preserves internal keys embedded in text', () => {
    const result = normalizeChatResponse('Algo sobre how_to_register e RH');
    expect(result).toBe('Algo sobre how_to_register e RH');
  });

  it('detects candidate intent from natural text', () => {
    expect(detectChatIntent('Como faço para me cadastrar?')).toBe(
      'how_to_register',
    );
    expect(detectChatIntent('Quero me cadastrar no site')).toBe(
      'how_to_register',
    );
    expect(detectChatIntent('Quero candidatar-me a uma vaga')).toBe(
      'how_to_register',
    );
  });

  it('detects company intent from natural text', () => {
    expect(detectChatIntent('Como minha empresa pode contratar?')).toBe(
      'how_to_hire',
    );
  });

  it('detects rh_services intent', () => {
    expect(detectChatIntent('Quais serviços de RH vocês oferecem?')).toBe(
      'rh_services',
    );
  });

  it('detects request_quote intent', () => {
    expect(detectChatIntent('Quero solicitar um orçamento')).toBe(
      'request_quote',
    );
  });

  it('detects job_info intent', () => {
    expect(detectChatIntent('Quero informações sobre uma vaga')).toBe(
      'job_info',
    );
  });

  it('returns unknown for unmatched text', () => {
    expect(detectChatIntent('Texto aleatório sem intenção conhecida')).toBe(
      'unknown',
    );
  });

  it('detects rh department', () => {
    expect(detectChatDepartment('Quero falar com RH')).toBe('rh');
    expect(detectChatDepartment('Preciso de ajuda com currículo')).toBe('rh');
  });

  it('detects financeiro department', () => {
    expect(detectChatDepartment('Quero falar com financeiro')).toBe(
      'financeiro',
    );
    expect(detectChatDepartment('Tenho dúvidas sobre boleto')).toBe(
      'financeiro',
    );
  });

  it('detects comercial department', () => {
    expect(detectChatDepartment('Quero um orçamento')).toBe('comercial');
    expect(detectChatDepartment('Quero contratar serviços')).toBe('comercial');
  });

  it('detects suporte department', () => {
    expect(detectChatDepartment('Preciso de suporte')).toBe('suporte');
    expect(detectChatDepartment('Estou com um problema')).toBe('suporte');
  });

  it('detects central department for generic help', () => {
    expect(detectChatDepartment('Quero falar com atendimento humano')).toBe(
      'central',
    );
    expect(detectChatDepartment('Alô?')).toBe('central');
  });

  it('returns humanized handoff message for each department', () => {
    expect(getHumanHandoffMessage('rh')).toContain('RH');
    expect(getHumanHandoffMessage('financeiro')).toContain('financeiro');
    expect(getHumanHandoffMessage('comercial')).toContain('comercial');
    expect(getHumanHandoffMessage('suporte')).toContain('suporte');
    expect(getHumanHandoffMessage('central')).toContain('Central');
  });

  it('never exposes internal keys in intent replies', () => {
    const intents: Intent[] = [
      'how_to_register',
      'how_selection_works',
      'where_to_see_jobs',
      'how_to_hire',
      'rh_services',
      'request_quote',
      'human_support',
      'candidate',
      'company',
      'job_info',
      'hire',
      'unknown',
    ];

    for (const intent of intents) {
      const reply = getIntentReply(intent);
      expect(reply).not.toMatch(
        /how_to_register|how_selection_works|where_to_see_jobs|how_to_hire|rh_services|request_quote|human_support|candidate|company|job_info|hire|unknown_intent/,
      );
    }
  });

  it('handles accents, emojis and symbols in clean messages', () => {
    const input = 'Preciso de ajuda com o cadastro 😉';
    const result = normalizeChatResponse(input);
    expect(result).toBe(input);
  });

  it('handles null-like strings without internal keys', () => {
    const result = normalizeChatResponse('undefined');
    expect(result).toBe('undefined');
  });
});
