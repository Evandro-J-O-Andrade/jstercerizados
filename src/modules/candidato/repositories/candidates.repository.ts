import { SupabaseRepository } from '@/repositories/supabase.repository';
import type {
  Candidate,
  CandidateCreateInput,
  CandidateUpdateInput,
} from '@/modules/candidato/types/candidate';

export class CandidatesRepository extends SupabaseRepository {
  /**
   * Lista candidatos do tenant. Fail-closed: sem tenant válido não consulta
   * (evita leitura sem escopo). Para visões globais legítimas, usar contrato
   * próprio autorizado — não este método tenant-scoped.
   */
  async findAll(
    tenantId: string | null | undefined,
    filters?: { status?: string; search?: string },
  ): Promise<Candidate[]> {
    if (!this.supabase) return [];
    if (!tenantId || typeof tenantId !== 'string' || !tenantId.trim()) {
      throw new Error(
        'tenant_id explícito é obrigatório: listagem de candidatos sem escopo de tenant é proibida',
      );
    }

    let query = this.supabase
      .from('candidates')
      .select(
        `
        *,
        person:people(*),
        skills:candidate_skills(*),
        experiences:candidate_experiences(*),
        education:candidate_education(*),
        courses:candidate_courses(*),
        languages:candidate_languages(*),
        documents:candidate_documents(*)
      `,
      )
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.search) {
      const term = filters.search.trim();
      query = query.or(`headline.ilike.%${term}%,source.ilike.%${term}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row: Record<string, unknown>) => ({
      ...(row as unknown as Candidate),
      avatar_url:
        (row.metadata as { avatar_url?: string | null } | null)?.avatar_url ??
        null,
    }));
  }

  async findById(id: string, tenantId: string): Promise<Candidate | null> {
    if (!this.supabase) return null;

    const { data, error } = await this.supabase
      .from('candidates')
      .select(
        `
        *,
        person:people(*),
        skills:candidate_skills(*),
        experiences:candidate_experiences(*),
        education:candidate_education(*),
        courses:candidate_courses(*),
        languages:candidate_languages(*),
        documents:candidate_documents(*)
      `,
      )
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    return data
      ? ({
          ...data,
          avatar_url: data.metadata?.avatar_url ?? null,
        } as Candidate)
      : null;
  }

  async findByPersonId(
    tenantId: string,
    personId: string,
  ): Promise<Candidate | null> {
    if (!this.supabase) return null;

    const { data, error } = await this.supabase
      .from('candidates')
      .select(
        `
        *,
        person:people(*),
        skills:candidate_skills(*),
        experiences:candidate_experiences(*),
        education:candidate_education(*),
        courses:candidate_courses(*),
        languages:candidate_languages(*),
        documents:candidate_documents(*)
      `,
      )
      .eq('tenant_id', tenantId)
      .eq('person_id', personId)
      .maybeSingle();

    if (error) throw error;
    return data
      ? ({
          ...data,
          avatar_url: data.metadata?.avatar_url ?? null,
        } as Candidate)
      : null;
  }

  async create(input: CandidateCreateInput): Promise<Candidate> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const payload: Record<string, unknown> = {
      person_id: input.person_id,
      tenant_id: input.tenant_id,
      status: input.status ?? 'active',
      metadata: input.metadata ?? {},
    };

    if (input.headline !== undefined) payload.headline = input.headline;
    if (input.salary_expectation_min !== undefined)
      payload.salary_expectation_min = input.salary_expectation_min;
    if (input.salary_expectation_max !== undefined)
      payload.salary_expectation_max = input.salary_expectation_max;
    if (input.salary_type !== undefined)
      payload.salary_type = input.salary_type;
    if (input.availability !== undefined)
      payload.availability = input.availability;
    if (input.source !== undefined) payload.source = input.source;
    if (input.created_by !== undefined) payload.created_by = input.created_by;

    const { data, error } = await this.supabase
      .from('candidates')
      .insert(payload)
      .select(
        `
        *,
        person:people(*),
        skills:candidate_skills(*),
        experiences:candidate_experiences(*),
        education:candidate_education(*),
        courses:candidate_courses(*),
        languages:candidate_languages(*),
        documents:candidate_documents(*)
      `,
      )
      .single();

    if (error) throw error;
    return data as Candidate;
  }

  async update(
    id: string,
    tenantId: string,
    input: CandidateUpdateInput,
  ): Promise<Candidate> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const payload: Record<string, unknown> = {};

    if (input.person_id !== undefined) payload.person_id = input.person_id;
    if (input.tenant_id !== undefined) payload.tenant_id = input.tenant_id;
    if (input.headline !== undefined) payload.headline = input.headline;
    if (input.salary_expectation_min !== undefined)
      payload.salary_expectation_min = input.salary_expectation_min;
    if (input.salary_expectation_max !== undefined)
      payload.salary_expectation_max = input.salary_expectation_max;
    if (input.salary_type !== undefined)
      payload.salary_type = input.salary_type;
    if (input.availability !== undefined)
      payload.availability = input.availability;
    if (input.source !== undefined) payload.source = input.source;
    if (input.status !== undefined) payload.status = input.status;
    if (input.metadata !== undefined) payload.metadata = input.metadata;
    if (input.avatar_url !== undefined) {
      let currentMetadata =
        (payload.metadata as Record<string, unknown> | undefined) ?? {};

      // Avatar updates are partial updates. Read the canonical row first when
      // metadata was not supplied, otherwise an avatar-only save would replace
      // the candidate's other metadata fields.
      if (input.metadata === undefined) {
        const currentCandidate = await this.findById(id, tenantId);
        currentMetadata = currentCandidate?.metadata ?? {};
      }

      payload.metadata = {
        ...currentMetadata,
        avatar_url: input.avatar_url,
      };
    }
    if (input.created_by !== undefined) payload.created_by = input.created_by;

    const { data, error } = await this.supabase
      .from('candidates')
      .update(payload)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select(
        `
        *,
        person:people(*),
        skills:candidate_skills(*),
        experiences:candidate_experiences(*),
        education:candidate_education(*),
        courses:candidate_courses(*),
        languages:candidate_languages(*),
        documents:candidate_documents(*)
      `,
      )
      .single();

    if (error) throw error;
    return {
      ...data,
      avatar_url: data.metadata?.avatar_url ?? null,
    } as Candidate;
  }

  async delete(id: string, tenantId: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { error } = await this.supabase
      .from('candidates')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);

    if (error) throw error;
  }
}

export const candidatesRepository = new CandidatesRepository();
