import { SupabaseRepository } from './supabase.repository';
import type {
  ServiceArea,
  ServiceAreaInput,
  ServiceAreaStatus,
} from '@/types/domain/service-area';

export const SERVICE_AREAS_UNAVAILABLE = 'SERVICE_AREAS_UNAVAILABLE';
export const REGIONAL_VIEW_UNAVAILABLE = 'REGIONAL_VIEW_UNAVAILABLE';

export type RegionalViewResource = 'municipality-catalog' | 'coverage';

export interface PublicRegionalMunicipality {
  id: string;
  city: string;
  uf: string;
  slug: string;
  isHeadquarters: boolean;
  displayOrder: number;
}

export interface PublicRegionalCoverage {
  id: string;
  municipalityId: string | null;
  city: string;
  uf: string;
  slug: string | null;
  isHeadquarters: boolean;
  serviceId: string;
  serviceName: string;
  serviceSlug: string;
  headline: string | null;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
}

export class ServiceAreasUnavailableError extends Error {
  readonly code = SERVICE_AREAS_UNAVAILABLE;

  constructor(
    message = 'A tabela de áreas de atendimento ainda não está disponível no ambiente.',
  ) {
    super(message);
    this.name = 'ServiceAreasUnavailableError';
  }
}

export class RegionalViewUnavailableError extends Error {
  readonly code = REGIONAL_VIEW_UNAVAILABLE;
  readonly resource: RegionalViewResource;

  constructor(resource: RegionalViewResource) {
    super(
      resource === 'municipality-catalog'
        ? 'O catálogo regional de municípios ainda não está disponível neste ambiente.'
        : 'A view de cobertura regional ainda não está disponível neste ambiente.',
    );
    this.name = 'RegionalViewUnavailableError';
    this.resource = resource;
  }
}

function isMissingRelation(error: unknown, relation?: string): boolean {
  const candidate = error as { code?: string; message?: string } | null;
  return (
    candidate?.code === '42P01' ||
    candidate?.code === 'PGRST205' ||
    candidate?.code === 'PGRST204' ||
    (relation !== undefined &&
      candidate?.message?.toLowerCase().includes(relation) === true)
  );
}

