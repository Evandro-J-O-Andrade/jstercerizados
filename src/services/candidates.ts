import { getSupabaseClient } from '@/lib/supabase';
import type { CandidateFormData } from '@/pages/TrabalheConosco';

export interface CandidateSubmission {
  id?: string;
  status?: string;
  documentId?: string;
}

const SUPABASE_ERROR_MAP: Record<string, string> = {
  '23505': 'Você já enviou um currículo recentemente. Aguarde alguns minutos.',
  '23503': 'Dados incompletos. Verifique o formulário e tente novamente.',
  '42501': 'Permissão insuficiente para enviar currículo.',
};

function normalizeSupabaseError(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as Error & { code?: string }).code;
    if (code && SUPABASE_ERROR_MAP[code]) {
      return SUPABASE_ERROR_MAP[code];
    }
    return error.message;
  }
  return 'Erro inesperado ao enviar currículo. Tente novamente.';
}

export async function submitCandidateApplication(
  data: CandidateFormData,
  file: File | null,
  consentVersion: string,
): Promise<CandidateSubmission> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    throw new Error(
      'Serviço indisponível no momento. Tente novamente mais tarde.',
    );
  }

  const resumeFile = data.resumeFile?.[0] ?? null;
  const selectedFile = file ?? resumeFile;

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    throw new Error('Usuário não identificado. Faça login novamente.');
  }

  const { data: peopleData, error: peopleError } = await supabase
    .from('people')
    .select('id')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();

  if (peopleError || !peopleData) {
    throw new Error('Usuário não identificado. Faça login novamente.');
  }

  const personId = peopleData.id;
  const tenantId = await getTenantId();
  if (!tenantId) {
    throw new Error('Tenant J&S não configurado. Tente novamente mais tarde.');
  }

  let documentId: string | undefined;

  if (selectedFile && selectedFile.size > 0) {
    const allowedMimeTypes = new Set([
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]);
    if (!allowedMimeTypes.has(selectedFile.type)) {
      throw new Error('Apenas PDF, DOC ou DOCX são aceitos.');
    }
    if (selectedFile.size > 20 * 1024 * 1024) {
      throw new Error('O currículo deve ter no máximo 20 MB.');
    }

    const fileExt = selectedFile.name.split('.').pop()?.toLowerCase() ?? 'pdf';
    const safeName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `tenant/${tenantId}/person/${personId}/curriculos/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('private-documents')
      .upload(filePath, selectedFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: selectedFile.type,
      });

    if (uploadError) {
      throw new Error(`Erro ao enviar currículo: ${uploadError.message}`);
    }

    documentId = filePath;
  }

  const { data: candidate, error: candidateError } = await supabase
    .from('candidates')
    .insert({
      tenant_id: tenantId,
      person_id: personId,
      headline: data.positions.join(', '),
      source: 'site',
      status: 'active',
      metadata: {
        target_area: data.positions.join(', '),
        target_role: data.positions[0] || null,
        experience_summary: data.experience.trim(),
      },
    })
    .select('id')
    .single();

  if (candidateError || !candidate) {
    if (documentId) {
      await supabase.storage.from('private-documents').remove([documentId]);
    }
    throw new Error(normalizeSupabaseError(candidateError));
  }

  if (documentId && selectedFile) {
    const { error: documentError } = await supabase
      .from('candidate_documents')
      .insert({
        candidate_id: candidate.id,
        tenant_id: tenantId,
        storage_path: documentId,
        file_name: selectedFile.name,
        mime_type: selectedFile.type,
        size: selectedFile.size,
        document_type: 'cv',
      });

    if (documentError) {
      await supabase.storage.from('private-documents').remove([documentId]);
      throw new Error(`Erro ao registrar currículo: ${documentError.message}`);
    }
  }

  const { error: consentError } = await supabase.from('consents').insert({
    candidate_id: candidate.id,
    tenant_id: tenantId,
    purpose: 'banco_de_talentos',
    status: 'granted',
    version: consentVersion,
    granted_at: new Date().toISOString(),
    metadata: {
      ip_address: null,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    },
  });

  if (consentError) {
    console.error('Erro ao registrar consentimento:', consentError);
  }

  return {
    id: candidate.id,
    status: 'received',
    documentId,
  };
}

async function getTenantId(): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('tenants')
    .select('id')
    .eq('slug', 'js-empregos')
    .single();

  if (error || !data) {
    return null;
  }

  return data.id;
}
