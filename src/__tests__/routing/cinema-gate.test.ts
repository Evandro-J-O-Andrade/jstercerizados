import { describe, expect, it } from 'vitest';
import {
  isHomePath,
  shouldShowCinema,
  shouldSkipIntroOnEntry,
} from '@/components/sections/cinema-gate';

describe('cinema-gate', () => {
  it('reconhece somente a Home canônica', () => {
    expect(isHomePath('/')).toBe(true);
    expect(isHomePath('')).toBe(true);
    expect(isHomePath('/index.html')).toBe(true);
    expect(isHomePath('///')).toBe(true);
  });

  it('não reconhece deep links como Home', () => {
    expect(isHomePath('/vagas')).toBe(false);
    expect(isHomePath('/vagas/auxiliar-de-producao-oportunidade-1')).toBe(false);
    expect(isHomePath('/servicos/processo-de-rh')).toBe(false);
    expect(isHomePath('/blog/como-fazer-um-curriculo')).toBe(false);
    expect(isHomePath('/dashboard')).toBe(false);
  });

  it('exibe o cinema apenas na Home com JavaScript ativo e intro pendente', () => {
    expect(
      shouldShowCinema({ pathname: '/', introComplete: false, interactive: true }),
    ).toBe(true);
  });

  it('nunca exibe o cinema fora da Home (Cenário D do P0)', () => {
    expect(
      shouldShowCinema({
        pathname: '/vagas/auxiliar-de-producao-oportunidade-1',
        introComplete: false,
        interactive: true,
      }),
    ).toBe(false);
    expect(
      shouldShowCinema({
        pathname: '/servicos/processo-de-rh',
        introComplete: false,
        interactive: true,
      }),
    ).toBe(false);
  });

  it('não age sobre o HTML inicial (interactive=false)', () => {
    expect(
      shouldShowCinema({ pathname: '/', introComplete: false, interactive: false }),
    ).toBe(false);
  });

  it('não repete o cinema depois de concluído', () => {
    expect(
      shouldShowCinema({ pathname: '/', introComplete: true, interactive: true }),
    ).toBe(false);
  });

  it('dispensa a intro quando a entrada direta não é a Home', () => {
    expect(shouldSkipIntroOnEntry('/vagas')).toBe(true);
    expect(shouldSkipIntroOnEntry('/servicos/processo-de-rh')).toBe(true);
    expect(shouldSkipIntroOnEntry('/')).toBe(false);
  });
});