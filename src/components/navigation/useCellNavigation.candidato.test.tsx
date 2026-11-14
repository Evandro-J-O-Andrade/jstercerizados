import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach, beforeAll } from 'vitest';
import type { CellContract } from '@/core/types';
import type { Permission } from '@/types/auth';

/**
 * GATE 2.3 — integração canônica do Candidato à sidebar única.
 *
 * Estes testes provam que:
 * - dentro de `/dashboard/candidato` a sidebar única é alimentada por
 *   `buildCandidatoNavigation` (5 grupos editoriais), e não pelo catálogo
 *   administrativo;
 * - a autorização de cada rota exige TODAS as permissões declaradas;
 * - Admin Master em `/dashboard/admin-master/candidatos` NÃO recebe a navegação
 *   pessoal do candidato;
 * - as demais células preservam o modelo antigo (seções padrão).
 */

const PERMISSOES_CANDIDATO: Permission[] = [
  'candidates.self.read',
  'candidates.self.update',
  'jobs.read',
  'applications.read',
  'candidate_job_alerts.manage',
  'candidate_documents.read',
  'notifications.read',
  'account.read',
  'account.update',
].map((codigo) => ({ id: codigo, name: codigo }) as unknown as Permission);

let permissoesAtivas: Permission[] = PERMISSOES_CANDIDATO;
let ehAdminMaster = false;

vi.mock('@/contexts/AccountContext', () => ({
  AccountProvider: ({ children }: { children: React.ReactNode }) => children,
  useAccount: () => ({
    activePermissions: permissoesAtivas,
    identity: { displayName: 'Candidato', roleLabel: 'Candidato', isAdminMaster: ehAdminMaster },
    userIdentity: { displayName: 'Candidato', roleLabel: 'Candidato' },
    effectiveScopes: ehAdminMaster ? ['global', 'tenant'] : ['tenant'],
    activeTenantId: 'tenant-1',
    availableMemberships: [],
    switchAccount: vi.fn(),
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ isAuthenticated: true, isLoading: false, permissions: permissoesAtivas }),
}));

import { registerAllCells } from '@/core/cells/register-cells';
import { MODULE_PERMISSION_MAP } from '@/core/permissions/modulePermissionMap';
import { useCellNavigation } from './useCellNavigation';
import { ContextualCellSidebar } from './ContextualCellSidebar';
import { getCellSidebarEntries } from './cell-navigation-model';

/** Expõe o snapshot da navegação para as asserções. */
function SondaNavegacao() {
  const snapshot = useCellNavigation();
  return (
    <div>
      <span data-testid="celula-ativa">{snapshot.activeCell?.id ?? 'nenhuma'}</span>
      <span data-testid="home-ativa">{snapshot.activeCell?.homeRoute ?? 'nenhuma'}</span>
      <span data-testid="total-entradas">{String(snapshot.entries.length)}</span>
      <span data-testid="secoes">
        {snapshot.entries.map((entry) => entry.section ?? entry.group).join('|')}
      </span>
    </div>
  );
}

function renderComRota(element: React.ReactNode, pathname: string) {
  return render(<MemoryRouter initialEntries={[pathname]}>{element}</MemoryRouter>);
}

function renderSidebar(pathname: string) {
  return render(
    <MemoryRouter initialEntries={[pathname]}>
      <ContextualCellSidebar isOpen />
    </MemoryRouter>,
  );
}

beforeAll(() => {
  registerAllCells();
});

beforeEach(() => {
  permissoesAtivas = PERMISSOES_CANDIDATO;
  ehAdminMaster = false;
});

