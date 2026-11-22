/**
 * Autorização de navegação — equivalente canônico do antigo
 * `PortalSidebar.authorization.test.tsx`.
 *
 * O PortalSidebar (legacy/portal) não possui consumidores fora de testes e foi
 * substituído pela ContextualCellSidebar, que deriva sua navegação do
 * CellRegistry via `cell-navigation-model`. Os cenários de autorização
 * (módulo autorizado, bloqueio sem permissão, features filtradas, URL direta,
 * troca de módulo e troca de tenant) são preservados aqui sobre a implementação
 * canônica, sem mocks de permissão e sem bypass de RBAC.
 */
import { describe, expect, it } from 'vitest';
import { crmCellContract } from '@/modules/crm/cellContract';
import { recrutamentoCellContract } from '@/modules/recrutamento/cellContract';
import { registerAllCells } from '@/core/cells/register-cells';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import {
  getCellNavigation,
  getCellSidebarEntries,
  resolveNavigationCell,
  type NavCell,
} from './cell-navigation-model';

const cells: NavCell[] = [crmCellContract, recrutamentoCellContract];

function available(grants: string[], scopes: Array<'global' | 'tenant'> = ['tenant']) {
  return getCellNavigation(cells, scopes, new Set(grants), false, true);
}

describe('Autorização de navegação (modelo canônico por célula)', () => {
  it('1. usuário autorizado entra no módulo e vê apenas links autorizados', () => {
    const modules = available(['crm.read']);
    expect(modules.map((cell) => cell.id)).toContain('crm');

    const crm = modules.find((cell) => cell.id === 'crm')!;
    expect(getCellSidebarEntries(crm, new Set(['crm.read'])).map((entry) => entry.path)).toEqual([
      '/dashboard/crm',
      '/dashboard/crm/oportunidades',
    ]);
  });

  it('2. usuário sem permissão não recebe o módulo (gate real)', () => {
    expect(available([]).map((cell) => cell.id)).not.toContain('crm');
    expect(available(['people.read']).map((cell) => cell.id)).not.toContain('crm');
  });

  it('3. exibe somente as features permitidas', () => {
    const crm = crmCellContract;
    // Sem crm.read as rotas de leitura não são liberadas.
    expect(getCellSidebarEntries(crm, new Set()).map((entry) => entry.path)).toEqual([
      '/dashboard/crm',
    ]);
    // Com crm.read as duas rotas de leitura aparecem; edição por id nunca aparece.
    expect(
      getCellSidebarEntries(crm, new Set(['crm.read'])).map((entry) => entry.path),
    ).not.toContain('/dashboard/crm/oportunidades/:id/editar');
  });

  it('4. URL direta identifica o módulo correspondente', () => {
    const modules = available(['crm.read', 'recruitment.read']);
    expect(resolveNavigationCell('/dashboard/crm', modules)?.id).toBe('crm');
    expect(resolveNavigationCell('/dashboard/recrutamento', modules)?.id).toBe(
      'recrutamento',
    );
    expect(resolveNavigationCell('/dashboard/modulos', modules)).toBeNull();
    expect(resolveNavigationCell('/dashboard/global', modules)).toBeNull();
  });

  it('5. troca de módulo mantém cada navegação isolada', () => {
    const modules = available(['crm.read', 'recruitment.read']);
    const crm = modules.find((cell) => cell.id === 'crm')!;
    const recrutamento = modules.find((cell) => cell.id === 'recrutamento')!;

    expect(getCellSidebarEntries(crm, new Set(['crm.read'])).map((entry) => entry.path)).not.toContain(
      '/dashboard/recrutamento/vagas',
    );
    expect(
      getCellSidebarEntries(recrutamento, new Set(['recruitment.read', 'jobs.read'])).map(
        (entry) => entry.path,
      ),
    ).toContain('/dashboard/recrutamento/vagas');
  });

  it('6. troca de tenant recalcula as permissões efetivas', () => {
    // Tenant A: sem grants → catálogo vazio.
    expect(available([]).map((cell) => cell.id)).toEqual([]);
    // Tenant B: grants efetivos → catálogo recalculado.
    expect(available(['crm.read', 'recruitment.read']).map((cell) => cell.id)).toEqual([
      'crm',
      'recrutamento',
    ]);
  });

  it('ROOT visualiza o catálogo global sem depender de grants de cada célula', () => {
    const catalog = getCellNavigation(cells, ['global'], new Set(), true, false);
    expect(catalog.map((cell) => cell.id)).toEqual(['crm', 'recrutamento']);
  });

  it('catálogo ROOT expõe as 27 células registradas (inclui Core, Candidato e Funcionários)', () => {
    registerAllCells();
    const registered = cellRegistry.getEnabled();
    expect(registered).toHaveLength(27);

    const catalog = getCellNavigation(
      registered.map((entry) => entry.cell),
      ['global'],
      new Set(),
      true,
      false,
    );
    expect(catalog).toHaveLength(27);

    // Destinos administrativos canônicos (não o portal pessoal /candidato).
    expect(catalog.find((cell) => cell.id === 'core')?.homeRoute).toBe(
      '/dashboard/admin-master',
    );
    expect(catalog.find((cell) => cell.id === 'candidato')?.homeRoute).toBe(
      '/dashboard/admin-master/candidatos',
    );
    // 27ª célula: autoatendimento do colaborador, isolada do RH administrativo.
    expect(catalog.find((cell) => cell.id === 'funcionarios')?.homeRoute).toBe(
      '/dashboard/funcionarios/painel',
    );
  });
});