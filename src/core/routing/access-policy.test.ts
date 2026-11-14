import { describe, expect, it } from 'vitest';
import {
  carryReturnTo,
  isAuthGatePath,
  isDashboardPath,
  isGlobalAdminRoute,
  isGlobalRoute,
  isSafeInternalPath,
  isTenantSelectionPath,
  normalizePath,
  resolveReturnPath,
} from './access-policy';

describe('access-policy — classificação de rotas', () => {
  it('normaliza pathname removendo query, hash e barra final', () => {
    expect(normalizePath('/dashboard/rh/')).toBe('/dashboard/rh');
    expect(normalizePath('/dashboard/rh?x=1')).toBe('/dashboard/rh');
    expect(normalizePath('/dashboard/rh#top')).toBe('/dashboard/rh');
    expect(normalizePath('')).toBe('/');
  });

  it('reconhece rotas de dashboard e a rota de seleção de tenant', () => {
    expect(isDashboardPath('/dashboard')).toBe(true);
    expect(isDashboardPath('/dashboard/rh/colaboradores')).toBe(true);
    expect(isDashboardPath('/candidato')).toBe(false);
    expect(isTenantSelectionPath('/selecionar-tenant/')).toBe(true);
    expect(isTenantSelectionPath('/dashboard/rh')).toBe(false);
  });

  it('lista de rotas globais é única e cobre as rotas ROOT sem tenant', () => {
    expect(isGlobalRoute('/dashboard')).toBe(true);
    expect(isGlobalRoute('/dashboard/global')).toBe(true);
    expect(isGlobalRoute('/dashboard/admin-master')).toBe(true);
    expect(isGlobalRoute('/dashboard/modulos')).toBe(true);
    expect(isGlobalRoute('/dashboard/pessoas')).toBe(true);
    expect(isGlobalRoute('/dashboard/tenants')).toBe(true);
    expect(isGlobalRoute('/dashboard/roles-permissoes')).toBe(true);
    expect(isGlobalRoute('/dashboard/onboarding')).toBe(true);
    expect(isGlobalRoute('/dashboard/rh')).toBe(false);
    expect(isGlobalRoute('/dashboard/empresas')).toBe(false);
  });

  it('rota global só é liberada por este critério para Admin Master', () => {
    expect(isGlobalAdminRoute('/dashboard/global', true)).toBe(true);
    expect(isGlobalAdminRoute('/dashboard/global', false)).toBe(false);
    expect(isGlobalAdminRoute('/dashboard/rh', true)).toBe(false);
  });

  it('reconhece portões de autenticação e onboarding', () => {
    expect(isAuthGatePath('/login')).toBe(true);
    expect(isAuthGatePath('/entrar/candidato')).toBe(true);
    expect(isAuthGatePath('/auth/welcome')).toBe(true);
    expect(isAuthGatePath('/auth/callback')).toBe(true);
    expect(isAuthGatePath('/primeiro-acesso/senha')).toBe(true);
    expect(isAuthGatePath('/selecionar-tenant')).toBe(true);
    expect(isAuthGatePath('/dashboard/rh')).toBe(false);
    expect(isAuthGatePath('/entrada')).toBe(false);
  });
});

describe('access-policy — destino de retorno seguro', () => {
  it('aceita apenas caminhos internos absolutos', () => {
    expect(isSafeInternalPath('/dashboard/rh')).toBe(true);
    expect(isSafeInternalPath('//evil.example')).toBe(false);
    expect(isSafeInternalPath('/\\evil.example')).toBe(false);
    expect(isSafeInternalPath('https://evil.example')).toBe(false);
    expect(isSafeInternalPath('/dashboard\\rh')).toBe(false);
    expect(isSafeInternalPath('dashboard/rh')).toBe(false);
    expect(isSafeInternalPath(undefined)).toBe(false);
  });

  it('extrai o from preservando query e hash', () => {
    const state = {
      from: {
        pathname: '/dashboard/recrutamento/candidatos',
        search: '?status=aberto',
        hash: '#lista',
      },
    };

    expect(resolveReturnPath(state)).toBe(
      '/dashboard/recrutamento/candidatos?status=aberto#lista',
    );
  });

  it('rejeita from que aponte para portão de autenticação ou URL externa', () => {
    expect(resolveReturnPath({ from: { pathname: '/login' } })).toBeNull();
    expect(resolveReturnPath({ from: { pathname: '/auth/welcome' } })).toBeNull();
    expect(
      resolveReturnPath({ from: { pathname: '/selecionar-tenant' } }),
    ).toBeNull();
    expect(resolveReturnPath({ from: { pathname: '//evil.example' } })).toBeNull();
    expect(resolveReturnPath(null)).toBeNull();
  });

  it('preserva o from original em vez de substituí-lo pelo portão atual', () => {
    const current = {
      pathname: '/auth/welcome',
      search: '',
      hash: '',
    };
    const original = { pathname: '/dashboard/rh' };

    expect(carryReturnTo({ from: original }, current)).toEqual({
      from: original,
    });
    expect(carryReturnTo(undefined, current)).toEqual({ from: current });
    expect(carryReturnTo({ from: undefined }, current)).toEqual({
      from: current,
    });
  });
});
