import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaAssetsRepository } from './media-assets.repository';

type QueryResult = { data: unknown[]; error: { message: string } | null };
type SupabaseClientArg = ConstructorParameters<typeof MediaAssetsRepository>[0];

function asSupabase(value: unknown): SupabaseClientArg {
  return value as SupabaseClientArg;
}

function createBuilder(result: QueryResult) {
  const builder = (() => builder) as Record<string, unknown> & (() => unknown);
  builder.select = vi.fn(() => builder);
  builder.eq = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.then = (resolve: (value: QueryResult) => void) => resolve(result);
  return builder;
}

describe('MediaAssetsRepository tenant scoping', () => {
  let builder: ReturnType<typeof createBuilder>;
  let from: ReturnType<typeof vi.fn>;
  let repository: MediaAssetsRepository;

  beforeEach(() => {
    builder = createBuilder({ data: [], error: null });
    from = vi.fn(() => builder);
    repository = new MediaAssetsRepository(asSupabase({ from }));
  });

  it('lists assets by the explicit active tenant', async () => {
    await repository.findAllByTenant('tenant-1');

    expect(from).toHaveBeenCalledWith('media_assets');
    expect(builder.eq).toHaveBeenCalledWith('tenant_id', 'tenant-1');
    expect(builder.order).toHaveBeenCalledWith('created_at', {
      ascending: false,
    });
  });

  it('does not query when the tenant is absent', async () => {
    await expect(repository.findAllByTenant('')).resolves.toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });

  it('keeps entity reads tenant-scoped', async () => {
    await repository.findByEntity('tenant-2', 'company', 'company-1');

    expect(builder.eq).toHaveBeenCalledWith('tenant_id', 'tenant-2');
    expect(builder.eq).toHaveBeenCalledWith('entity_type', 'company');
    expect(builder.eq).toHaveBeenCalledWith('entity_id', 'company-1');
  });
});
