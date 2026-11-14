/**
 * Gate do cinema de abertura.
 *
 * Regra de produto: a experiência cinematográfica é exclusiva da Home (`/`).
 * Em qualquer outra rota pública — inclusive deep links indexáveis como
 * `/vagas/:slug`, `/servicos/:slug` e `/blog/:slug` — o conteúdo solicitado
 * deve aparecer imediatamente, sem exigir que o visitante assista à abertura.
 *
 * Fica em arquivo separado para ser testável sem montar a árvore inteira da SPA.
 */
export interface CinemaGateInput {
  /** `location.pathname` atual. */
  pathname: string;
  /** Estado do IntroContext: true quando a abertura já terminou (ou foi dispensada). */
  introComplete: boolean;
  /** `true` somente após a montagem do React, para não agir sobre o HTML inicial. */
  interactive: boolean;
}

/** Home canônica: `/` e `/index.html`. */
export function isHomePath(pathname: string): boolean {
  const path = (pathname || '').replace(/\/+$/, '');
  return path === '' || path === '/index.html';
}

export function shouldShowCinema({
  pathname,
  introComplete,
  interactive,
}: CinemaGateInput): boolean {
  if (introComplete || !interactive) return false;
  return isHomePath(pathname);
}

/**
 * Entrada direta em rota que não é a Home encerra a introdução sem exibi-la.
 * Isso evita que uma navegação interna posterior até a Home comece com o cinema
 * (a abertura é para quem chega pela Home, não um bloqueio reaparecendo).
 */
export function shouldSkipIntroOnEntry(pathname: string): boolean {
  return !isHomePath(pathname);
}