import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CompaniesRepository } from './companies.repository';
import { MediaAssetsRepository } from './media-assets.repository';
import type { CompanyCreateInput, CompanyUpdateInput } from '@/types/domain/company';
import type { PendingMediaAsset } from '@/components/media/MediaUploader.types';

type QueryResult = { data: unknown; error: { message: string } | null; count?: number | null };

type SupabaseClientArg = ConstructorParameters<typeof CompaniesRepository>[0];

/** Converte um dublê de teste no tipo esperado pelo construtor, sem usar `any`. */
function asSupabase(value: unknown): SupabaseClientArg {
  return value as SupabaseClientArg;
}

interface MockBuilder {
  (): MockBuilder;
  [key: string]: unknown;
}

function createThenable(returnValue: QueryResult) {
  const builder = (() => builder) as MockBuilder;
  builder.select = vi.fn(() => builder);
  builder.eq = vi.fn(() => builder);
  builder.neq = vi.fn(() => builder);
  builder.or = vi.fn(() => builder);
  builder.in = vi.fn(() => builder);
  builder.is = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.limit = vi.fn(() => builder);
  builder.ilike = vi.fn(() => builder);
  builder.insert = vi.fn(() => builder);
  builder.update = vi.fn(() => builder);
  builder.delete = vi.fn(() => builder);
  builder.single = vi.fn(() => Promise.resolve(returnValue));
  builder.maybeSingle = vi.fn(() => Promise.resolve(returnValue));
  builder.then = (resolve: (value: QueryResult) => void) => resolve(returnValue);
  return builder;
}

function companyRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'comp-1',
    tenant_id: 'tenant-1',
    name: 'Empresa Teste',
    legal_name: 'Empresa Teste LTDA',
    document: null,
    status: 'active',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    trading_name: 'Empresa Teste',
    cnpj: '00.000.000/0001-00',
    cnpj_root: '00000000',
    state_registration: null,
    municipal_registration: null,
    company_type_id: null,
    industry: 'tecnologia',
    phone: '(11) 99999-9999',
    email: 'contato@teste.com',
    website: 'https://teste.com',
    linkedin_url: null,
    logo_url: null,
    address: { street: 'Rua A', city: 'São Paulo', state: 'SP', zip: '01000-000' },
    size: 'small',
    metadata: {},
    created_by: 'user-1',
    description: 'Descrição da empresa',
    short_description: 'Resumo',
    company_segment: null,
    socials: null,
    ...overrides,
  };
}

