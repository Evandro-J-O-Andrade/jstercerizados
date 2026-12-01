/**
 * Tempos da abertura cinematográfica — DECISÃO MAIS RECENTE DO PROPRIETÁRIO.
 *
 * Duração total de 7 s: 1,5 s de entrada + 4 s de exibição + 1,5 s de saída,
 * igual em desktop e mobile. Esta decisão substitui a anterior de 15 s
 * (`docs/00-VISAO-GERAL.md`, seção 7, e `docs/SITE-JS-TERCEIRIZADOS/pages/HOME.md`).
 *
 * O cinema é uma camada de apresentação: dura 7 s e revela a página que já
 * carregou por trás. Ele nunca é usado como timeout de banco de dados.
 */
export const CINEMATIC_TIMING = {
  ENTER_MS: 1500,
  HOLD_MS: 4000,
  EXIT_MS: 1500,
} as const;

export const CINEMATIC_EASING = [0.25, 0.4, 0.25, 1] as const;

/**
 * Marcos de animação dos textos, recalibrados para caber na entrada de 1,5 s:
 * título entra cedo, subtítulo completa a entrada e a saída do texto acontece
 * dentro da janela de saída de 1,5 s.
 */
export const CINEMATIC_TEXT_TIMING = {
  TITLE_DELAY_ENTER_S: 0.35,
  SUBTITLE_DELAY_ENTER_S: 0.7,
  TITLE_ENTER_DURATION_S: 0.6,
  SUBTITLE_ENTER_DURATION_S: 0.6,
  TEXT_EXIT_DURATION_S: 0.5,
} as const;
