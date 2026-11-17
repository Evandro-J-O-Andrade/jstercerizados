import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');

describe('Bunker media fixes (static regression)', () => {
  it('media-upload valida assinaturas reais de PNG/JPEG/WebP e faz dedupe por entidade', () => {
    const code = read('supabase/functions/media-upload/index.ts');
    expect(code).toMatch(/declaredMime === 'image\/webp'/);
    expect(code).toMatch(/riffOk/);
    expect(code).toMatch(/webpOk/);
    expect(code).toMatch(
      /header\[0\] === 0xff && header\[1\] === 0xd8 && header\[2\] === 0xff/,
    );
    expect(code).toMatch(/\.eq\('entity_type', entityType\)/);
    expect(code).toMatch(/\.eq\('entity_id', entityId\)/);
    expect(code).toMatch(/BUCKET_SIZE_LIMITS/);
    expect(code).toMatch(/title:\s*title/);
    expect(code).toMatch(/description:\s*description/);
  });

  it('media-admin aceita tenant_id explícito e valida entidade/tenant do asset', () => {
    const code = read('supabase/functions/media-admin/index.ts');
    expect(code).toMatch(/requestedTenantId/);
    expect(code).toMatch(/tenant_id: requestedTenantId/);
    expect(code).toMatch(/Mídia não pertence ao tenant do usuário/);
    expect(code).toMatch(/Mídia não pertence à entidade informada/);
    expect(code).toMatch(/person: 'people\.media'/);
  });

  it('cliente envia tenant/metadados e propaga falhas reais', () => {
    const hook = read('src/hooks/useMediaUpload.ts');
    expect(hook).toMatch(/formData\.append\('tenant_id', tenantId\)/);
    expect(hook).toMatch(/props\.altText/);
    expect(hook).toMatch(/Entidade não definida para upload/);
    expect(hook).toMatch(/throw/);
    const picker = read('src/components/media/MediaPicker.tsx');
    expect(picker).toMatch(/tenantId=\{tenantId\}/);
    expect(picker).toMatch(/Buscar ativos existentes/);
  });
});
