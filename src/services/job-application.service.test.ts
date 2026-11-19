import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSupabaseClient } from '@/lib/supabase';
import { applicationsRepository } from '@/modules/recrutamento/repositories/applications.repository';
import {
  JobApplicationError,
  submitOwnJobApplication,
} from '@/services/job-application.service';

vi.mock('@/lib/supabase', () => ({ getSupabaseClient: vi.fn() }));
vi.mock('@/modules/recrutamento/repositories/applications.repository', () => ({
  applicationsRepository: { create: vi.fn() },
}));

const jobId = '11111111-1111-4111-8111-111111111111';
const tenantId = '22222222-2222-4222-8222-222222222222';
const personId = '33333333-3333-4333-8333-333333333333';
const candidateId = '44444444-4444-4444-8444-444444444444';

function builder(result: { data: unknown; error: unknown }) {
  const value = {
    select: vi.fn(() => value),
    eq: vi.fn(() => value),
    maybeSingle: vi.fn(async () => result),
  };
  return value;
}

function mockSupabase(options?: {
  job?: unknown;
  candidate?: unknown;
  existing?: unknown;
}) {
  const rows = {
    jobs: builder({
      data:
        options?.job === undefined
          ? {
              id: jobId,
              tenant_id: tenantId,
              status: 'published',
              expires_at: null,
            }
          : options.job,
      error: null,
    }),
    candidates: builder({
      data:
        options?.candidate === undefined
          ? { id: candidateId }
          : options.candidate,
      error: null,
    }),
    applications: builder({ data: options?.existing ?? null, error: null }),
  };

  vi.mocked(getSupabaseClient).mockReturnValue({
    from: vi.fn((table: keyof typeof rows) => rows[table]),
  } as never);
}

describe('submitOwnJobApplication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('persiste a candidatura e só então devolve protocolo real', async () => {
    mockSupabase();
    vi.mocked(applicationsRepository.create).mockResolvedValue({
      data: {
        id: '55555555-5555-4555-8555-555555555555',
        applied_at: '2026-11-19T12:00:00.000Z',
      } as never,
      error: null,
    });

    const result = await submitOwnJobApplication({
      jobId,
      tenantId,
      personId,
      coverLetter: 'Tenho interesse na oportunidade.',
    });

    expect(result).toEqual({
      status: 'created',
      applicationId: '55555555-5555-4555-8555-555555555555',
      appliedAt: '2026-11-19T12:00:00.000Z',
    });
    expect(applicationsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        job_id: jobId,
        tenant_id: tenantId,
        person_id: personId,
        candidate_id: candidateId,
        source: 'site',
      }),
    );
  });

  it('não cria duplicidade e devolve a candidatura existente', async () => {
    mockSupabase({
      existing: {
        id: '66666666-6666-4666-8666-666666666666',
        applied_at: '2026-11-18T12:00:00.000Z',
      },
    });

    await expect(
      submitOwnJobApplication({ jobId, tenantId, personId }),
    ).resolves.toEqual({
      status: 'existing',
      applicationId: '66666666-6666-4666-8666-666666666666',
      appliedAt: '2026-11-18T12:00:00.000Z',
    });
    expect(applicationsRepository.create).not.toHaveBeenCalled();
  });

  it('orienta completar o perfil quando não existe candidato do usuário', async () => {
    mockSupabase({ candidate: null });

    await expect(
      submitOwnJobApplication({ jobId, tenantId, personId }),
    ).rejects.toMatchObject<JobApplicationError>({
      code: 'candidate_required',
    });
    expect(applicationsRepository.create).not.toHaveBeenCalled();
  });

  it('recusa vaga expirada sem criar candidatura', async () => {
    mockSupabase({
      job: {
        id: jobId,
        tenant_id: tenantId,
        status: 'published',
        expires_at: '2020-01-01T00:00:00.000Z',
      },
    });

    await expect(
      submitOwnJobApplication({ jobId, tenantId, personId }),
    ).rejects.toMatchObject<JobApplicationError>({ code: 'job_unavailable' });
    expect(applicationsRepository.create).not.toHaveBeenCalled();
  });
});
