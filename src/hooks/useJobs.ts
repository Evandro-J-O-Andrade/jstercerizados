import { useCallback, useEffect, useMemo, useState } from 'react';
import { jobsRepository } from '@/modules/recrutamento/repositories/jobs.repository';
import type {
  JobListItem,
  JobStatus,
  ContractType,
  WorkMode,
  Seniority,
} from '@/modules/recrutamento/types';
import type { Vaga } from '@/types/common';
import { editorialJobImage, editorialJobImagePurpose } from '@/utils/job-media';
import {
  canonicalizePublicJobSlug,
  getLegacyPublicJobSlug,
} from '@/utils/job-slug-alias';

function metadataString(
  metadata: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function metadataPositiveNumber(
  metadata: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return undefined;
}

/**
 * Vaga expirada não é oportunidade disponível.
 *
 * O `expires_at` real vive na coluna do banco; instalações antigas também
 * gravam o prazo em `metadata.expires_at`. Datas inválidas não expiram nada.
 */
export function isPubliclyExpired(
  job: Pick<JobListItem, 'expires_at' | 'metadata'>,
  now: number = Date.now(),
): boolean {
  const raw =
    job.expires_at ??
    metadataString(job.metadata || {}, 'expires_at', 'expiresAt');
  if (!raw) return false;
  const time = new Date(raw).getTime();
  return Number.isFinite(time) && time <= now;
}

export function mapJobListItemToVaga(job: JobListItem): Vaga {
  const contractTypeMap: Record<ContractType, Vaga['tipo_contrato']> = {
    clt: 'CLT',
    internship: 'ESTAGIO',
    temporary: 'TEMPORARIO',
    freelance: 'FREELA',
    contracted: 'TERCEIRIZADO',
    cd: 'CD',
  };

  const workModeMap: Record<WorkMode, Vaga['modalidade']> = {
    onsite: 'PRESENCIAL',
    hybrid: 'HIBRIDO',
    remote: 'REMOTO',
  };

  const seniorityMap: Record<Seniority, Vaga['nivel']> = {
    internship: 'ESTAGIO',
    junior: 'JUNIOR',
    mid: 'PLENO',
    senior: 'SENIOR',
    master: 'MASTER',
    leadership: 'LIDERANCA',
  };

  const statusMap: Record<JobStatus, Vaga['status']> = {
    draft: 'BORRAR',
    published: 'ATIVA',
    paused: 'BORRAR',
    closed: 'ARQUIVADA',
    filled: 'CONTRATADA',
    cancelled: 'ARQUIVADA',
  };

  const metadata = job.metadata || {};
  const workSchedule = metadataString(
    metadata,
    'workSchedule',
    'work_schedule',
  );

  return {
    id: job.id,
    tenantId: job.tenant_id,
    slug: job.slug,
    titulo: job.title,
    empresa: job.company_name,
    empresaLogo: job.company_logo_url,
    empresaLogoAutorizado: job.logo_autorizado,
    empresaSite: metadataString(metadata, 'company_website'),
    empresaWhatsapp: metadataString(metadata, 'company_whatsapp'),
    // O filtro editorial descarta cartazes e mídia com publicação negada.
    imagemUrl: editorialJobImage(metadata, job.imagem_url),
    imagemFinalidade: editorialJobImagePurpose(metadata),
    cidade: job.city ?? undefined,
    estado: job.state ?? undefined,
    tipo_contrato: job.contract_type
      ? contractTypeMap[job.contract_type]
      : undefined,
    tipoContrato: job.contract_type
      ? contractTypeMap[job.contract_type]
      : undefined,
    nivel: job.seniority ? seniorityMap[job.seniority] : undefined,
    salario_min: job.salary_min ?? undefined,
    salarioMin: job.salary_min ?? undefined,
    salario_max: job.salary_max ?? undefined,
    salarioMax: job.salary_max ?? undefined,
    salario_tipo:
      job.salary_type === 'range'
        ? 'mensal'
        : job.salary_type === 'monthly'
          ? 'mensal'
          : 'hora',
    salarioTipo:
      job.salary_type === 'range'
        ? 'mensal'
        : job.salary_type === 'monthly'
          ? 'mensal'
          : 'hora',
    salarioTexto:
      job.salary_min && job.salary_max
        ? `${job.salary_min.toLocaleString('pt-BR')} – ${job.salary_max.toLocaleString('pt-BR')}`
        : job.salary_min
          ? `${job.salary_min.toLocaleString('pt-BR')}/mês`
          : 'A combinar',
    modalidade: job.work_mode ? workModeMap[job.work_mode] : undefined,
    beneficios: job.benefits
      ? job.benefits
          .split(',')
          .map((beneficio) => beneficio.trim())
          .filter(Boolean)
      : undefined,
    requisitos: job.requirements ?? undefined,
    descricao: job.description ?? undefined,
    responsibilities: job.responsibilities ?? undefined,
    area: metadataString(metadata, 'area'),
    workload:
      metadataString(metadata, 'workload') ?? job.work_hours ?? undefined,
    work_schedule: workSchedule,
    workSchedule,
    vagas: metadataPositiveNumber(metadata, 'vacancies', 'vagas'),
    status: job.status ? statusMap[job.status] : 'BORRAR',
    data_publicacao: job.published_at ?? job.created_at,
    dataPublicacao: job.published_at ?? job.created_at,
    expiresAt:
      job.expires_at ?? metadataString(metadata, 'expires_at', 'expiresAt'),
    viewsCount: job.views_count,
    created_at: job.created_at,
    updated_at: job.updated_at,
  };
}

export function useJobs(
  tenantId: string | null,
  filters?: { status?: JobStatus; companyId?: string; search?: string },
) {
  const [items, setItems] = useState<JobListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    jobsRepository
      .list({
        tenant_id: tenantId,
        status: filters?.status,
        search: filters?.search,
      })
      .then((result) => {
        if (!cancelled && !result.error) setItems(result.data || []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Erro ao carregar vagas',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tenantId, filters?.status, filters?.companyId, filters?.search]);

  return {
    jobs: items,
    isLoading,
    error,
    refetch: () =>
      jobsRepository.list({
        tenant_id: tenantId ?? '',
        status: filters?.status,
        search: filters?.search,
      }),
  };
}

export function usePublicJobs(filters?: {
  status?: JobStatus;
  search?: string;
}) {
  const search = filters?.search;
  const [items, setItems] = useState<JobListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    jobsRepository
      .getPublished('', { search })
      .then((result) => {
        if (!cancelled && !result.error) setItems(result.data || []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Erro ao carregar vagas',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [search]);

  return {
    jobs: items,
    isLoading,
    error,
    refetch: () => jobsRepository.getPublished('', { search }),
  };
}

export function usePublicJob(slug?: string) {
  const [item, setItem] = useState<JobListItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    jobsRepository
      .getBySlug('', slug, { publishedOnly: true })
      .then((result) => {
        if (cancelled) return;
        // Só grava quando a consulta deu certo: um erro de rede não pode virar
        // "vaga inexistente" nem apagar um resultado anterior já exibido.
        if (result.error) {
          setError(result.error.message || 'Erro ao carregar vaga');
          return;
        }
        setItem(result.data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Erro ao carregar vaga',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  return {
    job: item,
    isLoading,
    error,
    isNotFound: !isLoading && !error && item === null,
    refetch: () =>
      slug && jobsRepository.getBySlug('', slug, { publishedOnly: true }),
  };
}

/**
 * Public hook used by /vagas and Home (Vagas em Destaque).
 * Returns the legacy `Vaga` shape consumed by both pages — same UI, DB-backed.
 * Sem mock: quando a base não responde, `error` é preenchido e `source` fica
 * `none`, para a interface não exibir vaga inexistente.
 */
export function usePublicJobsAsVagas(opts?: {
  search?: string;
  limit?: number;
}) {
  const [items, setItems] = useState<Vaga[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'db' | 'mock' | 'none'>('none');

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const result = await jobsRepository.getPublished('', {
        search: opts?.search,
        limit: opts?.limit,
      });

      // Erro de consulta não pode ser confundido com "não há vagas publicadas":
      // a listagem pública ficaria mentindo por omissão.
      if (result.error) {
        setItems([]);
        setSource('none');
        setError(result.error.message || 'Erro ao carregar vagas');
        return;
      }

      const rows = (result.data || []).filter((job) => !isPubliclyExpired(job));

      if (rows.length > 0) {
        const mapped = rows.map(mapJobListItemToVaga);
        setItems(mapped);
        setSource('db');
      } else {
        setItems([]);
        setSource('none');
      }
    } catch (err) {
      setItems([]);
      setSource('none');
      setError(err instanceof Error ? err.message : 'Erro ao carregar vagas');
    } finally {
      setIsLoading(false);
    }
  }, [opts?.search, opts?.limit]);

  useEffect(() => {
    load();
  }, [load]);

  return useMemo(
    () => ({
      jobs: items,
      isLoading,
      error,
      source,
      refetch: load,
    }),
    [items, isLoading, error, source, load],
  );
}

/**
 * Public hook used by /vagas/:slug.
 * Returns the legacy `Vaga` shape, DB-backed.
 *
 * `isNotFound` só é verdadeiro quando a consulta pública retornou sucesso sem
 * linha. Falha de rede/RLS/PostgREST cai em `error` e a página deve oferecer
 * nova tentativa, nunca a mensagem enganosa de "vaga não encontrada".
 */
export function usePublicJobBySlugAsVaga(slug?: string) {
  const [item, setItem] = useState<Vaga | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) {
      setItem(null);
      setError('Slug de vaga ausente na URL.');
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);

      const canonicalSlug = canonicalizePublicJobSlug(slug);
      let result = await jobsRepository.getBySlug('', canonicalSlug, {
        publishedOnly: true,
      });

      // Janela de migração segura: depois que o canonical curto for
      // publicado, o banco pode ainda conservar o slug anterior por alguns
      // instantes. O fallback desaparece naturalmente quando o registro for
      // atualizado e nunca troca tenant, permissão ou estado de publicação.
      if (!result.error && !result.data) {
        const legacySlug = getLegacyPublicJobSlug(canonicalSlug);
        if (legacySlug) {
          result = await jobsRepository.getBySlug('', legacySlug, {
            publishedOnly: true,
          });
        }
      }

      if (result.error) {
        // Mantém o item anterior visível? Não: sem dado confirmado, o correto é
        // não afirmar que a vaga existe nem que ela não existe.
        setItem(null);
        setError(result.error.message || 'Erro ao carregar vaga');
        return;
      }

      const mapped =
        result.data && !isPubliclyExpired(result.data)
          ? mapJobListItemToVaga(result.data)
          : null;
      setItem(mapped ? { ...mapped, slug: canonicalSlug } : null);
    } catch (err) {
      setItem(null);
      setError(err instanceof Error ? err.message : 'Erro ao carregar vaga');
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  return useMemo(
    () => ({
      job: item,
      isLoading,
      isNotFound: !isLoading && !error && item === null,
      error,
      refetch: load,
    }),
    [item, isLoading, error, load],
  );
}
