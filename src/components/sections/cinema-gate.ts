/**
 * Gate do cinema de abertura — REGRA GERAL (decisão do proprietário, 2026-11-14).
 *
 * O cinema é a **primeira coisa que o visitante vê**, antes de qualquer conteúdo,
 * em **qualquer** entrada da sessão: Home, deep link de vaga/serviço/blog, página
 * institucional, login, dashboard ou área administrativa. Ele é a camada que cobre
 * a tela na primeira pintura — a página pedida está montada por baixo e aparece
 * quando a animação termina (ou é pulada), exatamente na URL de entrada.
 *
 * Única exceção: `/auth/callback` (callback técnico de OAuth). Ali a animação não
 * entra, porque o fluxo de autenticação precisa concluir sem interrupção; a entrada
 * por esse caminho encerra a introdução da sessão para que o cinema não apareça
 * depois numa navegação interna.
 *
 * ATENÇÃO: a exceção é EXCLUSIVAMENTE do callback. `/auth/welcome` e `/auth/terms`
 * exibem cinema normalmente — foi a exclusão ampla de `/auth/*` que fazia o cinema
 * desmontar no redirecionamento para a Welcome e voltar a montar depois do clique,
 * produzindo "cinema → página → cinema" no mesmo carregamento.
 *
 * A decisão vale para o CICLO DE VIDA DO DOCUMENTO, não para a rota: quem consome
 * este gate deve avaliá-lo uma única vez na inicialização, nunca a cada navegação.
 *
 * O arquivo é separado para ser testável sem montar a árvore da SPA.
 */

/**
 * Prefixos que NÃO exibem cinema.
 * Mantido mínimo de propósito: a regra é "antes de tudo"; qualquer nova exclusão
 * precisa de justificativa técnica explícita.
 */
const PREFIXOS_SEM_CINEMA = ['/auth/callback'] as const;

export interface CinemaGateInput {
  /** `location.pathname` atual. */
  pathname: string;
  /** Estado do IntroContext: true quando a abertura já terminou (ou foi dispensada). */
  introComplete: boolean;
}

/** Normaliza o pathname: remove barras extras e a barra final. */
function normalizar(pathname: string): string {
  const path = (pathname || '').trim();
  const semRaiz = path.replace(/^\/+/, '');
  const normalizado = semRaiz.length === 0 ? '/' : `/${semRaiz}`;
  return normalizado.length > 1 ? normalizado.replace(/\/+$/, '') : normalizado;
}

/** Home canônica: `/` e `/index.html`. */
export function isHomePath(pathname: string): boolean {
  const path = normalizar(pathname);
  return path === '/' || path === '/index.html';
}

/**
 * `true` quando a rota participa da entrada cinematográfica.
 * Hoje: todas, exceto o callback técnico de autenticação (`/auth/callback`).
 */
export function isCinemaEntryPath(pathname: string): boolean {
  const path = normalizar(pathname);
  return !PREFIXOS_SEM_CINEMA.some(
    (prefixo) => path === prefixo || path.startsWith(`${prefixo}/`),
  );
}

/**
 * Deve exibir o cinema agora?
 *
 * Não depende de "React já montou": a decisão é tomada na primeira renderização
 * para que o overlay pinte junto (ou antes) do conteúdo — nunca depois.
 *
 * O `pathname` informado deve ser o da ENTRADA do documento. Usar o pathname da
 * navegação corrente faz o cinema desmontar e voltar a montar em redirects
 * (ex.: `/auth/welcome` → dashboard), que é o defeito "cinema → página → cinema".
 */
export function shouldShowCinema({
  pathname,
  introComplete,
}: CinemaGateInput): boolean {
  if (introComplete) return false;
  return isCinemaEntryPath(pathname);
}

/**
 * Entrada por caminho excluído (callback de autenticação): encerra a introdução
 * sem exibi-la, para que ela não apareça depois numa navegação interna.
 */
export function shouldSkipIntroOnEntry(pathname: string): boolean {
  return !isCinemaEntryPath(pathname);
}
