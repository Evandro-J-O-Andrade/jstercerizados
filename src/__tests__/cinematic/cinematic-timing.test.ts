import { describe, it, expect } from 'vitest';
import {
  CINEMATIC_TIMING,
  CINEMATIC_EASING,
  CINEMATIC_TEXT_TIMING,
} from '@/components/sections/cinematic-timing';

/**
 * Decisão mais recente do proprietário: 7 s no total (1,5 + 4 + 1,5),
 * substituindo a baseline anterior de 15 s.
 */
describe('CINEMATIC_TIMING', () => {
  it('soma 7 segundos (1,5 + 4 + 1,5)', () => {
    expect(CINEMATIC_TIMING.ENTER_MS).toBe(1500);
    expect(CINEMATIC_TIMING.HOLD_MS).toBe(4000);
    expect(CINEMATIC_TIMING.EXIT_MS).toBe(1500);
    expect(
      CINEMATIC_TIMING.ENTER_MS +
        CINEMATIC_TIMING.HOLD_MS +
        CINEMATIC_TIMING.EXIT_MS,
    ).toBe(7000);
  });

  it('entrada e saída simétricas de 1,5 s', () => {
    expect(CINEMATIC_TIMING.ENTER_MS).toBe(CINEMATIC_TIMING.EXIT_MS);
  });

  it('todas as duracoes sao positivas', () => {
    expect(CINEMATIC_TIMING.ENTER_MS).toBeGreaterThan(0);
    expect(CINEMATIC_TIMING.HOLD_MS).toBeGreaterThan(0);
    expect(CINEMATIC_TIMING.EXIT_MS).toBeGreaterThan(0);
  });
});

describe('CINEMATIC_EASING', () => {
  it('e um cubic bezier valido com 4 valores em [0,1]', () => {
    expect(CINEMATIC_EASING).toHaveLength(4);
    for (const v of CINEMATIC_EASING) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});

describe('CINEMATIC_TEXT_TIMING', () => {
  it('titulo entra antes do subtitulo', () => {
    expect(CINEMATIC_TEXT_TIMING.TITLE_DELAY_ENTER_S).toBeLessThan(
      CINEMATIC_TEXT_TIMING.SUBTITLE_DELAY_ENTER_S,
    );
  });

  it('delays de entrada cabem no ENTER_MS total (1500ms = 1.5s)', () => {
    expect(CINEMATIC_TEXT_TIMING.SUBTITLE_DELAY_ENTER_S).toBeLessThanOrEqual(
      1.5,
    );
  });

  it('subtitulo termina de entrar dentro da janela de entrada', () => {
    const termino =
      CINEMATIC_TEXT_TIMING.SUBTITLE_DELAY_ENTER_S +
      CINEMATIC_TEXT_TIMING.SUBTITLE_ENTER_DURATION_S;
    expect(termino).toBeLessThanOrEqual(
      CINEMATIC_TIMING.ENTER_MS / 1000,
    );
  });

  it('duracao de saida do texto e menor que EXIT_MS (1500ms = 1.5s)', () => {
    expect(
      CINEMATIC_TEXT_TIMING.TEXT_EXIT_DURATION_S * 1000,
    ).toBeLessThanOrEqual(CINEMATIC_TIMING.EXIT_MS);
  });
});