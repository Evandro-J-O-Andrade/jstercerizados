import { describe, expect, it } from 'vitest';
import { integracoesCellContract } from './cellContract';
import { integracoesRoutes } from './routes';
import {
  getCellNavigation,
  getCellSidebarEntries,
  resolveNavigationCell,
} from '@/components/navigation/cell-navigation-model';
import { INTEGRACOES_PERMISSIONS } from './permissions';
import { defaultHelpEntries } from '@/platform/help/defaultHelpEntries';

describe('Célula Integrações — contrato e rotas', () => {
  it('registra a home canônica e o gate de permissão real', () => {
    expect(integracoesCellContract.homeRoute).toBe('/dashboard/integracoes');
    expect(integracoesCellContract.enabled).toBe(true);
    expect(integracoesCellContract.permissions).toContain(
      INTEGRACOES_PERMISSIONS.read,
    );
  });

  it('expõe as rotas operacionais com status implemented', () => {
    const paths = integracoesRoutes.map((route) => route.path);
    expect(paths).toEqual([
      '',
      'conexoes',
      'eventos',
      'webhooks',
      'execucoes',
      'automacoes',
      'ia',
      'email',
    ]);
    expect(
      integracoesRoutes.every(
        (route) => route.implementationStatus === 'implemented',
      ),
    ).toBe(true);
    expect(
      integracoesRoutes.every((route) =>
        route.requiredPermissions?.includes(INTEGRACOES_PERMISSIONS.read),
      ),
    ).toBe(true);
  });

  it('aparece na navegação apenas com a permissão efetiva', () => {
    const cells = [integracoesCellContract];
    const allowed = getCellNavigation(
      cells,
      ['global'],
      new Set([INTEGRACOES_PERMISSIONS.read]),
      false,
      true,
    );
    expect(allowed.map((cell) => cell.id)).toEqual(['integracoes']);

    const denied = getCellNavigation(cells, ['global'], new Set(), false, true);
    expect(denied).toEqual([]);
  });

  it('expõe a navegação contextual da célula', () => {
    const entries = getCellSidebarEntries(
      integracoesCellContract,
      new Set([INTEGRACOES_PERMISSIONS.read]),
    );
    const paths = entries.map((entry) => entry.path);

    expect(paths).toContain('/dashboard/integracoes');
    expect(paths).toContain('/dashboard/integracoes/conexoes');
    expect(paths).toContain('/dashboard/integracoes/eventos');
    expect(paths).toContain('/dashboard/integracoes/webhooks');
    expect(paths).toContain('/dashboard/integracoes/execucoes');
    expect(paths).toContain('/dashboard/integracoes/automacoes');
    expect(paths).toContain('/dashboard/integracoes/ia');
    expect(paths).toContain('/dashboard/integracoes/email');
  });

  it('resolve as sub-rotas para a célula Integrações', () => {
    const cells = [integracoesCellContract];
    expect(
      resolveNavigationCell('/dashboard/integracoes/webhooks', cells)?.id,
    ).toBe('integracoes');
    expect(
      resolveNavigationCell('/dashboard/integracoes/nao-existe', cells)?.id,
    ).toBe('integracoes');
  });

  it('possui entradas de ajuda contextual publicadas', () => {
    const helpSlugs = defaultHelpEntries
      .filter((binding) => binding.target.cellId === 'integracoes')
      .map((binding) => binding.entry.slug);

    expect(helpSlugs).toContain('integracoes-dashboard');
    expect(helpSlugs).toContain('integracoes-credenciais');
    expect(helpSlugs).toContain('integracoes-email');
    expect(
      defaultHelpEntries.every(
        (binding) =>
          binding.target.cellId !== 'integracoes' || binding.published,
      ),
    ).toBe(true);
  });
});