describe('Candidato — célula ativa e navegação pessoal', () => {
  it('candidato em /dashboard/candidato recebe a própria célula e os cinco grupos autorizados', () => {
    renderComRota(<SondaNavegacao />, '/dashboard/candidato');

    expect(screen.getByTestId('celula-ativa')).toHaveTextContent('candidato');

    const secoes = screen.getByTestId('secoes').textContent ?? '';
    expect([...new Set(secoes.split('|'))]).toEqual([
      'Visão Geral',
      'Oportunidades',
      'Minha Carreira',
      'Documentos',
      'Minha Conta',
    ]);
  });

  it('rota sem permissão exigida desaparece da sidebar, sem liberar as demais', () => {
    // Sem `notifications.read` a rota de notificações não pode ser oferecida.
    permissoesAtivas = PERMISSOES_CANDIDATO.filter(
      (permission) => permission.name !== 'notifications.read',
    );

    renderSidebar('/dashboard/candidato');

    const navegacao = screen.getByRole('navigation', { name: /Recursos do Candidato/i });
    expect(within(navegacao).queryByText('Notificações')).not.toBeInTheDocument();
    // As demais rotas continuam presentes.
    expect(within(navegacao).getByText('Vagas')).toBeInTheDocument();
    expect(within(navegacao).getByText('Minhas Candidaturas')).toBeInTheDocument();
  });

  it('candidato sem o gate da célula não recebe navegação pessoal', () => {
    permissoesAtivas = PERMISSOES_CANDIDATO.filter(
      (permission) => permission.name !== MODULE_PERMISSION_MAP.candidato,
    );

    renderComRota(<SondaNavegacao />, '/dashboard/candidato');

    expect(screen.getByTestId('celula-ativa')).toHaveTextContent('candidato');
    expect(screen.getByTestId('total-entradas')).toHaveTextContent('0');
  });

  it('a sidebar única renderiza os grupos do candidato sem duplicar navegação', () => {
    renderSidebar('/dashboard/candidato');

    expect(screen.getAllByTestId('check-bouler-contextual-sidebar')).toHaveLength(1);
    const navegacoes = screen.getAllByRole('navigation', { name: /Recursos do Candidato/i });
    expect(navegacoes).toHaveLength(1);

    expect(within(navegacoes[0]).getByText('Visão Geral')).toBeInTheDocument();
    expect(within(navegacoes[0]).getByText('Oportunidades')).toBeInTheDocument();
    expect(within(navegacoes[0]).getByText('Minha Carreira')).toBeInTheDocument();
    // "Documentos" é seção e item: a seção existe e o item também.
    expect(within(navegacoes[0]).getAllByText('Documentos').length).toBeGreaterThanOrEqual(2);
    expect(within(navegacoes[0]).getAllByText('Minha Conta').length).toBeGreaterThanOrEqual(1);
  });
});

describe('Candidato — separação entre gestão administrativa e área pessoal', () => {
  it('Admin Master em /dashboard/admin-master/candidatos NÃO recebe a navegação pessoal', () => {
    ehAdminMaster = true;

    renderComRota(
      <SondaNavegacao />,
      '/dashboard/admin-master/candidatos',
    );

    const secoes = screen.getByTestId('secoes').textContent ?? '';
    expect(secoes).not.toContain('Oportunidades');
    expect(secoes).not.toContain('Minha Carreira');
    // O catálogo administrativo mantém o destino de gestão 360°.
    expect(screen.getByTestId('home-ativa')).toHaveTextContent('/dashboard/admin-master/candidatos');
  });

  it('candidato autenticado não é tratado como Admin Master no destino pessoal', () => {
    ehAdminMaster = false;

    renderComRota(<SondaNavegacao />, '/dashboard/candidato');

    expect(screen.getByTestId('home-ativa')).toHaveTextContent('/dashboard/candidato');
  });
});

describe('Candidato — demais células preservadas', () => {
  it('célula sem seção própria mantém as seções padrão do modelo canônico', () => {
    const grants = new Set(['rh.read']);
    const celula = {
      id: 'rh',
      name: 'RH',
      homeRoute: '/dashboard/rh',
      enabled: true,
      routes: [
        { path: '', label: 'Início', requiredPermissions: [] },
        { path: 'colaboradores', label: 'Colaboradores', requiredPermissions: ['rh.read'] },
      ],
    } as unknown as CellContract;

    const entradas = getCellSidebarEntries(celula, grants);

    expect(entradas.length).toBeGreaterThan(0);
    // Nenhuma entrada declara seção editorial: a sidebar usa o rótulo padrão.
    expect(entradas.every((entry) => entry.section === undefined)).toBe(true);
  });
});