function slugifyRegion(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class ServiceAreasRepository extends SupabaseRepository {
  private async execute<T>(
    operation: () => PromiseLike<{ data: T | null; error: unknown }>,
    unavailableView?: { relation: string; resource: RegionalViewResource },
  ): Promise<T> {
    if (!this.supabase) throw new Error('Supabase não configurado.');
    const result = await operation();
    if (result.error) {
      if (
        unavailableView &&
        isMissingRelation(result.error, unavailableView.relation)
      ) {
        throw new RegionalViewUnavailableError(unavailableView.resource);
      }
      if (isMissingRelation(result.error, 'service_areas')) {
        throw new ServiceAreasUnavailableError();
      }
      throw result.error;
    }
    return result.data as T;
  }

  async findByTenant(tenantId: string): Promise<ServiceArea[]> {
    if (!tenantId) return [];
    const data = await this.execute(() =>
      this.supabase!.from('service_areas')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('updated_at', { ascending: false }),
    );
    return (data ?? []).map(normalizeServiceArea) as ServiceArea[];
  }

  async findPublicMunicipalities(): Promise<PublicRegionalMunicipality[]> {
    const data = await this.execute<unknown[]>(
      () =>
        this.supabase!.from('public_regional_municipalities_v1')
          .select('municipality_id,city,uf,slug,is_headquarters,display_order')
          .order('display_order', { ascending: true })
          .order('city', { ascending: true }),
      {
        relation: 'public_regional_municipalities_v1',
        resource: 'municipality-catalog',
      },
    );
    return (data ?? []).map(normalizePublicRegionalMunicipality);
  }

  /**
   * Public pages read only the tenant-scoped view, never the base table.
   */
  async findPublicCoverage(): Promise<PublicRegionalCoverage[]> {
    const data = await this.execute<unknown[]>(
      () =>
        this.supabase!.from('public_regional_coverage_v1')
          .select(
            'area_id,municipality_id,city,uf,slug,is_headquarters,service_id,service_name,service_slug,headline,description,seo_title,seo_description,published_at',
          )
          .order('city', { ascending: true })
          .order('uf', { ascending: true }),
      {
        relation: 'public_regional_coverage_v1',
        resource: 'coverage',
      },
    );
    return (data ?? []).map(normalizePublicRegionalCoverage);
  }

  async findPublishedByServiceAndRegion(
    serviceId: string,
    municipalitySlug: string,
  ): Promise<PublicRegionalCoverage | null> {
    if (!serviceId || !municipalitySlug) return null;
    const data = await this.execute<unknown[]>(
      () =>
        this.supabase!.from('public_regional_coverage_v1')
          .select(
            'area_id,municipality_id,city,uf,slug,is_headquarters,service_id,service_name,service_slug,headline,description,seo_title,seo_description,published_at',
          )
          .eq('service_id', serviceId),
      {
        relation: 'public_regional_coverage_v1',
        resource: 'coverage',
      },
    );
    return (
      (data ?? [])
        .map(normalizePublicRegionalCoverage)
        .find(
          (area) =>
            `${slugifyRegion(area.city)}-${area.uf.toLowerCase()}` ===
            municipalitySlug.toLowerCase(),
        ) ?? null
    );
  }

  async create(
    tenantId: string,
    input: Omit<ServiceAreaInput, 'tenant_id'>,
  ): Promise<ServiceArea> {
    return this.execute(() =>
      this.supabase!.from('service_areas')
        .insert({
          ...input,
          tenant_id: tenantId,
          city: input.city.trim(),
          uf: input.uf.toUpperCase(),
          status: input.status ?? 'draft',
        })
        .select('*')
        .single(),
    );
  }

  async update(
    tenantId: string,
    id: string,
    input: Partial<Omit<ServiceAreaInput, 'tenant_id'>>,
  ): Promise<ServiceArea> {
    return this.execute(() =>
      this.supabase!.from('service_areas')
        .update({
          ...input,
          ...(input.city ? { city: input.city.trim() } : {}),
          ...(input.uf ? { uf: input.uf.toUpperCase() } : {}),
        })
        .eq('tenant_id', tenantId)
        .eq('id', id)
        .select('*')
        .single(),
    );
  }

  async updateStatus(
    tenantId: string,
    id: string,
    status: ServiceAreaStatus,
  ): Promise<ServiceArea> {
    const updated = await this.update(
      tenantId,
      id,
      status === 'published' ? { status } : { status },
    );
    if (status === 'published' && !updated.published_by_person_id) {
      throw new Error(
        'O backend não confirmou a autoria auditável da publicação. A área não foi considerada publicada pela interface.',
      );
    }
    return updated;
  }

  async remove(tenantId: string, id: string): Promise<void> {
    await this.execute(() =>
      this.supabase!.from('service_areas')
        .delete()
        .eq('tenant_id', tenantId)
        .eq('id', id),
    );
  }
}

export const serviceAreasRepository = new ServiceAreasRepository();

function normalizePublicRegionalMunicipality(
  row: unknown,
): PublicRegionalMunicipality {
  if (!row || typeof row !== 'object') {
    throw new Error('O catálogo regional retornou um município inválido.');
  }
  const record = row as Record<string, unknown>;
  if (
    typeof record.is_headquarters !== 'boolean' ||
    typeof record.display_order !== 'number'
  ) {
    throw new Error(
      'O catálogo regional retornou campos inválidos para o município.',
    );
  }
  return {
    id: requiredString(record.municipality_id, 'municipality_id'),
    city: requiredString(record.city, 'city'),
    uf: requiredString(record.uf, 'uf'),
    slug: requiredString(record.slug, 'slug'),
    isHeadquarters: record.is_headquarters,
    displayOrder: record.display_order,
  };
}

function normalizePublicRegionalCoverage(row: unknown): PublicRegionalCoverage {
  if (!row || typeof row !== 'object') {
    throw new Error('A view de cobertura regional retornou uma área inválida.');
  }
  const record = row as Record<string, unknown>;
  if (typeof record.is_headquarters !== 'boolean') {
    throw new Error(
      'A view de cobertura regional retornou um indicador de sede inválido.',
    );
  }
  return {
    id: requiredString(record.area_id, 'area_id'),
    municipalityId: optionalString(record.municipality_id),
    city: requiredString(record.city, 'city'),
    uf: requiredString(record.uf, 'uf'),
    slug: optionalString(record.slug),
    isHeadquarters: record.is_headquarters,
    serviceId: requiredString(record.service_id, 'service_id'),
    serviceName: requiredString(record.service_name, 'service_name'),
    serviceSlug: requiredString(record.service_slug, 'service_slug'),
    headline: optionalString(record.headline),
    description: requiredString(record.description, 'description'),
    seoTitle: optionalString(record.seo_title),
    seoDescription: optionalString(record.seo_description),
    publishedAt: optionalString(record.published_at),
  };
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `A view regional retornou o campo obrigatório "${field}" inválido.`,
    );
  }
  return value;
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function normalizeServiceArea(row: Record<string, unknown>): ServiceArea {
  const asString = (value: unknown): string | null =>
    typeof value === 'string' ? value : null;
  const highlights = Array.isArray(row.highlights)
    ? row.highlights.filter(
        (value): value is string => typeof value === 'string',
      )
    : [];
  return {
    id: String(row.id),
    tenant_id: String(row.tenant_id),
    service_id: String(row.service_id),
    city: asString(row.city) ?? '',
    uf: asString(row.uf) ?? '',
    headline: asString(row.headline),
    description: asString(row.description),
    highlights,
    seo_title: asString(row.seo_title),
    seo_description: asString(row.seo_description),
    status:
      row.status === 'published' || row.status === 'archived'
        ? row.status
        : 'draft',
    published_at: asString(row.published_at),
    published_by_person_id: asString(row.published_by_person_id),
    created_by_person_id: asString(row.created_by_person_id),
    created_at: asString(row.created_at) ?? '',
    updated_at: asString(row.updated_at) ?? '',
  };
}
