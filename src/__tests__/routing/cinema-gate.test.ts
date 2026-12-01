import { describe, expect, it } from 'vitest';
import {
  isCinemaEntryPath,
  isHomePath,
  shouldShowCinema,
  shouldSkipIntroOnEntry,
} from '@/components/sections/cinema-gate';

/**
 * Contrato vigente (decisão do proprietário, 2026-11-14):
 * o cinema é a PRIMEIRA coisa da sessão, antes de qualquer conteúdo, em qualquer
 * entrada — pública ou privada —, com exceção apenas do callback técnico
 * `/auth/callback`. `/auth/welcome` e `/auth/terms` exibem cinema normalmente:
 * foi a exclusão ampla de `/auth/*` que produzia "cinema → página → cinema".
 */
describe('cinema-gate — entrada cinematográfica obrigatória', () => {
  it('reconhece a Home canônica', () => {
    expect(isHomePath('/')).toBe(true);
    expect(isHomePath('')).toBe(true);
    expect(isHomePath('/index.html')).toBe(true);
    expect(isHomePath('///')).toBe(true);
    expect(isHomePath('/vagas')).toBe(false);
  });

  it('inclui TODAS as rotas de conteúdo como entrada de cinema', () => {
    for (const rota of [
      '/',
      '/vagas',
      '/vagas/auxiliar-de-producao-oportunidade-1',
      '/servicos',
      '/servicos/processo-de-rh',
      '/blog',
      '/blog/como-fazer-um-curriculo',
      '/empresas',
      '/sobre',
      '/contato',
      '/trabalhe-conosco',
    ]) {
      expect(isCinemaEntryPath(rota)).toBe(true);
    }
  });

  it('inclui áreas privadas e de autenticação (regra: antes de tudo)', () => {
    for (const rota of [
      '/entrar',
      '/entrar/candidato',
      '/login',
      '/cadastro/empresa',
      '/recuperar-senha',
      '/dashboard',
      '/dashboard/rh/colaboradores',
      '/onboarding',
      '/selecionar-tenant',
      '/minha-conta',
    ]) {
      expect(isCinemaEntryPath(rota)).toBe(true);
    }
  });

  it('exclui apenas o callback técnico de autenticação', () => {
    expect(isCinemaEntryPath('/auth/callback')).toBe(false);
    expect(isCinemaEntryPath('/auth/callback/erro')).toBe(false);
    expect(shouldSkipIntroOnEntry('/auth/callback')).toBe(true);
  });

  it('NÃO exclui Welcome nem Termos: o cinema não pode desmontar nesse redirect', () => {
    for (const rota of ['/auth/welcome', '/auth/terms', '/auth']) {
      expect(isCinemaEntryPath(rota)).toBe(true);
      expect(shouldSkipIntroOnEntry(rota)).toBe(false);
    }
    expect(shouldSkipIntroOnEntry('/')).toBe(false);
    expect(shouldSkipIntroOnEntry('/dashboard')).toBe(false);
  });

  it('exibe o cinema na primeira entrada, qualquer que seja a rota', () => {
    for (const rota of [
      '/',
      '/vagas/auxiliar-de-producao-oportunidade-1',
      '/servicos/processo-de-rh',
      '/dashboard',
      '/auth/welcome',
    ]) {
      expect(shouldShowCinema({ pathname: rota, introComplete: false })).toBe(
        true,
      );
    }
    expect(
      shouldShowCinema({ pathname: '/auth/callback', introComplete: false }),
    ).toBe(false);
  });

  it('não repete o cinema depois de concluído na sessão', () => {
    expect(shouldShowCinema({ pathname: '/', introComplete: true })).toBe(
      false,
    );
    expect(shouldShowCinema({ pathname: '/vagas', introComplete: true })).toBe(
      false,
    );
  });
});
