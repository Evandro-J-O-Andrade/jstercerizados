import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const edge = readFileSync(
  'supabase/functions/media-reconcile/index.ts',
  'utf8',
);

describe('MIDAS P1 reconciliation contract', () => {
  it('matches storage objects and media_assets by exact bucket/path', () => {
    expect(edge).toContain("eq('bucket_id', 'public-media')");
    expect(edge).toContain('const catalog = new Set');
    expect(edge).toContain('asset.storage_path');
    expect(edge).toContain("action === 'list_unregistered'");
  });

  it('requires admin authorization and explicit entity metadata before cataloging', () => {
    expect(edge).toContain("rpc('is_admin_master')");
    expect(edge).toContain("action !== 'catalog'");
    expect(edge).toContain('entity_tenant_mismatch');
    expect(edge).toContain('altText');
    expect(edge).toContain('alreadyCataloged');
    expect(edge).toContain('storage.objects');
  });

  it('does not delete or move Storage objects', () => {
    expect(edge).not.toContain('.remove(');
    expect(edge).not.toContain('.move(');
  });
});
