/**
 * Contrato das rotas da célula Funcionários.
 *
 * Protege duas decisões que já causaram regressão neste projeto:
 * 1. A home da célula é a sub-rota `painel` (a raiz pertence ao CRUD de RH);
 * 2. Toda rota declara permissão REAL de `public.permissions` — código
 *    inexistente é negado silenciosamente e esconde a célula sem explicar.
 */

import { describe, expect, it } from 'vitest';
import { funcionariosRoutes } from './index';
import { FUNCIONARIOS_PERMISSIONS } from '../permissions';
import { FUNCIONARIOS_HOME_ROUTE } from '../constants';

describe('rotas da célula funcionarios', () => {
  it('declara as cinco telas do autoatendimento', () => {
    expect(funcionariosRoutes.map((route) => route.path)).toEqual([
      'painel',
      'dados',
      'documentos',
      'contrato',
      'historico',
    ]);
  });

  it('usa a sub-rota painel como home (a raiz é do CRUD de RH)', () => {
    expect(funcionariosRoutes[0].path).toBe('painel');
    expect(FUNCIONARIOS_HOME_ROUTE).toBe('/dashboard/funcionarios/painel');
  });

  it('aponta cada rota para uma permissão real da célula', () => {
    const codigosValidos = new Set<string>(Object.values(FUNCIONARIOS_PERMISSIONS));

    for (const route of funcionariosRoutes) {
      expect(route.requiredPermissions.length).toBeGreaterThan(0);
      for (const permission of route.requiredPermissions) {
        expect(codigosValidos.has(permission)).toBe(true);
      }
    }
  });

  it('usa os códigos canônicos do banco em cada tela', () => {
    expect(funcionariosRoutes[0].requiredPermissions).toEqual(['employees.read']);
    expect(funcionariosRoutes[1].requiredPermissions).toEqual(['account.read']);
    expect(funcionariosRoutes[2].requiredPermissions).toEqual(['documents.read']);
    expect(funcionariosRoutes[3].requiredPermissions).toEqual(['contracts.read']);
    expect(funcionariosRoutes[4].requiredPermissions).toEqual(['employees.read']);
  });

  it('marca todas as telas como implementadas', () => {
    for (const route of funcionariosRoutes) {
      expect(route.implementationStatus).toBe('implemented');
    }
  });

  it('fornece elemento renderável para toda rota', () => {
    for (const route of funcionariosRoutes) {
      expect(route.element).toBeDefined();
      expect(route.label.length).toBeGreaterThan(0);
      expect(route.icon).toBeDefined();
    }
  });
});