/**
 * Navegação canônica da Célula Candidato.
 *
 * POR QUE ESTE ARQUIVO EXISTE
 *
 * O Candidato deixou de ser um portal paralelo (`/candidato/*`) e passou a ser
 * uma célula de primeira classe do SaaS, montada em `/dashboard/candidato/*`.
 * A navegação da célula precisa derivar do CONTRATO canônico de rotas
 * (`CandidatoRoutes.tsx`, via `CellContract.routes`), e não mais do catálogo
 * legado `public.candidate_portal_modules` — que está sendo aposentado.
 *
 * O catálogo do banco só pode ajustar ordem/visibilidade; ele NUNCA concede
 * autorização. Autorização vem exclusivamente das permissões efetivas da
 * identidade (`requiredPermissions` de cada rota).
 *
 * Este módulo é uma FUNÇÃO PURA: recebe rotas + permissões e devolve grupos
 * prontos para renderização. Não conhece React, Supabase nem navegação.
 */
import type { Permission } from '@/types/auth';

/**
 * Forma mínima de rota necessária para a navegação.
 *
 * Existe porque o contrato da célula expõe `CellRoute[]` (sem `element`), e a
 * tabela de rotas do router expõe `ModuleRoute[]`. Ambos são válidos aqui: o que
 * importa para navegar é caminho, rótulo, ícone e permissões exigidas.
 */
export interface CandidatoNavRoute {
  path: string;
  label: string;
  icon?: string;
  requiredPermissions?: readonly string[];
}

/** Chave estável de cada grupo da navegação do candidato. */
export type CandidatoNavGroupKey =
  | 'visao-geral'
  | 'oportunidades'
  | 'carreira'
  | 'documentos'
  | 'conta';

export interface CandidatoNavItem {
  /** Caminho absoluto dentro da célula (ex.: `/dashboard/candidato/vagas`). */
  href: string;
  /** Rótulo declarado no contrato de rotas. */
  label: string;
  /** Ícone declarado no contrato (nome do ícone, opcional). */
  icon?: string;
  /** Chave da rota relativa ao contrato (ex.: `vagas`, `curriculo`). */
  routeKey: string;
  /** Permissões exigidas pela rota — mantidas para auditoria/testes. */
  requiredPermissions: string[];
}

export interface CandidatoNavGroup {
  key: CandidatoNavGroupKey;
  label: string;
  items: CandidatoNavItem[];
}

/** Base canônica da célula. Usada para compor os hrefs absolutos. */
export const CANDIDATO_CELL_BASE = '/dashboard/candidato';

/**
 * Ordem e rótulos dos grupos. A ordem é parte do contrato de navegação:
 * Visão Geral → Oportunidades → Carreira → Documentos → Conta.
 */
const GRUPOS: ReadonlyArray<{ key: CandidatoNavGroupKey; label: string }> = [
  { key: 'visao-geral', label: 'Visão Geral' },
  { key: 'oportunidades', label: 'Oportunidades' },
  { key: 'carreira', label: 'Minha Carreira' },
  { key: 'documentos', label: 'Documentos' },
  { key: 'conta', label: 'Minha Conta' },
];

/**
 * Mapeamento rota → grupo.
 *
 * Agrupa por intenção de uso, não por ordem de declaração:
 * - Visão Geral: painel inicial do candidato.
 * - Oportunidades: busca, favoritos, alertas e candidaturas (o "trabalho" do candidato).
 * - Minha Carreira: currículo e tudo que o descreve profissionalmente.
 * - Documentos: anexos pessoais.
 * - Minha Conta: identidade, preferências e configurações.
 *
 * Rotas não listadas caem em `conta` por segurança (nunca ficam invisíveis sem
 * motivo, e o grupo é o menos sensível).
 */
