import { describe, expect, it } from 'vitest';
import {
  RegionalViewUnavailableError,
  ServiceAreasRepository,
  ServiceAreasUnavailableError,
} from './service-areas.repository';

function chain(result: { data: unknown; error: unknown }) {
  const builder = {
    select: () => builder,
    eq: () => builder,
    order: () => builder,
    insert: () => builder,
    update: () => builder,
    delete: () => builder,
    single: () => builder,
    then: (resolve: (value: typeof result) => unknown) =>
      Promise.resolve(resolve(result)),
  };
  return builder;
}

describe('ServiceAreasRepository', () => {
  it('converte tabela ausente em indisponibilidade explícita', async () => {
    const client = {
      from: () => chain({ data: null, error: { code: 'PGRST205' } }),
    };
    const repository = new ServiceAreasRepository(client as never);

    await expect(repository.findByTenant('tenant-1')).rejects.toBeInstanceOf(
      ServiceAreasUnavailableError,
    );
  });

  it('consulta o catálogo público sem acessar a tabela privada de municípios', async () => {
    let relation = '';
    let selectedColumns = '';
    const client = {
      from: (name: string) => {
        relation = name;
        const builder = chain({
          data: [
            {
              municipality_id: 'municipality-1',
              city: 'Poá',
              uf: 'SP',
              slug: 'poa',
              is_headquarters: true,
              display_order: 1,
            },
          ],
          error: null,
        });
        const select = builder.select;
        builder.select = ((columns: string) => {
          selectedColumns = columns;
          return select.call(builder);
        }) as typeof builder.select;
        return builder;
      },
    };
    const repository = new ServiceAreasRepository(client as never);

    await expect(repository.findPublicMunicipalities()).resolves.toEqual([
      {
        id: 'municipality-1',
        city: 'Poá',
        uf: 'SP',
        slug: 'poa',
        isHeadquarters: true,
        displayOrder: 1,
      },
    ]);
    expect(relation).toBe('public_regional_municipalities_v1');
    expect(selectedColumns).toContain('municipality_id');
  });

  it('consulta cobertura somente pela view pública e mapeia o contrato regional', async () => {
    let relation = '';
    let serviceFilter: unknown[] | undefined;
    const client = {
      from: (name: string) => {
        relation = name;
        const builder = chain({
          data: [
            {
              area_id: 'area-1',
              municipality_id: 'municipality-1',
              city: 'Poá',
              uf: 'SP',
              slug: 'poa',
              is_headquarters: true,
              service_id: 'service-1',
              service_name: 'Recrutamento e Seleção',
              service_slug: 'recrutamento-e-selecao',
              headline: 'Atendimento regional',
              description: 'Descrição aprovada',
              seo_title: 'Título SEO',
              seo_description: 'Descrição SEO',
              published_at: null,
            },
          ],
          error: null,
        });
        const eq = builder.eq;
        builder.eq = ((column: string, value: unknown) => {
          serviceFilter = [column, value];
          return eq.call(builder, column, value);
        }) as typeof builder.eq;
        return builder;
      },
    };
    const repository = new ServiceAreasRepository(client as never);

    await expect(
      repository.findPublishedByServiceAndRegion('service-1', 'poa-sp'),
    ).resolves.toMatchObject({
      id: 'area-1',
      municipalityId: 'municipality-1',
      city: 'Poá',
      serviceId: 'service-1',
      serviceName: 'Recrutamento e Seleção',
      description: 'Descrição aprovada',
    });
    expect(relation).toBe('public_regional_coverage_v1');
    expect(serviceFilter).toEqual(['service_id', 'service-1']);
  });

  it('distingue view de catálogo ausente de falha de conexão', async () => {
    const missingView = new ServiceAreasRepository({
      from: () => chain({ data: null, error: { code: 'PGRST205' } }),
    } as never);
    await expect(missingView.findPublicMunicipalities()).rejects.toMatchObject({
      code: 'REGIONAL_VIEW_UNAVAILABLE',
      resource: 'municipality-catalog',
    } satisfies Partial<RegionalViewUnavailableError>);

    const connectionFailure = new ServiceAreasRepository({
      from: () =>
        chain({
          data: null,
          error: { code: 'PGRST000', message: 'connection failed' },
        }),
    } as never);
    await expect(
      connectionFailure.findPublicMunicipalities(),
    ).rejects.toMatchObject({
      code: 'PGRST000',
    });
  });

  it('normaliza UF e município antes de persistir', async () => {
    let inserted: Record<string, unknown> | undefined;
    const client = {
      from: () => {
        const builder = chain({
          data: { id: 'area-1' },
          error: null,
        });
        const insert = builder.insert;
        builder.insert = (value?: Record<string, unknown>) => {
          inserted = value;
          return insert.call(builder, value);
        };
        return builder;
      },
    };
    const repository = new ServiceAreasRepository(client as never);

    await repository.create('tenant-1', {
      service_id: 'service-1',
      city: '  Poá ',
      uf: 'sp',
    });

    expect(inserted).toMatchObject({
      tenant_id: 'tenant-1',
      city: 'Poá',
      uf: 'SP',
      status: 'draft',
    });
  });

  it('não envia campos de auditoria ou published_at ao mudar status', async () => {
    let updated: Record<string, unknown> | undefined;
    const client = {
      from: () => {
        const builder = chain({
          data: {
            id: 'area-1',
            tenant_id: 'tenant-1',
            service_id: 'service-1',
            city: 'Poá',
            uf: 'SP',
            status: 'published',
            published_at: '2026-12-13T00:00:00Z',
            published_by_person_id: 'person-1',
            created_by_person_id: 'person-1',
            created_at: '',
            updated_at: '',
            highlights: [],
            headline: null,
            description: 'Conteúdo',
            seo_title: null,
            seo_description: null,
          },
          error: null,
        });
        const update = builder.update;
        builder.update = (value?: Record<string, unknown>) => {
          updated = value;
          return update.call(builder, value);
        };
        return builder;
      },
    };
    const repository = new ServiceAreasRepository(client as never);

    await repository.updateStatus('tenant-1', 'area-1', 'published');

    expect(updated).toEqual({ status: 'published' });
  });
});
