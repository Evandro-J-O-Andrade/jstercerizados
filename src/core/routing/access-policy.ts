/**
 * Política canônica de rotas de acesso da plataforma CHECK BOULER 24H.
 *
 * POR QUE EXISTE
 *
 * Antes deste módulo, a lista de "rotas globais" existia em pelo menos dois
 * lugares com conteúdos diferentes (`AuthRoute` e `cell-navigation-model`),
 * e a preservação do destino original (`location.state.from`) era resolvida
 * localmente em cada guard. Isso produzia três defeitos:
 *
 * 1. redirecionamento silencioso para `/dashboard/admin-master` quando o
 *    Admin Master acessava uma rota tenant-scoped sem tenant selecionado;
 * 2. perda do link original (`from`) ao passar por `/login`, `/auth/welcome`
 *    ou `/selecionar-tenant`;
 * 3. loops de navegação quando o destino de fallback era a própria rota
 *    que acabou de negar acesso.
 *
 * Este arquivo NÃO autoriza nada. Autorização continua no porteiro
 * (`ProtectedRoute`/`PermissionGuard`), no RBAC e no RLS do Supabase. Ele
 * apenas concentra a classificação de rotas e a resolução segura do destino
 * de retorno, para que todos os guardas usem exatamente a mesma regra.
 */

/** Rota canônica de seleção explícita de tenant. */
export const TENANT_SELECTION_ROUTE = '/selecionar-tenant';

/**
 * Rotas de escopo global (não pertencem a nenhum tenant).
 *
 * O Admin Master (ROOT) acessa estas rotas sem tenant selecionado. As rotas
 * tenant-scoped (`/dashboard/rh`, `/dashboard/empresas`, ...) exigem contexto
 * explícito e nunca são redirecionadas silenciosamente para a área global.
 *
 * NOTA: Esta lista DEVE conter APENAS as rotas verdadeiramente globais (acessíveis
 * por Admin Master sem tenant). Rotas de células tenant-scoped NÃO entram aqui —
 * elas exigem seleção de tenant via AuthRoute.
 */
export const GLOBAL_ADMIN_ROUTES: readonly string[] = [
  '/dashboard',
  '/dashboard/global',
  '/dashboard/admin-master',
  '/dashboard/modulos',
  '/dashboard/seguranca',
  '/dashboard/tenants',
  '/dashboard/pessoas',
  '/dashboard/roles-permissoes',
  '/dashboard/onboarding',
];

/**
 * Rotas de autenticação/onboarding. Nunca podem ser destino de retorno
 * (`from`): devolver o usuário para elas reabriria o próprio guard.
 */
const AUTH_GATE_PATHS: ReadonlySet<string> = new Set([
  '/login',
  '/entrar',
  '/entrar/admin',
  '/entrar/candidato',
  '/entrar/empresa',
  '/selecionar-tenant',
  '/onboarding',
  '/auth/callback',
  '/auth/terms',
  '/auth/welcome',
  '/primeiro-acesso/senha',
  '/primeiro-acesso/termos',
  '/recuperar-senha',
  '/redefinir-senha',
  '/cadastro',
  '/cadastro/candidato',
  '/cadastro/empresa',
]);

/**
 * Normaliza um pathname para comparação: remove query/hash, barra final e
 * garante que a raiz (`''`) seja `'/'`.
 */
export function normalizePath(pathname: string | null | undefined): string {
  const value = (pathname ?? '/').split(/[?#]/, 1)[0].replace(/\/+$/, '');
  return value || '/';
}

/** Verdadeiro quando o caminho pertence à shell autenticada `/dashboard`. */
export function isDashboardPath(pathname: string | null | undefined): boolean {
  const path = normalizePath(pathname);
  return path === '/dashboard' || path.startsWith('/dashboard/');
}

/** Verdadeiro quando o caminho é a rota de seleção de tenant. */
export function isTenantSelectionPath(pathname: string | null | undefined): boolean {
  return normalizePath(pathname) === TENANT_SELECTION_ROUTE;
}

/** Verdadeiro quando o caminho é uma rota global (independe de tenant). */
export function isGlobalRoute(pathname: string | null | undefined): boolean {
  return GLOBAL_ADMIN_ROUTES.includes(normalizePath(pathname));
}

/**
 * Verdadeiro quando o caminho é uma rota global liberada para o perfil
 * informado. Para não-ROOT, nenhuma rota global é liberada por este critério:
 * o acesso continua sendo decidido pelos guards RBAC da rota.
 */
export function isGlobalAdminRoute(
  pathname: string | null | undefined,
  isAdminMaster: boolean,
): boolean {
  return Boolean(isAdminMaster) && isGlobalRoute(pathname);
}

/** Verdadeiro quando o caminho é um portão de autenticação/onboarding. */
export function isAuthGatePath(pathname: string | null | undefined): boolean {
  const path = normalizePath(pathname);
  return (
    AUTH_GATE_PATHS.has(path) ||
    path.startsWith('/auth/') ||
    path.startsWith('/primeiro-acesso/') ||
    path === '/entrar' ||
    path.startsWith('/entrar/')
  );
}

/**
 * Valida um caminho de retorno contra open redirect.
 *
 * Só aceita caminhos internos absolutos (`/...`), nunca URLs externas e nunca
 * caminhos com barra inicial dupla ou contrabarra (`//`, `/\`, `\\`).
 */
export function isSafeInternalPath(path: unknown): path is string {
  if (typeof path !== 'string') return false;
  if (!path.startsWith('/')) return false;
  if (path.startsWith('//') || path.startsWith('/\\')) return false;
  if (path.includes('\\')) return false;
  return true;
}

/** Forma mínima de `location` usada para preservar o destino de retorno. */
export interface ReturnLocation {
  pathname: string;
  search: string;
  hash: string;
}

/**
 * Extrai o destino de retorno de um `location.state`, ou `null` quando não há
 * destino válido. Rejeita portões de autenticação e caminhos externos.
 */
export function resolveReturnPath(state: unknown): string | null {
  const from = (state as { from?: { pathname?: unknown; search?: unknown; hash?: unknown } } | null)
    ?.from;
  const pathname = from?.pathname;

  if (!isSafeInternalPath(pathname)) return null;

  const normalized = normalizePath(pathname);
  if (isAuthGatePath(normalized)) return null;

  const search = typeof from?.search === 'string' ? from.search : '';
  const hash = typeof from?.hash === 'string' ? from.hash : '';
  return `${pathname}${search}${hash}`;
}

/**
 * Constrói o `state` de um redirecionamento preservando o destino original.
 *
 * Regra: se a navegação já carrega um `from` (ex.: `/dashboard/rh` foi
 * encaminhado por vários portões), ele é mantido; caso contrário, o caminho
 * atual passa a ser o `from`. Isso evita que o último portão da cadeia
 * substitua o link original pelo próprio portão.
 */
export function carryReturnTo(
  state: unknown,
  current: ReturnLocation,
): { from: unknown } {
  const existing = (state as { from?: unknown } | null)?.from;
  return { from: existing ?? current };
}
