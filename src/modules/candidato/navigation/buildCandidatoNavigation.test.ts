import { describe, it, expect } from 'vitest';
import type { ModuleRoute } from '@/platform/router/types';
import type { Permission } from '@/types/auth';
import {
  buildCandidatoNavigation,
  isCandidatoRouteAuthorized,
  toCandidatoHref,
  CANDIDATO_CELL_BASE,
} from './buildCandidatoNavigation';

/**
 * Rotas sintéticas que espelham APENAS a forma do contrato
 * (`CandidatoRoutes.tsx`). O objetivo é testar autorização e agrupamento,
 * não a existência das páginas.
 */
function rota(
  path: string,
  requiredPermissions: string[] = [],
): ModuleRoute {
  return {
    path,
    label: path === '' ? 'Área do Candidato' : path,
    element: () => null,
    requiredPermissions,
  };
}

function perm(code: string): Permission {
  return {
    id: `perm-${code}`,
    code,
    name: code,
    resource: code.split('.')[0],
    action: code.split('.').slice(1).join('.'),
  } as unknown as Permission;
}

const ROTAS: ModuleRoute[] = [
  rota(''),
  rota('vagas', ['jobs.read']),
  rota('vagas/recomendadas', ['jobs.read']),
  rota('buscar-vagas', ['jobs.read']),
  rota('favoritas', ['jobs.read']),
  rota('alertas', ['candidate_job_alerts.manage']),
  rota('candidaturas', ['applications.read']),
  rota('kanban', ['applications.read']),
  rota('entrevistas', ['applications.read']),
  rota('historico', ['applications.read']),
  rota('curriculo', ['candidates.self.read']),
  rota('experiencia', ['candidates.self.read']),
  rota('formacao', ['candidates.self.read']),
  rota('cursos', ['candidates.self.read']),
  rota('habilidades', ['candidates.self.read']),
  rota('idiomas', ['candidates.self.read']),
  rota('preferencias', ['candidates.self.update']),
  rota('documentos', ['candidate_documents.read']),
  rota('perfil', ['candidates.self.read']),
  rota('conta', ['account.read']),
  rota('notificacoes', ['notifications.read']),
  rota('configuracoes', ['account.update']),
];

describe('buildCandidatoNavigation', () => {
  it('sem permissões: apenas as rotas que não exigem permissão (dashboard)', () => {
    const grupos = buildCandidatoNavigation(ROTAS, []);

    const todos = grupos.flatMap((g) => g.items);
    expect(todos.map((i) => i.routeKey)).toEqual(['']);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].key).toBe('visao-geral');
  });

  it('não vaza link de rota não autorizada', () => {
    const grupos = buildCandidatoNavigation(ROTAS, [perm('jobs.read')]);
    const rotas = grupos.flatMap((g) => g.items).map((i) => i.routeKey);

    expect(rotas).toContain('vagas');
    expect(rotas).toContain('favoritas');
    expect(rotas).not.toContain('candidaturas');
    expect(rotas).not.toContain('curriculo');
    expect(rotas).not.toContain('configuracoes');
  });

  it('agrupa corretamente por intenção de uso', () => {
    const grupos = buildCandidatoNavigation(ROTAS, [
      perm('jobs.read'),
      perm('candidates.self.read'),
      perm('candidate_documents.read'),
    ]);

    const porChave = new Map(grupos.map((g) => [g.key, g]));
    const chaves = (key: string): string[] =>
      (porChave.get(key)?.items ?? []).map((i) => i.routeKey);

    expect(chaves('visao-geral')).toEqual(['']);
    expect(chaves('oportunidades')).toEqual([
      'vagas',
      'vagas/recomendadas',
      'buscar-vagas',
      'favoritas',
    ]);
    expect(chaves('carreira')).toContain('curriculo');
    expect(chaves('carreira')).toContain('formacao');
    // preferencias exige candidates.self.update, não concedida neste caso.
    expect(chaves('carreira')).not.toContain('preferencias');
    expect(chaves('documentos')).toEqual(['documentos']);
    // perfil pertence a Minha Conta e usa candidates.self.read.
    expect(chaves('conta')).toEqual(['perfil']);
  });

  it('mantém a ordem canônica dos grupos e não inclui grupos vazios', () => {
    const grupos = buildCandidatoNavigation(ROTAS, [
      perm('jobs.read'),
      perm('candidates.self.read'),
      perm('candidates.self.update'),
      perm('candidate_documents.read'),
      perm('candidate_job_alerts.manage'),
      perm('applications.read'),
      perm('notifications.read'),
      perm('account.read'),
      perm('account.update'),
    ]);

    expect(grupos.map((g) => g.key)).toEqual([
      'visao-geral',
      'oportunidades',
      'carreira',
      'documentos',
      'conta',
    ]);
    expect(grupos.map((g) => g.label)).toEqual([
      'Visão Geral',
      'Oportunidades',
      'Minha Carreira',
      'Documentos',
      'Minha Conta',
    ]);
  });

  it('nenhum href aponta para a rota extinta /candidato', () => {
    const grupos = buildCandidatoNavigation(ROTAS, [
      perm('jobs.read'),
      perm('candidates.self.read'),
    ]);

    const hrefs = grupos.flatMap((g) => g.items).map((i) => i.href);

    for (const href of hrefs) {
      // O dashboard é a própria base; as demais são sub-rotas dela.
      const dentroDaCelula =
        href === CANDIDATO_CELL_BASE || href.startsWith(`${CANDIDATO_CELL_BASE}/`);
      expect(dentroDaCelula).toBe(true);
      expect(href.startsWith('/candidato/')).toBe(false);
    }
    expect(hrefs).not.toContain('/candidato');
  });

  it('exige TODAS as permissões quando a rota declara mais de uma', () => {
    const rotaMultipla = rota('cursos', ['candidates.self.read', 'jobs.read']);

    expect(
      isCandidatoRouteAuthorized(rotaMultipla, new Set(['candidates.self.read'])),
    ).toBe(false);
    expect(
      isCandidatoRouteAuthorized(
        rotaMultipla,
        new Set(['candidates.self.read', 'jobs.read']),
      ),
    ).toBe(true);
  });

  it('compõe hrefs sem barras duplicadas', () => {
    expect(toCandidatoHref('')).toBe(CANDIDATO_CELL_BASE);
    expect(toCandidatoHref('vagas')).toBe(`${CANDIDATO_CELL_BASE}/vagas`);
    expect(toCandidatoHref('/vagas')).toBe(`${CANDIDATO_CELL_BASE}/vagas`);
    expect(toCandidatoHref('vagas/')).toBe(`${CANDIDATO_CELL_BASE}/vagas/`);
  });
});