const GRUPO_POR_ROTA: Readonly<Record<string, CandidatoNavGroupKey>> = {
  '': 'visao-geral',
  vagas: 'oportunidades',
  'vagas/recomendadas': 'oportunidades',
  'buscar-vagas': 'oportunidades',
  favoritas: 'oportunidades',
  alertas: 'oportunidades',
  candidaturas: 'oportunidades',
  kanban: 'oportunidades',
  entrevistas: 'oportunidades',
  historico: 'oportunidades',
  curriculo: 'carreira',
  experiencia: 'carreira',
  formacao: 'carreira',
  cursos: 'carreira',
  habilidades: 'carreira',
  idiomas: 'carreira',
  preferencias: 'carreira',
  documentos: 'documentos',
  perfil: 'conta',
  conta: 'conta',
  notificacoes: 'conta',
  configuracoes: 'conta',
};

/**
 * Extrai o código de permissão de uma Permission real do banco.
 *
 * O formato real é `{ code, name, resource, action }`. `rbac-normalize` pode
 * entregar variações; por isso comparamos por igualdade em qualquer um dos
 * campos textuais disponíveis, sem inventar permissões.
 */
function permissionKeys(permissions: Permission[]): Set<string> {
  const set = new Set<string>();
  for (const permission of permissions ?? []) {
    const candidate = permission as unknown as Record<string, unknown>;
    for (const field of ['code', 'name'] as const) {
      const value = candidate[field];
      if (typeof value === 'string' && value.length > 0) set.add(value);
    }
  }
  return set;
}

/**
 * Uma rota é autorizada quando não exige permissão (ex.: dashboard) ou quando
 * o usuário possui TODAS as permissões exigidas.
 *
 * Nunca use `true` hardcoded aqui: um link autorizado indevidamente é uma
 * falha de segurança, não um detalhe visual.
 */
export function isCandidatoRouteAuthorized(
  route: CandidatoNavRoute,
  granted: ReadonlySet<string>,
): boolean {
  const required = route.requiredPermissions ?? [];
  if (required.length === 0) return true;
  return required.every((permission) => granted.has(permission));
}

/** Monta o href absoluto da rota dentro da célula. */
export function toCandidatoHref(routePath: string): string {
  const clean = routePath.replace(/^\/+/, '');
  if (clean.length === 0) return CANDIDATO_CELL_BASE;
  return `${CANDIDATO_CELL_BASE}/${clean}`;
}

/**
 * Constrói a navegação agrupada e autorizada do Candidato.
 *
 * @param routes  rotas do contrato (`CandidatoRoutes`) — a autoridade.
 * @param permissions permissões efetivas da identidade autenticada.
 * @returns grupos na ordem canônica; grupos sem itens NÃO são incluídos.
 */
export function buildCandidatoNavigation(
  routes: readonly CandidatoNavRoute[],
  permissions: readonly Permission[],
): CandidatoNavGroup[] {
  const granted = permissionKeys([...permissions]);

  const grupos = new Map<CandidatoNavGroupKey, CandidatoNavItem[]>();
  for (const grupo of GRUPOS) grupos.set(grupo.key, []);

  for (const route of routes) {
    if (!isCandidatoRouteAuthorized(route, granted)) continue;

    const grupoKey = GRUPO_POR_ROTA[route.path] ?? 'conta';
    const item: CandidatoNavItem = {
      href: toCandidatoHref(route.path),
      label: route.label,
      icon: route.icon,
      routeKey: route.path,
      requiredPermissions: [...(route.requiredPermissions ?? [])],
    };
    grupos.get(grupoKey)!.push(item);
  }

  const resultado: CandidatoNavGroup[] = [];
  for (const grupo of GRUPOS) {
    const items = grupos.get(grupo.key) ?? [];
    if (items.length === 0) continue;
    resultado.push({ key: grupo.key, label: grupo.label, items });
  }
  return resultado;
}

/**
 * Referência declarativa dos grupos, para UI/ordenação/tests.
 * Não contém dados de rotas — apenas o contrato de agrupamento.
 */
export const CANDIDATO_NAV_GROUPS = GRUPOS;