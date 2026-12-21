import { SupabaseRepository } from '@/repositories/supabase.repository';
import type {
  CandidateDocument,
  CandidateDocumentCreateInput,
  CandidateDocumentUpdateInput,
} from '@/modules/candidato/types/candidate';

export class CandidateDocumentsRepository extends SupabaseRepository {
  async createSignedUrl(storagePath: string, expiresIn = 60): Promise<string> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase.storage
      .from('private-documents')
      .createSignedUrl(storagePath, expiresIn);
    if (error || !data?.signedUrl) {
      throw error ?? new Error('Não foi possível abrir o documento protegido');
    }
    return data.signedUrl;
  }

  async findByCandidate(candidateId: string): Promise<CandidateDocument[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('candidate_documents')
      .select('*')
      .eq('candidate_id', candidateId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as CandidateDocument[];
  }

  async findById(
    id: string,
    candidateId: string,
  ): Promise<CandidateDocument | null> {
    if (!this.supabase) return null;

    const { data, error } = await this.supabase
      .from('candidate_documents')
      .select('*')
      .eq('id', id)
      .eq('candidate_id', candidateId)
      .maybeSingle();

    if (error) throw error;
    return data as CandidateDocument | null;
  }

  async create(
    input: CandidateDocumentCreateInput,
  ): Promise<CandidateDocument> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const payload: Record<string, unknown> = {
      tenant_id: input.tenant_id,
      candidate_id: input.candidate_id,
      document_type: input.document_type,
      file_name: input.file_name,
      storage_path: input.storage_path,
    };

    if (input.mime_type !== undefined) payload.mime_type = input.mime_type;
    if (input.size !== undefined) payload.size = input.size;

    const { data, error } = await this.supabase
      .from('candidate_documents')
      .insert(payload)
      .select('*')
      .single();

    if (error) throw error;
    return data as CandidateDocument;
  }

  async update(
    id: string,
    candidateId: string,
    input: CandidateDocumentUpdateInput,
  ): Promise<CandidateDocument> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const previous = await this.findById(id, candidateId);

    const payload: Record<string, unknown> = {};

    if (input.document_type !== undefined)
      payload.document_type = input.document_type;
    if (input.file_name !== undefined) payload.file_name = input.file_name;
    if (input.storage_path !== undefined)
      payload.storage_path = input.storage_path;
    if (input.mime_type !== undefined) payload.mime_type = input.mime_type;
    if (input.size !== undefined) payload.size = input.size;

    const { data, error } = await this.supabase
      .from('candidate_documents')
      .update(payload)
      .eq('id', id)
      .eq('candidate_id', candidateId)
      .select('*')
      .single();

    if (error) throw error;
    if (
      previous?.storage_path &&
      input.storage_path &&
      previous.storage_path !== input.storage_path
    ) {
      await this.supabase.storage
        .from('private-documents')
        .remove([previous.storage_path]);
    }
    return data as CandidateDocument;
  }

  async delete(id: string, candidateId: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const previous = await this.findById(id, candidateId);

    const { error } = await this.supabase
      .from('candidate_documents')
      .delete()
      .eq('id', id)
      .eq('candidate_id', candidateId);

    if (error) throw error;
    if (previous?.storage_path) {
      await this.supabase.storage
        .from('private-documents')
        .remove([previous.storage_path]);
    }
  }
}

export const candidateDocumentsRepository = new CandidateDocumentsRepository();
