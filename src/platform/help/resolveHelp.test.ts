import { describe, it, expect } from 'vitest';
import { resolveHelpEntry } from './resolveHelp';
import type { HelpEntry, HelpEntryBinding, HelpSessionContext } from './contracts';

const entry: HelpEntry = {
  id: 'e1',
  slug: 'help-empresa-cadastro',
  title: 'Cadastro de Empresa',
  summary: 'Orienta o preenchimento do cadastro de empresa.',
  bodyBlocks: [
    {
      id: 'b1',
      kind: 'text',
      title: 'Finalidade',
      content: 'Use esta página para cadastrar empresas clientes.',
      order: 1,
    },
  ],
  updatedAt: '2024-01-01T00:00:00Z',
  version: 1,
};

const entryLowPriority: HelpEntry = {
  ...entry,
  id: 'e1-low',
  slug: 'help-empresa-cadastro-low',
};

const entryHighPriority: HelpEntry = {
  ...entry,
  id: 'e1-high',
  slug: 'help-empresa-cadastro-high',
};

const baseContext: HelpSessionContext = {
  cellId: 'empresas',
  routePattern: '/dashboard/empresas',
  viewKey: 'list',
  tenantId: 'tenant-1',
  locale: 'pt-BR',
  roleKeys: ['admin'],
  permissionKeys: ['empresas.read', 'empresas.write'],
};

function binding(
  overrides: Partial<HelpEntryBinding> & { target: Partial<HelpTarget> },
): HelpEntryBinding {
  const entryOverride = overrides.entry ?? entry;
  return {
    entry: entryOverride,
    target: { cellId: 'empresas', routePattern: '/dashboard/empresas', ...overrides.target },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: [],
    published: true,
    priority: 0,
    ...overrides,
  };
}

describe('resolveHelpEntry', () => {
  it('resolvida por fieldKey (mais específica)', () => {
    const bindings = [
      binding({ target: { fieldKey: 'cnpj' } }),
      binding({ target: { cellId: 'empresas' } }),
    ];
    const ctx = { ...baseContext, fieldKey: 'cnpj' };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1');
  });

  it('actionKey vence formKey e routePattern', () => {
    const bindings = [
      binding({ target: { routePattern: '/dashboard/empresas' } }),
      binding({ target: { formKey: 'cadastro-empresa' } }),
      binding({ target: { actionKey: 'save' } }),
    ];
    const ctx = {
      ...baseContext,
      formKey: 'cadastro-empresa',
      actionKey: 'save',
    };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1');
  });

  it('formKey vence routePattern e cellId', () => {
    const bindings = [
      binding({ target: { cellId: 'empresas' } }),
      binding({ target: { routePattern: '/dashboard/empresas' } }),
      binding({ target: { formKey: 'cadastro-empresa' } }),
    ];
    const ctx = { ...baseContext, formKey: 'cadastro-empresa' };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1');
  });

  it('routePattern vence cellId', () => {
    const bindings = [
      binding({ target: { cellId: 'empresas' } }),
      binding({ target: { routePattern: '/dashboard/empresas' } }),
    ];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1');
  });

  it('cellId vence sem correspondência', () => {
    const bindings = [
      binding({ target: { cellId: 'outra-celula' } }),
      binding({ target: { cellId: 'empresas' } }),
    ];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1');
  });

  it('retorna null quando nenhuma binding corresponde', () => {
    const bindings = [binding({ target: { cellId: 'outra-celula' } })];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).toBeNull();
  });

  it('retorna null quando entry não está publicada', () => {
    const bindings = [binding({ published: false })];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).toBeNull();
  });

  it('fail-closed: sem permissão exigida retorna null', () => {
    const bindings = [
      binding({ requiredPermissionKeys: ['empresas.delete'] }),
    ];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).toBeNull();
  });

  it('permissão exigida satisfeita retorna entry', () => {
    const bindings = [
      binding({ requiredPermissionKeys: ['empresas.write'] }),
    ];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
  });

  it('tenant override: binding de outro tenant não corresponde', () => {
    const bindings = [
      binding({
        scope: 'tenant',
        tenantId: 'tenant-outro',
        target: { cellId: 'empresas' },
      }),
    ];
    const ctx = { ...baseContext, tenantId: 'tenant-1' };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).toBeNull();
  });

  it('tenant override: binding do tenant atual corresponde', () => {
    const bindings = [
      binding({
        scope: 'tenant',
        tenantId: 'tenant-1',
        target: { cellId: 'empresas' },
      }),
    ];
    const ctx = { ...baseContext, tenantId: 'tenant-1' };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
  });

  it('locale diferente não corresponde', () => {
    const bindings = [binding({ locale: 'en-US' })];
    const ctx = { ...baseContext, locale: 'pt-BR' };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).toBeNull();
  });

  it('mudança de contexto não mistura resultado anterior', () => {
    const bindings = [
      binding({
        scope: 'tenant',
        tenantId: 'tenant-1',
        target: { cellId: 'empresas' },
      }),
    ];
    const ctxA = { ...baseContext, tenantId: 'tenant-1' };
    const ctxB = { ...baseContext, tenantId: 'tenant-2' };
    const r1 = resolveHelpEntry(bindings, ctxA);
    const r2 = resolveHelpEntry(bindings, ctxB);
    expect(r1).not.toBeNull();
    expect(r2).toBeNull();
  });

  it('empate de score desempata por priority maior', () => {
    const bindings = [
      binding({ target: { cellId: 'empresas' }, priority: 1, entry: entryLowPriority }),
      binding({ target: { cellId: 'empresas' }, priority: 10, entry: entryHighPriority }),
    ];
    const ctx = { ...baseContext };
    const result = resolveHelpEntry(bindings, ctx);
    expect(result).not.toBeNull();
    expect(result!.id).toBe('e1-high');
  });
});
