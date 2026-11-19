import { getSupabaseClient } from '@/lib/supabase';
import { applicationsRepository } from '@/modules/recrutamento/repositories/applications.repository';
import { isUuid } from '@/utils/uuid';

export type JobApplicationErrorCode =
  | 'invalid_context'
  | 'job_unavailable'
  | 'candidate_required'
  | 'persistence_failed';

export class JobApplicationError extends Error {
  public readonly code: JobApplicationErrorCode;

  constructor(code: JobApplicationErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'JobApplicationError';
  }
}

export interface SubmitOwnJobApplicationInput {
  jobId: string;
  tenantId: string;
  personId: string;
  coverLetter?: string;
}

export interface SubmitOwnJobApplicationResult {
  status: 'created' | 'existing';
  applicationId: string;
  appliedAt?: string;
}

interface JobAvailabilityRow {
  id: string;
  tenant_id: string;
  status: string;
  expires_at: string | null;
}

function isExpired(value: string | null): boolean {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) && timestamp <= Date.now();
}

/**
 * Cria a candidatura do próprio candidato autenticado.
 *
 * A função não aceita dados de identidade vindos de campos públicos: pessoa e
 * tenant precisam vir do contexto autenticado, e a RLS confirma a titularidade.
 */
export async function submitOwnJobApplication(
  input: SubmitOwnJobApplicationInput,
): Promise<SubmitOwnJobApplicationResult> {
  if (
    !isUuid(input.jobId) ||
    !isUuid(input.tenantId) ||
    !isUuid(input.personId)
  ) {
    throw new JobApplicationError(
      'invalid_context',
      'Não foi possível validar sua sessão. Entre novamente e tente de novo.',
    );
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new JobApplicationError(
      'persistence_failed',
      'O serviço de candidaturas está indisponível no momento.',
    );
  }

  const { data: jobData, error: jobError } = await supabase
    .from('jobs')
    .select('id, tenant_id, status, expires_at')
    .eq('id', input.jobId)
    .eq('tenant_id', input.tenantId)
    .eq('status', 'published')
    .maybeSingle();

  const job = jobData as JobAvailabilityRow | null;
  if (jobError || !job || isExpired(job.expires_at)) {
    throw new JobApplicationError(
      'job_unavailable',
      'Esta vaga não está mais disponível para candidatura.',
    );
  }

  const { data: candidate, error: candidateError } = await supabase
    .from('candidates')
    .select('id')
    .eq('tenant_id', input.tenantId)
    .eq('person_id', input.personId)
    .eq('status', 'active')
    .maybeSingle();

  if (candidateError) {
    throw new JobApplicationError(
      'persistence_failed',
      'Não foi possível consultar seu perfil de candidato.',
    );
  }
  if (!candidate?.id) {
    throw new JobApplicationError(
      'candidate_required',
      'Complete seu perfil de candidato antes de se candidatar.',
    );
  }

  const { data: existing, error: existingError } = await supabase
    .from('applications')
    .select('id, applied_at')
    .eq('tenant_id', input.tenantId)
    .eq('job_id', input.jobId)
    .eq('candidate_id', candidate.id)
    .maybeSingle();

  if (existingError) {
    throw new JobApplicationError(
      'persistence_failed',
      'Não foi possível verificar suas candidaturas anteriores.',
    );
  }
  if (existing?.id) {
    return {
      status: 'existing',
      applicationId: existing.id,
      appliedAt: existing.applied_at ?? undefined,
    };
  }

  const { data: created, error: createError } =
    await applicationsRepository.create({
      tenant_id: input.tenantId,
      job_id: input.jobId,
      candidate_id: candidate.id,
      person_id: input.personId,
      source: 'site',
      cover_letter: input.coverLetter?.trim() || undefined,
      metadata: { channel: 'portal_publico' },
    });

  if (createError || !created?.id) {
    throw new JobApplicationError(
      'persistence_failed',
      'Não foi possível registrar sua candidatura. Tente novamente.',
    );
  }

  return {
    status: 'created',
    applicationId: created.id,
    appliedAt: created.applied_at ?? undefined,
  };
}
