import { SupabaseRepository } from './supabase.repository';
import type {
  EmployeeDocument,
  EmployeeDocumentCreateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';

type DocumentRow = Database['public']['Tables']['employee_documents']['Row'];

export interface DocumentsPageResult {
  data: EmployeeDocument[];
  count: number;
  error: Error | null;
}

/** Extrai o nome legível do arquivo a partir da URL de storage. */
function fileNameFromUrl(url: string): string {
  if (!url) return '';
  const clean = url.split('?')[0].split('#')[0];
  const segments = clean.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export class DocumentsRepository extends SupabaseRepository {
  /**
   * Mapeia a linha real de `employee_documents` (id, employee_id,
   * document_type, file_url, issue_date, expiry_date) para o domínio.
   *
   * `document_name`, `is_verified` e `notes` não são colunas: o nome é derivado
   * da URL e a verificação é sempre `false` até que a coluna exista. Isso
   * evita exibir "documento verificado" sem lastro no banco.
   */
  private mapRow(row: DocumentRow): EmployeeDocument {
    const fileUrl = row.file_url ?? '';
    return {
      id: row.id,
      employee_id: row.employee_id,
      document_type: row.document_type,
      document_name: fileNameFromUrl(fileUrl),
      document_url: fileUrl,
      issue_date: row.issue_date,
      expiry_date: row.expiry_date,
      is_verified: false,
      notes: null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  async findByEmployee(employeeId: string): Promise<EmployeeDocument[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_documents')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => this.mapRow(row as DocumentRow));
  }

  async findPage(
    tenantId: string,
    filters?: { employeeId?: string; documentType?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<DocumentsPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('employee_documents')
        .select(
          `
          *,
          employee:employees!inner(tenant_id)
        `,
          { count: 'exact' },
        )
        .eq('employee.tenant_id', tenantId)
        .order('created_at', { ascending: false });

      if (filters?.employeeId) {
        query = query.eq('employee_id', filters.employeeId);
      }
      if (filters?.documentType) {
        query = query.eq('document_type', filters.documentType);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as DocumentRow)),
        count: count ?? 0,
        error: null,
      };
    } catch (error) {
      return {
        data: [],
        count: 0,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  async findById(id: string): Promise<EmployeeDocument | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_documents')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as DocumentRow) : null;
  }

  /**
   * Cria documento.
   *
   * Colunas reais de `employee_documents`: id, employee_id, document_type,
   * file_url, issue_date, expiry_date. Os campos `document_name`,
   * `is_verified` e `notes` NÃO existem no banco remoto e eram enviados aqui,
   * o que derrubava o insert (PGRST204). O nome legível e o selo de
   * verificação passam a ser derivados na leitura (ver `mapRow`), não gravados.
   */
  async create(input: EmployeeDocumentCreateInput): Promise<EmployeeDocument | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_documents')
      .insert({
        employee_id: input.employee_id,
        document_type: input.document_type,
        file_url: input.document_url,
        issue_date: input.issue_date ?? null,
        expiry_date: input.expiry_date ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as DocumentRow) : null;
  }

  async update(
    id: string,
    input: Partial<EmployeeDocumentCreateInput>,
  ): Promise<EmployeeDocument | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.document_type !== undefined) payload.document_type = input.document_type;
    if (input.document_url !== undefined) payload.file_url = input.document_url;
    if (input.issue_date !== undefined) payload.issue_date = input.issue_date;
    if (input.expiry_date !== undefined) payload.expiry_date = input.expiry_date;

    if (Object.keys(payload).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await this.supabase
      .from('employee_documents')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as DocumentRow) : null;
  }

  async remove(id: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('employee_documents')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

export const documentsRepository = new DocumentsRepository();