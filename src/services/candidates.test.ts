import { describe, expect, it, vi } from 'vitest';
import type { CandidateFormData } from '@/pages/TrabalheConosco';

const mocks = vi.hoisted(() => ({
  getSupabaseClient: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: mocks.getSupabaseClient,
}));

import { submitCandidateApplication } from './candidates';

const formData = {
  name: 'Pessoa Candidata',
  cpf: '',
  rg: '',
  phone: '11999999999',
  email: 'pessoa@example.com',
  city: 'Poá',
  positions: ['assistente-rh'],
  experience: 'Experiência profissional',
  courses: '',
  availability: '',
  schedule: '',
  resume: 'Currículo anexado',
  lgpdConsent: true,
} as CandidateFormData;

describe('submitCandidateApplication private document contract', () => {
  it('uploads to private-documents and persists the live candidate_documents columns', async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const remove = vi.fn().mockResolvedValue({ error: null });
    const storageFrom = vi.fn(() => ({ upload, remove }));
    const documentInsert = vi.fn().mockResolvedValue({ error: null });
    const consentInsert = vi.fn().mockResolvedValue({ error: null });
    const candidateSingle = vi.fn().mockResolvedValue({
      data: { id: 'candidate-1' },
      error: null,
    });
    const candidateInsert = vi.fn(() => ({
      select: () => ({ single: candidateSingle }),
    }));

    const peopleQuery = {
      select: () => peopleQuery,
      eq: () => peopleQuery,
      maybeSingle: vi.fn().mockResolvedValue({
        data: { id: 'person-1' },
        error: null,
      }),
    };
    const tenantQuery = {
      select: () => tenantQuery,
      eq: () => tenantQuery,
      single: vi.fn().mockResolvedValue({
        data: { id: 'tenant-1' },
        error: null,
      }),
    };

    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: 'auth-1' } },
          error: null,
        }),
      },
      storage: { from: storageFrom },
      from: vi.fn((table: string) => {
        if (table === 'people') return peopleQuery;
        if (table === 'tenants') return tenantQuery;
        if (table === 'candidates') return { insert: candidateInsert };
        if (table === 'candidate_documents') {
          return { insert: documentInsert };
        }
        if (table === 'consents') return { insert: consentInsert };
        throw new Error(`unexpected table ${table}`);
      }),
    };
    mocks.getSupabaseClient.mockReturnValue(supabase);

    await submitCandidateApplication(
      formData,
      new File(['resume'], 'curriculo.pdf', { type: 'application/pdf' }),
      '1.0',
    );

    expect(storageFrom).toHaveBeenCalledWith('private-documents');
    expect(upload).toHaveBeenCalledWith(
      expect.stringMatching(
        /^tenant\/tenant-1\/person\/person-1\/curriculos\/[0-9a-f-]+\.pdf$/,
      ),
      expect.any(File),
      expect.objectContaining({
        contentType: 'application/pdf',
        upsert: false,
      }),
    );
    expect(documentInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        candidate_id: 'candidate-1',
        tenant_id: 'tenant-1',
        document_type: 'cv',
        file_name: 'curriculo.pdf',
        mime_type: 'application/pdf',
        size: 6,
        storage_path: expect.stringMatching(
          /^tenant\/tenant-1\/person\/person-1\/curriculos\//,
        ),
      }),
    );
    expect(documentInsert.mock.calls[0][0]).not.toHaveProperty('url');
  });
});
