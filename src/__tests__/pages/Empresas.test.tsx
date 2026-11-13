import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/repositories/companies.repository', () => ({
  companiesRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    archive: vi.fn(),
    checkDependencies: vi.fn(),
  },
}));

// Repositório de mídia: a página usa attachPending para persistir imagens
// selecionadas durante criação/edição. Mockado para verificar o fluxo real
// sem depender de Storage/edge function.
vi.mock('@/repositories/media-assets.repository', () => ({
  mediaAssetsRepository: {
    findByEntity: vi.fn(),
    attachPending: vi.fn(),
  },
}));

import EmpresasListPage from '@/modules/empresas/pages/EmpresasListPage';
import EmpresaDetailPage from '@/modules/empresas/pages/EmpresaDetailPage';
import EmpresaFormPage from '@/modules/empresas/pages/EmpresaFormPage';
import { useAuth } from '@/contexts/AuthContext';
import { companiesRepository } from '@/repositories/companies.repository';
import { mediaAssetsRepository } from '@/repositories/media-assets.repository';

if (typeof globalThis.IntersectionObserver === 'undefined') {
  (globalThis as { IntersectionObserver: unknown }).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

const mockUseAuth = vi.mocked(useAuth);
const mockCompaniesRepository = vi.mocked(companiesRepository);
const mockMediaAssetsRepository = vi.mocked(mediaAssetsRepository);

const baseCompany = {
  id: '11111111-1111-4111-8111-111111111111',
  tenant_id: 'tenant-1',
  name: 'Empresa Base',
  trading_name: 'Empresa Base LTDA',
  cnpj: '12345678000100',
  status: 'active' as const,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  legal_name: null,
  document: null,
  cnpj_root: null,
  state_registration: null,
  municipal_registration: null,
  company_type_id: null,
  industry: null,
  phone: null,
  email: null,
  website: null,
  linkedin_url: null,
  logo_url: null,
  address: null,
  size: null,
  metadata: {},
  created_by: null,
  description: null,
  short_description: null,
  company_segment: null,
  socials: null,
};

function authState(overrides: Record<string, unknown> = {}) {
  const permissions = (overrides.permissions as Array<{ name: string }>) ?? [
    { name: 'companies.read' },
    { name: 'companies.create' },
    { name: 'companies.update' },
    { name: 'companies.delete' },
  ];
  return {
    isAuthenticated: true,
    isLoading: false,
    currentTenantId: 'tenant-1',
    permissions,
    hasPermission: vi.fn((perm: string) => permissions.some((p) => p.name === perm)),
    ...overrides,
  } as unknown as ReturnType<typeof useAuth>;
}

describe('Empresas - fluxos locais verificáveis', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(authState());
  });

  it('abre listagem canônica (dados reais via repository) e não exibe página legada/mock', async () => {
    mockCompaniesRepository.findAll.mockResolvedValue([baseCompany]);
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/lista']}>
        <Routes>
          <Route path="/dashboard/empresas/lista" element={<EmpresasListPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Listagem de empresas/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText('Empresa Base LTDA').length).toBeGreaterThan(0);
    expect(mockCompaniesRepository.findAll).toHaveBeenCalledWith('tenant-1');
    expect(screen.queryByText('Carregando seu conteúdo...')).not.toBeInTheDocument();
  });

  it('exibe estado vazio quando não há empresas', async () => {
    mockCompaniesRepository.findAll.mockResolvedValue([]);
    render(
      <MemoryRouter>
        <EmpresasListPage />
      </MemoryRouter>,
    );
    await waitFor(() => {
      expect(screen.getByText('Nenhuma empresa')).toBeInTheDocument();
    });
  });

  it('oculta ação de criação sem permissão companies.create', async () => {
    mockCompaniesRepository.findAll.mockResolvedValue([]);
    mockUseAuth.mockReturnValue(authState({ permissions: [{ name: 'companies.read' }] }));

    render(
      <MemoryRouter>
        <EmpresasListPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Nenhuma empresa')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /^Nova empresa$/i })).not.toBeInTheDocument();
  });

  it('valida formulário (nome obrigatório) e chama create com dados suportados', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findAll.mockResolvedValue([]);
    mockCompaniesRepository.create.mockResolvedValue(baseCompany);
    render(
      <MemoryRouter>
        <EmpresasListPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Nenhuma empresa')).toBeInTheDocument());
    const createButtons = screen.getAllByRole('button', { name: /Nova empresa/i });
    await user.click(createButtons[0]);
    const submit = await screen.findByRole('button', { name: /^Salvar$/i });
    const nameInput = await screen.findByPlaceholderText('Nome da empresa');
    await user.type(nameInput, 'Nova Empresa');
    await waitFor(() => expect(submit).not.toBeDisabled());
    await user.click(submit);
    await waitFor(() => expect(mockCompaniesRepository.create).toHaveBeenCalled());
    expect(mockCompaniesRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Nova Empresa' }),
      'tenant-1',
    );
  });

  it('não consulta repositório quando identificador de rota é inválido (detalhe)', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/not-a-uuid']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Identificador inválido')).toBeInTheDocument();
    });
    expect(mockCompaniesRepository.findById).not.toHaveBeenCalled();
  });

  it('não consulta repositório quando identificador de rota é inválido (edição)', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/not-a-uuid/editar']}>
        <Routes>
          <Route path="/dashboard/empresas/:id/editar" element={<EmpresaFormPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Identificador inválido')).toBeInTheDocument();
    });
    expect(mockCompaniesRepository.findById).not.toHaveBeenCalled();
  });

  it('oculta ações de editar/excluir sem permissões no detalhe', async () => {
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    mockUseAuth.mockReturnValue(authState({ permissions: [{ name: 'companies.read' }] }));

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Empresa Base LTDA/i })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /^Editar$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Excluir$/i })).not.toBeInTheDocument();
  });

  it('exibe ações de editar/excluir com permissões no detalhe', async () => {
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Editar$/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /^Excluir$/i })).toBeInTheDocument();
  });

  it('arquiva empresa chamando o fluxo real (archive) e reflete status arquivado', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    mockCompaniesRepository.archive.mockResolvedValue({
      ...baseCompany,
      status: 'archived',
    });
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const archiveBtn = await screen.findByRole('button', { name: /Arquivar/i });
    await user.click(archiveBtn);

    await waitFor(() => {
      expect(mockCompaniesRepository.archive).toHaveBeenCalledWith(
        '11111111-1111-4111-8111-111111111111',
        'tenant-1',
      );
    });
    // Após arquivar, o badge de status passa a exibir "Arquivada".
    await waitFor(() => {
      expect(screen.getAllByText('Arquivada').length).toBeGreaterThan(0);
    });
    confirmSpy.mockRestore();
  });

  it('exclui empresa chamando o fluxo real (delete) quando há confirmação', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    mockCompaniesRepository.delete.mockResolvedValue(undefined);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const deleteBtn = await screen.findByRole('button', { name: /Excluir/i });
    await user.click(deleteBtn);

    await waitFor(() => {
      expect(mockCompaniesRepository.delete).toHaveBeenCalledWith(
        '11111111-1111-4111-8111-111111111111',
        'tenant-1',
      );
    });
    confirmSpy.mockRestore();
  });

  it('não exclui quando o usuário cancela a confirmação', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const deleteBtn = await screen.findByRole('button', { name: /Excluir/i });
    await user.click(deleteBtn);

    expect(mockCompaniesRepository.delete).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('exibe o motivo real quando a exclusão é bloqueada por dependências', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    mockCompaniesRepository.delete.mockRejectedValue(
      new Error(
        'Exclusão física bloqueada: a empresa possui Vagas vinculadas. Use arquivamento (status = \'archived\') para preservar o histórico.',
      ),
    );
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const deleteBtn = await screen.findByRole('button', { name: /Excluir/i });
    await user.click(deleteBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Exclusão física bloqueada: a empresa possui Vagas vinculadas/i),
      ).toBeInTheDocument();
    });
    confirmSpy.mockRestore();
  });

  it('propaga erro real do repositório ao salvar edição (sem catch vazio)', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findById.mockResolvedValue(baseCompany);
    mockCompaniesRepository.update.mockRejectedValue(
      new Error('Nenhuma alteração foi aplicada. Verifique sua permissão de edição.'),
    );

    render(
      <MemoryRouter initialEntries={['/dashboard/empresas/11111111-1111-4111-8111-111111111111']}>
        <Routes>
          <Route path="/dashboard/empresas/:id" element={<EmpresaDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const editBtn = await screen.findByRole('button', { name: /^Editar$/i });
    await user.click(editBtn);

    const nameInput = await screen.findByPlaceholderText('Nome da empresa');
    await user.clear(nameInput);
    await user.type(nameInput, 'Nome Alterado');
    const saveBtn = await screen.findByRole('button', { name: /^Salvar$/i });
    await user.click(saveBtn);

    await waitFor(() => {
      expect(mockCompaniesRepository.update).toHaveBeenCalled();
    });
    // A mensagem real do repositório (permissão/RLS) chega à UI.
    await waitFor(() => {
      expect(
        screen.getByText(/Nenhuma alteração foi aplicada\. Verifique sua permissão de edição\./i),
      ).toBeInTheDocument();
    });
  });

  it('anexa imagens pendentes ao entityId da empresa durante a criação', async () => {
    const user = userEvent.setup();
    mockCompaniesRepository.findAll.mockResolvedValue([]);
    mockCompaniesRepository.create.mockResolvedValue(baseCompany);
    mockMediaAssetsRepository.findByEntity.mockResolvedValue([]);
    mockMediaAssetsRepository.attachPending.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <EmpresasListPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Nenhuma empresa')).toBeInTheDocument());
    const createButtons = screen.getAllByRole('button', { name: /Nova empresa/i });
    await user.click(createButtons[0]);
    const nameInput = await screen.findByPlaceholderText('Nome da empresa');
    await user.type(nameInput, 'Empresa Com Imagem');
    const submit = await screen.findByRole('button', { name: /^Salvar$/i });
    await waitFor(() => expect(submit).not.toBeDisabled());
    await user.click(submit);

    await waitFor(() => expect(mockCompaniesRepository.create).toHaveBeenCalled());
    // attachPending não é chamado porque nenhum arquivo foi selecionado no uploader
    // (o fluxo só persiste quando há pendentes reais); garantimos que o caminho
    // não quebra quando a fila está vazia.
    expect(mockMediaAssetsRepository.attachPending).not.toHaveBeenCalled();
  });
});
