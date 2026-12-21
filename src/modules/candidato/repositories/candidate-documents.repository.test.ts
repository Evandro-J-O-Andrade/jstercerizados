import { describe, expect, it, vi } from 'vitest';
import { CandidateDocumentsRepository } from './candidate-documents.repository';

function createBuilder(result: { data: unknown; error: unknown }) {
  const builder: Record<string, any> = {};
  for (const method of [
    'select',
    'eq',
    'order',
    'insert',
    'update',
    'delete',
  ]) {
    builder[method] = vi.fn(() => builder);
  }
  builder.single = vi.fn(async () => result);
  builder.maybeSingle = vi.fn(async () => result);
  return builder;
}

describe('CandidateDocumentsRepository live schema contract', () => {
  it('creates candidate_documents with storage metadata columns', async () => {
    const documents = createBuilder({
      data: {
        id: 'document-1',
        tenant_id: 'tenant-1',
        candidate_id: 'candidate-1',
        document_type: 'cv',
        file_name: 'curriculo.pdf',
        storage_path: 'tenant/tenant-1/person/person-1/curriculos/file.pdf',
        mime_type: 'application/pdf',
        size: 12,
      },
      error: null,
    });
    const supabase = {
      from: vi.fn(() => documents),
      storage: { from: vi.fn() },
    };
    const repository = new CandidateDocumentsRepository(supabase as never);

    await repository.create({
      tenant_id: 'tenant-1',
      candidate_id: 'candidate-1',
      document_type: 'cv',
      file_name: 'curriculo.pdf',
      storage_path: 'tenant/tenant-1/person/person-1/curriculos/file.pdf',
      mime_type: 'application/pdf',
      size: 12,
    });

    expect(documents.insert).toHaveBeenCalledWith({
      tenant_id: 'tenant-1',
      candidate_id: 'candidate-1',
      document_type: 'cv',
      file_name: 'curriculo.pdf',
      storage_path: 'tenant/tenant-1/person/person-1/curriculos/file.pdf',
      mime_type: 'application/pdf',
      size: 12,
    });
  });
});