describe('CompaniesRepository', () => {
  let repository: CompaniesRepository;
  let mockFrom: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFrom = vi.fn(() => createThenable({ data: null, error: null }));
    repository = new CompaniesRepository(asSupabase({ from: mockFrom }));
  });

  describe('findAll', () => {
    it('retorna empresas do tenant ordenadas por created_at desc', async () => {
      const rows = [
        companyRow({ id: 'comp-1', name: 'Empresa A' }),
        companyRow({ id: 'comp-2', name: 'Empresa B' }),
      ];
      mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

      const result = await repository.findAll('tenant-1');

      expect(mockFrom).toHaveBeenCalledWith('companies');
      const query = mockFrom.mock.results[0].value;
      expect(query.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Empresa A');
    });

    it('filtra por status quando fornecido', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: [], error: null }));

      await repository.findAll('tenant-1', { status: 'active' });

      const query = mockFrom.mock.results[0].value;
      expect(query.eq).toHaveBeenCalledWith('status', 'active');
    });

    it('filtra por search quando fornecido', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: [], error: null }));

      await repository.findAll('tenant-1', { search: 'teste' });

      const query = mockFrom.mock.results[0].value;
      expect(query.or).toHaveBeenCalledWith('name.ilike.%teste%,trading_name.ilike.%teste%,cnpj.ilike.%teste%');
    });

    it('propaga erro do banco', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: { message: 'db down' } }));

      await expect(repository.findAll('tenant-1')).rejects.toThrow('db down');
    });

    it('retorna array vazio sem cliente supabase', async () => {
      const repo = new CompaniesRepository(asSupabase(null));
      await expect(repo.findAll('tenant-1')).resolves.toEqual([]);
    });
  });

  describe('findById', () => {
    it('busca empresa por id e tenant', async () => {
      const row = companyRow({ id: 'comp-1' });
      mockFrom.mockReturnValueOnce(createThenable({ data: row, error: null }));

      const result = await repository.findById('comp-1', 'tenant-1');

      expect(mockFrom).toHaveBeenCalledWith('companies');
      const query = mockFrom.mock.results[0].value;
      expect(query.eq).toHaveBeenCalledWith('id', 'comp-1');
      expect(query.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(query.maybeSingle).toHaveBeenCalled();
      expect(result?.id).toBe('comp-1');
    });

    it('retorna null quando não encontrada', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

      const result = await repository.findById('inexistente', 'tenant-1');
      expect(result).toBeNull();
    });

    it('propaga erro do banco', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: { message: 'db down' } }));

      await expect(repository.findById('comp-1', 'tenant-1')).rejects.toThrow('db down');
    });
  });

  describe('create', () => {
    it('insere empresa e cria vínculo company_relationships', async () => {
      const created = companyRow({ id: 'new-comp' });
      const relType = { id: 'rel-type-1' };
      
      // Primeira chamada: insert na companies
      // Segunda chamada: select company_relationship_types
      // Terceira chamada: insert company_relationships
      mockFrom
        .mockReturnValueOnce(createThenable({ data: created, error: null })) // insert company
        .mockReturnValueOnce(createThenable({ data: relType, error: null })) // find rel type
        .mockReturnValueOnce(createThenable({ data: null, error: null })); // insert relationship

      const input: CompanyCreateInput = {
        name: 'Nova Empresa',
        trading_name: 'Nova',
        legal_name: 'Nova LTDA',
        cnpj: '11.111.111/0001-11',
        status: 'active',
        industry: 'tech',
      };

      const result = await repository.create(input, 'tenant-1');

      expect(mockFrom).toHaveBeenCalledTimes(3);
      expect(result.id).toBe('new-comp');
    });

    it('reverte empresa se vínculo falhar', async () => {
      const created = companyRow({ id: 'new-comp' });
      const relType = { id: 'rel-type-1' };
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: created, error: null }))
        .mockReturnValueOnce(createThenable({ data: relType, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: { message: 'relationship failed' } }))
        .mockReturnValueOnce(createThenable({ data: null, error: null })); // rollback delete

      const input: CompanyCreateInput = { name: 'Nova', status: 'active' };

      await expect(repository.create(input, 'tenant-1')).rejects.toThrow('não foi possível criar o vínculo');
    });

    it('propaga erro do banco no insert', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: { message: 'insert failed' } }));

      await expect(
        repository.create({ name: 'X', status: 'active' }, 'tenant-1'),
      ).rejects.toThrow('insert failed');
    });

    it('lança quando supabase não está configurado', async () => {
      const repo = new CompaniesRepository(asSupabase(null));
      await expect(
        repo.create({ name: 'X', status: 'active' }, 'tenant-1'),
      ).rejects.toThrow('Supabase não configurado');
    });
  });

  describe('update', () => {
    it('atualiza empresa pelo tenant e id', async () => {
      const existing = companyRow({ id: 'comp-1', name: 'Antiga' });
      const updated = companyRow({ id: 'comp-1', name: 'Nova' });
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null })) // findById check
        .mockReturnValueOnce(createThenable({ data: updated, error: null })); // update

      const input: CompanyUpdateInput = { name: 'Nova' };
      const result = await repository.update('comp-1', 'tenant-1', input);

      expect(mockFrom).toHaveBeenCalledTimes(2);
      const updateQuery = mockFrom.mock.results[1].value;
      expect(updateQuery.update).toHaveBeenCalledWith({ name: 'Nova' });
      expect(updateQuery.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(updateQuery.eq).toHaveBeenCalledWith('id', 'comp-1');
      expect(result.name).toBe('Nova');
    });

    it('lança erro se empresa não encontrada para o tenant', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

      await expect(
        repository.update('comp-1', 'tenant-1', { name: 'Nova' }),
      ).rejects.toThrow('Empresa não encontrada para o tenant selecionado.');
    });

    it('lança erro explícito quando 0 linhas afetadas (data é null)', async () => {
      const existing = companyRow({ id: 'comp-1' });
      // findById succeeds, but update returns null data (simulating RLS/permission blocking)
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: null }));

      await expect(
        repository.update('comp-1', 'tenant-1', { name: 'Nova' }),
      ).rejects.toThrow('Nenhuma alteração foi aplicada. Verifique sua permissão de edição.');
    });

    it('propaga erro do banco', async () => {
      const existing = companyRow({ id: 'comp-1' });
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: { message: 'update failed' } }));

      await expect(
        repository.update('comp-1', 'tenant-1', { name: 'X' }),
      ).rejects.toThrow('update failed');
    });

    it('retorna empresa atual sem alterar se payload vazio', async () => {
      const existing = companyRow({ id: 'comp-1' });
      // Primeira chamada: findById check (linha 272-277)
      // Segunda chamada: findById novamente quando payload vazio (linha 303)
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: existing, error: null }));

      const result = await repository.update('comp-1', 'tenant-1', {});
      expect(result?.id).toBe('comp-1');
      // Deve chamar from duas vezes (check + findById), não deve chamar update
      expect(mockFrom).toHaveBeenCalledTimes(2);
    });
  });

  describe('archive', () => {
    it('arquiva empresa alterando status para archived', async () => {
      const existing = companyRow({ id: 'comp-1', status: 'active' });
      const archived = companyRow({ id: 'comp-1', status: 'archived' });
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: archived, error: null }));

      const result = await repository.archive('comp-1', 'tenant-1');

      expect(mockFrom).toHaveBeenCalledTimes(2);
      const updateQuery = mockFrom.mock.results[1].value;
      expect(updateQuery.update).toHaveBeenCalledWith({ status: 'archived' });
      expect(updateQuery.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(updateQuery.eq).toHaveBeenCalledWith('id', 'comp-1');
      expect(result.status).toBe('archived');
    });

    it('lança erro se empresa não encontrada', async () => {
      mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

      await expect(repository.archive('comp-1', 'tenant-1')).rejects.toThrow(
        'Empresa não encontrada para o tenant selecionado.',
      );
    });

    it('lança erro explícito quando 0 linhas afetadas ao arquivar', async () => {
      const existing = companyRow({ id: 'comp-1' });
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: null }));

      await expect(repository.archive('comp-1', 'tenant-1')).rejects.toThrow(
        'Nenhuma alteração foi aplicada ao arquivar. Verifique sua permissão.',
      );
    });
  });

  describe('checkDependencies', () => {
    it('retorna array vazio quando não há dependências', async () => {
      // Mock para cada verificação de dependência retornar vazio
      mockFrom
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // jobs
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // contracts
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // job_applications
        .mockReturnValueOnce(createThenable({ data: [], error: null })); // company_documents

      const deps = await repository.checkDependencies('comp-1', 'tenant-1');
      expect(deps).toEqual([]);
    });

    it('detecta vagas vinculadas', async () => {
      mockFrom
        .mockReturnValueOnce(createThenable({ data: [{ id: 'job-1' }], error: null })) // jobs
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // contracts
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // job_applications
        .mockReturnValueOnce(createThenable({ data: [], error: null })); // company_documents

      const deps = await repository.checkDependencies('comp-1', 'tenant-1');
      expect(deps).toContain('Vagas vinculadas');
    });

    it('detecta contratos vinculados', async () => {
      mockFrom
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // jobs
        .mockReturnValueOnce(createThenable({ data: [{ id: 'contract-1' }], error: null })) // contracts
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // job_applications
        .mockReturnValueOnce(createThenable({ data: [], error: null })); // company_documents

      const deps = await repository.checkDependencies('comp-1', 'tenant-1');
      expect(deps).toContain('Contratos vinculados');
    });

    it('detecta múltiplas dependências', async () => {
      mockFrom
        .mockReturnValueOnce(createThenable({ data: [{ id: 'job-1' }], error: null }))
        .mockReturnValueOnce(createThenable({ data: [{ id: 'contract-1' }], error: null }))
        .mockReturnValueOnce(createThenable({ data: [{ id: 'app-1' }], error: null }))
        .mockReturnValueOnce(createThenable({ data: [{ id: 'doc-1' }], error: null }));

      const deps = await repository.checkDependencies('comp-1', 'tenant-1');
      expect(deps).toHaveLength(4);
      expect(deps).toContain('Vagas vinculadas');
      expect(deps).toContain('Contratos vinculados');
      expect(deps).toContain('Candidaturas vinculadas');
      expect(deps).toContain('Documentos vinculados');
    });
  });

  describe('delete', () => {
    it('recusa exclusão física quando há dependências', async () => {
      const existing = companyRow({ id: 'comp-1' });
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null })) // findById
        .mockReturnValueOnce(createThenable({ data: [{ id: 'job-1' }], error: null })) // checkDependencies - jobs
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // contracts
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // job_applications
        .mockReturnValueOnce(createThenable({ data: [], error: null })); // company_documents

      await expect(repository.delete('comp-1', 'tenant-1')).rejects.toThrow(
        'Exclusão física bloqueada: a empresa possui Vagas vinculadas.',
      );
    });

    it('exclui empresa quando não há dependências', async () => {
      const existing = companyRow({ id: 'comp-1' });
      const relType = { id: 'rel-type-1' };
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null })) // findById
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // jobs
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // contracts
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // job_applications
        .mockReturnValueOnce(createThenable({ data: [], error: null })) // company_documents
        .mockReturnValueOnce(createThenable({ data: relType, error: null })) // company_relationship_types
        .mockReturnValueOnce(createThenable({ data: null, error: null })) // delete company_relationships
        .mockReturnValueOnce(createThenable({ data: [{ id: 'comp-1' }], error: null, count: 1 })); // delete companies with select

      await expect(repository.delete('comp-1', 'tenant-1')).resolves.toBeUndefined();

      const deleteCompanyQuery = mockFrom.mock.results[7].value;
      expect(deleteCompanyQuery.delete).toHaveBeenCalled();
      expect(deleteCompanyQuery.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(deleteCompanyQuery.eq).toHaveBeenCalledWith('id', 'comp-1');
      expect(deleteCompanyQuery.select).toHaveBeenCalledWith('id');
    });

    it('lança erro se 0 linhas afetadas na exclusão da empresa', async () => {
      const existing = companyRow({ id: 'comp-1' });
      const relType = { id: 'rel-type-1' };
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: relType, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null, count: 0 })); // 0 rows affected

      await expect(repository.delete('comp-1', 'tenant-1')).rejects.toThrow(
        'Nenhuma empresa foi removida. Verifique se a empresa existe e suas permissões.',
      );
    });

    it('inclui filtro tenant_id ao deletar company_relationships', async () => {
      const existing = companyRow({ id: 'comp-1' });
      const relType = { id: 'rel-type-1' };
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: relType, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: null }))
        .mockReturnValueOnce(createThenable({ data: [{ id: 'comp-1' }], error: null, count: 1 }));

      await repository.delete('comp-1', 'tenant-1');

      const deleteRelQuery = mockFrom.mock.results[6].value;
      expect(deleteRelQuery.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
      expect(deleteRelQuery.eq).toHaveBeenCalledWith('company_id', 'comp-1');
    });

    it('propaga erro do banco ao deletar empresa', async () => {
      const existing = companyRow({ id: 'comp-1' });
      const relType = { id: 'rel-type-1' };
      
      mockFrom
        .mockReturnValueOnce(createThenable({ data: existing, error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: [], error: null }))
        .mockReturnValueOnce(createThenable({ data: relType, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: null }))
        .mockReturnValueOnce(createThenable({ data: null, error: { message: 'delete failed' } }));

      await expect(repository.delete('comp-1', 'tenant-1')).rejects.toThrow('delete failed');
    });
  });

  /**
   * Fluxo de imagens pendentes: a UI (cadastro/edição) seleciona arquivos antes de
   * a empresa existir e chama `mediaAssetsRepository.attachPending(tenant, 'company',
   * entityId, pending)` depois de obter o id. Estes testes garantem que o repositório
   * faz upload real via edge function `media-upload` e registra no `media_assets`.
   */
  describe('attachPending (imagens pendentes)', () => {
    function buildPending(file: File): PendingMediaAsset {
      return { file, purpose: 'logo', previewUrl: 'blob:preview' };
    }

    function mockMediaClient() {
      const invoke = vi.fn();
      const mediaFrom = vi.fn(() => createThenable({ data: null, error: null }));
      const supabase = { functions: { invoke }, from: mediaFrom };
      const repository = new MediaAssetsRepository(asSupabase(supabase));
      return { repository, invoke, mediaFrom };
    }

    it('anexa imagem pendente ao entityId da empresa via edge function media-upload', async () => {
      const { repository, invoke } = mockMediaClient();
      const file = new File(['conteudo'], 'logo.png', { type: 'image/png' });
      invoke.mockResolvedValueOnce({
        data: { success: true, asset: mediaAssetRow({ id: 'asset-1' }) },
        error: null,
      });

      const result = await repository.attachPending('tenant-1', 'company', 'comp-1', [
        buildPending(file),
      ]);

      expect(invoke).toHaveBeenCalledWith(
        'media-upload',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(FormData),
        }),
      );
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('asset-1');
    });

    it('repassa tenant_id, entity_type, entity_id e purpose no FormData', async () => {
      const { repository, invoke } = mockMediaClient();
      let captured: FormData | null = null;
      invoke.mockImplementationOnce((_fn: string, opts: { body: FormData }) => {
        captured = opts.body;
        return Promise.resolve({
          data: { success: true, asset: mediaAssetRow({ id: 'asset-1' }) },
          error: null,
        });
      });

      const file = new File(['x'], 'logo.png', { type: 'image/png' });
      await repository.attachPending('tenant-1', 'company', 'comp-1', [buildPending(file)]);

      expect(captured).toBeInstanceOf(FormData);
      expect(captured?.get('tenant_id')).toBe('tenant-1');
      expect(captured?.get('entity_type')).toBe('company');
      expect(captured?.get('entity_id')).toBe('comp-1');
      expect(captured?.get('purpose')).toBe('logo');
    });

    it('não chama a edge function quando não há imagens pendentes', async () => {
      const { repository, invoke } = mockMediaClient();

      const result = await repository.attachPending('tenant-1', 'company', 'comp-1', []);

      expect(invoke).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('propaga erro real da edge function (para a UI explicar a falha)', async () => {
      const { repository, invoke } = mockMediaClient();
      invoke.mockResolvedValueOnce({
        data: null,
        error: { message: 'PERMISSION_DENIED' },
      });

      await expect(
        repository.attachPending('tenant-1', 'company', 'comp-1', [
          buildPending(new File(['x'], 'logo.png', { type: 'image/png' })),
        ]),
      ).rejects.toThrow(/PERMISSION_DENIED/);
    });
  });
});

/** Linha de `media_assets` no shape devolvido pela edge function / tabela. */
function mediaAssetRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'asset-1',
    bucket_id: 'company-media',
    storage_path: 'company/comp-1/logo/abc.png',
    file_url: 'https://cdn.exemplo/abc.png',
    file_name: 'logo.png',
    mime_type: 'image/png',
    width: null,
    height: null,
    is_primary: true,
    sort_order: 0,
    alt_text: null,
    created_at: '2024-01-01T00:00:00Z',
    metadata: { purpose: 'logo' },
    ...overrides,
  };
}