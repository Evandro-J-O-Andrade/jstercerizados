import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error script .mjs sem tipos — helpers puros exportados pelo reconciliador
import {
  buildManifest,
  classifyMedia,
  computeManifestEligibility,
  manifestExclusionReason,
  normalizeHash,
  PUBLIC_BUCKETS,
  sha256Hex,
} from '../../../scripts/media-reconciler.mjs';

/**
 * Reconciliador de mídia: classificação pura sobre media_assets (remoto:
 * 26 linhas, file_hash SHA-256, bucket public-media) + Storage + public/.
 * Buckets privados nunca entram no manifest público; vagas/ é congelado.
 *
 * Manifest v2 (fail-closed por publicação): bucket público NÃO basta —
 * só entra mídia selecionada pelas views públicas instaladas do tenant
 * js-empregos (serviço publicado; logo/hero de empresa pública; logo via
 * vaga publicada; imagem da vaga referenciada em jobs.metadata.imagem_url
 * com gates editoriais aprovados), com objeto existente e hash verificado.
 */

const H = (s: string) => createHash('sha256').update(s).digest('hex');
const h1 = H('bytes-1');
const h2 = H('bytes-2');

function row(over: Record<string, unknown> = {}) {
  return {
    id: 'a1',
    tenant_id: 'tenant-js',
    bucket_id: 'public-media',
    storage_path: 'servicos/banner.webp',
    file_url:
      'https://x/storage/v1/object/public/public-media/servicos/banner.webp',
    file_hash: h1,
    computedHash: h1,
    objectExists: true,
    mime_type: 'image/webp',
    width: 800,
    height: 450,
    alt_text: 'Banner',
    title: 'Título editorial',
    description: 'Descrição editorial',
    entity_type: 'service',
    entity_id: 'svc-1',
    sort_order: 0,
    created_at: '2026-01-01T00:00:00Z',
    ...over,
  };
}

/** Linha com elegibilidade de publicação carimbada (default: aprovada). */
function elig(over: Record<string, unknown> = {}) {
  return row({
    manifestEligibility: {
      eligible: true,
      channel: 'service-gallery',
      reason: null,
    },
    ...over,
  });
}

describe('normalizeHash / sha256Hex', () => {
  it('aceita sha256 puro e com prefixo, rejeita o resto', () => {
    expect(normalizeHash(h1.toUpperCase())).toBe(h1);
    expect(normalizeHash(`sha256:${h1}`)).toBe(h1);
    expect(normalizeHash('not-a-hash')).toBeNull();
    expect(normalizeHash(null)).toBeNull();
    expect(normalizeHash(42)).toBeNull();
  });

  it('sha256Hex confere com crypto', () => {
    expect(sha256Hex(Buffer.from('bytes-1'))).toBe(h1);
  });
});

describe('classifyMedia', () => {
  it('linha íntegra não gera findings', () => {
    const r = classifyMedia({
      rows: [row()],
      storageObjects: [
        { bucket: 'public-media', path: 'servicos/banner.webp' },
      ],
    });
    expect(r.summary).toMatchObject({
      rows: 1,
      publicRows: 1,
      missingObject: 0,
      hashMismatch: 0,
      missingAlt: 0,
    });
  });

  it('objeto ausente, hash divergente e hash ausente são separados', () => {
    const r = classifyMedia({
      rows: [
        row({ id: 'missing', objectExists: false }),
        row({ id: 'diverge', storage_path: 'b.webp', computedHash: h2 }),
        row({
          id: 'semhash',
          storage_path: 'c.webp',
          file_hash: null,
          computedHash: null,
        }),
      ],
    });
    expect(r.summary.missingObject).toBe(1);
    expect(r.summary.hashMismatch).toBe(1);
    expect(r.summary.hashMissing).toBe(1);
    expect(r.findings.hashMismatch[0]).toMatchObject({
      id: 'diverge',
      storedHash: h1,
      computedHash: h2,
    });
  });

  it('duplicidade real agrupa por hash calculado', () => {
    const r = classifyMedia({
      rows: [
        row({ id: 'x1' }),
        row({ id: 'x2', storage_path: 'copia.webp', alt_text: null }),
      ],
    });
    expect(r.summary.duplicateGroups).toBe(1);
    expect(r.summary.duplicateAssets).toBe(2);
    expect(r.summary.missingAlt).toBe(1);
  });

  it('órfão no Storage e arquivo só no código (sem vazar vagas/)', () => {
    const r = classifyMedia({
      rows: [row()],
      storageObjects: [
        { bucket: 'public-media', path: 'servicos/banner.webp' },
        { bucket: 'public-media', path: 'solto.webp' },
      ],
      localFiles: [
        { path: 'images/banner.webp', hash: h1 }, // casa por hash
        { path: 'images/novo.webp', hash: H('bytes-novo') }, // só no código
      ],
    });
    expect(r.findings.orphanObjects).toEqual(['public-media/solto.webp']);
    expect(r.findings.codeOnlyFiles).toEqual(['images/novo.webp']);
  });

  it('avatar sem vínculo é sinalizado; com avatar_url preenchido, não', () => {
    const objects = [{ bucket: 'avatars', path: 'u1.png' }];
    const unlinked = classifyMedia({
      rows: [],
      storageObjects: objects,
      peopleAvatars: [{ id: 'p1', avatarUrl: null }],
    });
    expect(unlinked.findings.unlinkedAvatarObjects).toEqual(['avatars/u1.png']);
    const linked = classifyMedia({
      rows: [],
      storageObjects: objects,
      peopleAvatars: [
        {
          id: 'p1',
          avatarUrl: 'https://x/storage/v1/object/public/avatars/u1.png',
        },
      ],
    });
    expect(linked.findings.unlinkedAvatarObjects).toEqual([]);
    expect(linked.summary.peopleWithAvatarUrl).toBe(1);
  });

  it('resumo do manifest conta elegíveis, canais e excluídos por razão', () => {
    const r = classifyMedia({
      rows: [
        elig({ id: 'ok' }),
        row({ id: 'sem-elegibilidade', storage_path: 'x.webp' }),
        elig({
          id: 'priv',
          bucket_id: 'private-documents',
          storage_path: 'doc.pdf',
        }),
      ],
    });
    expect(r.summary.manifestEligible).toBe(1);
    expect(r.summary.manifestExcluded).toBe(2);
    expect(r.summary.manifestChannels).toEqual({ 'service-gallery': 1 });
    expect(r.summary.manifestExcludedByReason).toMatchObject({
      'eligibility-unknown': 1,
      'private-bucket': 1,
    });
  });

  it('bucket privado é contado à parte e nunca vira missing/hash', () => {
    const r = classifyMedia({
      rows: [
        row({
          id: 'priv',
          bucket_id: 'private-documents',
          objectExists: false,
          computedHash: null,
          file_hash: null,
        }),
      ],
    });
    expect(r.summary.privateRows).toBe(1);
    expect(r.summary.missingObject).toBe(0);
    expect(r.summary.hashMissing).toBe(0);
    expect(PUBLIC_BUCKETS.has('private-documents')).toBe(false);
  });
});

describe('computeManifestEligibility', () => {
  const ctx = {
    tenantId: 'tenant-js',
    publishedServiceIds: ['svc-1'],
    publicCompanyIds: ['comp-1'],
    companyIdsWithPublishedJobs: ['comp-2'],
  };

  it('serviço publicado entra; serviço não publicado e outro tenant ficam fora', () => {
    const rows = [
      row({ id: 's1' }),
      row({ id: 's2', storage_path: 'draft.webp', entity_id: 'svc-draft' }),
      row({ id: 's3', storage_path: 'outro.webp', tenant_id: 'tenant-x' }),
    ];
    computeManifestEligibility(rows, ctx);
    expect(rows[0].manifestEligibility).toMatchObject({
      eligible: true,
      channel: 'service-gallery',
    });
    expect(rows[1].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'service-not-published',
    });
    expect(rows[2].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'other-tenant',
    });
  });

  it('empresa pública: só o logo selecionado (primary) e o hero selecionado entram', () => {
    const rows = [
      row({
        id: 'c-logo',
        entity_type: 'company',
        entity_id: 'comp-1',
        storage_path: 'logo.webp',
        is_primary: true,
        alt_text: null,
      }),
      row({
        id: 'c-extra',
        entity_type: 'company',
        entity_id: 'comp-1',
        storage_path: 'extra.webp',
        is_primary: false,
        alt_text: 'Foto da equipe',
      }),
      row({
        id: 'c-hero',
        entity_type: 'company',
        entity_id: 'comp-1',
        storage_path: 'hero.webp',
        is_primary: false,
        alt_text: 'Hero institucional',
        sort_order: 1,
      }),
    ];
    computeManifestEligibility(rows, ctx);
    expect(rows[0].manifestEligibility).toMatchObject({
      eligible: true,
      channel: 'company-logo',
    });
    expect(rows[1].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'company-media-not-selected-by-public-view',
    });
    expect(rows[2].manifestEligibility).toMatchObject({
      eligible: true,
      channel: 'company-hero',
    });
  });

  it('logo via vaga publicada entra pelo canal próprio', () => {
    const rows = [
      row({
        id: 'logo-job',
        entity_type: 'company',
        entity_id: 'comp-2',
        storage_path: 'logo2.webp',
        is_primary: true,
        alt_text: null,
      }),
    ];
    computeManifestEligibility(rows, ctx);
    expect(rows[0].manifestEligibility).toMatchObject({
      eligible: true,
      channel: 'company-logo-via-published-job',
    });
  });

  it('mídia de vaga entra só quando a vaga publicada a referencia em imagem_url e os gates passam', () => {
    const ctxJob = {
      tenantId: 'tenant-js',
      publishedServiceIds: [],
      publicCompanyIds: [],
      companyIdsWithPublishedJobs: [],
      publishedJobPublicImages: [
        {
          jobId: 'job-1',
          imageUrl: 'https://x/storage/v1/object/public/public-media/card.webp',
          metadata: {},
        },
        {
          jobId: 'job-2',
          imageUrl:
            'https://x/storage/v1/object/public/public-media/cartaz.webp',
          metadata: { approved_for_publication: false },
        },
      ],
    };
    const rows = [
      row({
        id: 'job-ok',
        entity_type: 'job',
        entity_id: 'job-1',
        storage_path: 'card.webp',
        file_url: 'https://x/storage/v1/object/public/public-media/card.webp',
      }),
      row({
        id: 'job-negada',
        entity_type: 'job',
        entity_id: 'job-2',
        storage_path: 'cartaz.webp',
        file_url: 'https://x/storage/v1/object/public/public-media/cartaz.webp',
      }),
      row({
        id: 'job-orfa',
        entity_type: 'job',
        entity_id: 'job-9',
        storage_path: 'solto.webp',
        file_url: 'https://x/storage/v1/object/public/public-media/solto.webp',
      }),
      row({
        id: 'job-cartaz',
        entity_type: 'job',
        entity_id: 'job-1',
        storage_path: 'poster.webp',
        file_url: 'https://x/storage/v1/object/public/public-media/card.webp',
        metadata: { image_kind: 'poster' },
      }),
    ];
    computeManifestEligibility(rows, ctxJob);
    expect(rows[0].manifestEligibility).toMatchObject({
      eligible: true,
      channel: 'job-image-published',
    });
    expect(rows[1].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'job-image-editorial-gate-denied',
    });
    expect(rows[2].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'job-image-not-published',
    });
    expect(rows[3].manifestEligibility).toMatchObject({
      eligible: false,
      reason: 'job-image-editorial-gate-denied',
    });
  });

  it('normalização canônica: origem com espaços é tratada igual (trim igual a job-media.ts)', () => {
    const ctxJob = {
      tenantId: 'tenant-js',
      publishedServiceIds: [],
      publicCompanyIds: [],
      companyIdsWithPublishedJobs: [],
      publishedJobPublicImages: [
        {
          jobId: 'job-a',
          imageUrl: 'https://x/u/1.webp',
          metadata: { source: '  banner_fornecido_pelo_proprietario  ' },
        },
        {
          jobId: 'job-b',
          imageUrl: 'https://x/u/2.webp',
          metadata: { source: 'banner_fornecido_pelo_proprietario' },
        },
      ],
    };
    const rows = [
      row({
        id: 'a',
        entity_type: 'job',
        entity_id: 'job-a',
        storage_path: '1.webp',
        file_url: 'https://x/u/1.webp',
      }),
      row({
        id: 'b',
        entity_type: 'job',
        entity_id: 'job-b',
        storage_path: '2.webp',
        file_url: 'https://x/u/2.webp',
      }),
    ];
    computeManifestEligibility(rows, ctxJob);
    expect(rows[0].manifestEligibility.reason).toBe(
      'job-image-editorial-gate-denied',
    );
    expect(rows[1].manifestEligibility.reason).toBe(
      'job-image-editorial-gate-denied',
    );
  });

  it('bucket privado e objeto sintetizado do Storage ficam fora', () => {
    const rows = [
      row({ id: 'priv', bucket_id: 'private-documents' }),
      row({
        id: 'synth',
        source: 'storage-list',
        tenant_id: undefined,
        entity_type: undefined,
        entity_id: undefined,
      }),
    ];
    computeManifestEligibility(rows, ctx);
    expect(rows[0].manifestEligibility.reason).toBe('private-bucket');
    expect(rows[1].manifestEligibility.reason).toBe(
      'unverified-storage-object',
    );
  });
});

describe('buildManifest', () => {
  it('fail-closed: sem elegibilidade carimbada, nada entra (mesmo com bucket/hash ok)', () => {
    const m = buildManifest([row()]);
    expect(m.assets).toEqual([]);
  });

  it('inclui aprovada verificada; exclui privada, ausente, hash divergente e não selecionada', () => {
    const m1 = buildManifest([
      elig({ storage_path: 'z.webp' }),
      elig({
        id: 'priv',
        bucket_id: 'private-documents',
        storage_path: 'doc.pdf',
      }),
      elig({ id: 'gone', storage_path: 'gone.webp', objectExists: false }),
      elig({ id: 'diverge', storage_path: 'diverge.webp', computedHash: h2 }),
      elig({
        id: 'nao-selecionada',
        storage_path: 'extra.webp',
        manifestEligibility: {
          eligible: false,
          channel: null,
          reason: 'company-media-not-selected-by-public-view',
        },
      }),
      elig({ id: 'a', storage_path: 'a.webp' }),
    ]);
    expect(
      m1.assets.map((a: { storagePath: string }) => a.storagePath),
    ).toEqual(['a.webp', 'z.webp']);
    expect(m1.assets[0]).toMatchObject({
      bucket: 'public-media',
      sha256: h1,
      channel: 'service-gallery',
    });
    expect(m1.version).toBe(2);
  });

  it('asset do manifest não expõe id da mídia, tenant, storedHash nem metadados internos', () => {
    const m = buildManifest([
      elig({ metadata: { uploaded_by: 'x', internal: true } }),
    ]);
    expect(Object.keys(m.assets[0]).sort()).toEqual(
      [
        'altText',
        'bucket',
        'channel',
        'description',
        'entityId',
        'entityType',
        'fileUrl',
        'height',
        'mimeType',
        'sha256',
        'storagePath',
        'title',
        'width',
      ].sort(),
    );
    expect(m.assets[0]).toMatchObject({
      title: 'Título editorial',
      description: 'Descrição editorial',
    });
  });

  it('manifestVersion é estável para o mesmo conteúdo e muda com ele', () => {
    const a = buildManifest([elig()]);
    const b = buildManifest([elig()]);
    const c = buildManifest([elig({ alt_text: 'Outro texto' })]);
    expect(a.manifestVersion).toBe(b.manifestVersion);
    expect(a.manifestVersion).not.toBe(c.manifestVersion);
    expect(a.manifestVersion).toMatch(/^[a-f0-9]{64}$/);
  });

  it('manifestExclusionReason separa publicação, objeto e hash', () => {
    expect(manifestExclusionReason(elig())).toBeNull();
    expect(manifestExclusionReason(elig({ objectExists: null }))).toBe(
      'object-missing-or-unverified',
    );
    expect(manifestExclusionReason(elig({ computedHash: h2 }))).toBe(
      'hash-not-verified',
    );
    expect(manifestExclusionReason(row())).toBe('eligibility-unknown');
  });
});

describe('contrato Realtime da proposta (anti-divergência)', () => {
  const sql = readFileSync(
    resolve(
      process.cwd(),
      'supabase/proposals/20261213000002_media_assets_realtime.sql',
    ),
    'utf8',
  );

  it('anon recebe INSERT/UPDATE somente do que a RLS torna público (serviço publicado)', () => {
    expect(sql).toMatch(/anon PODE receber hint somente das linhas/);
    expect(sql).toMatch(
      /INSERT\/UPDATE de media_assets de SERVIÇO PUBLICADO: anon recebe/,
    );
  });

  it('linhas restritas ao tenant não são entregues a outro tenant nem a anon', () => {
    expect(sql).toMatch(/esses hints NÃO são entregues/);
    expect(sql).toMatch(/hints dessa linha restrita não são entregues/);
  });

  it('DELETE é reconciliado por refetch autorizado + diff, sem depender do payload antigo', () => {
    expect(sql).toMatch(/DELETE: NÃO usar o payload/);
    expect(sql).toMatch(
      /RECONCILIAÇÃO: refetch autorizado \+ diff com o cache/,
    );
  });

  it('não existe exigência genérica de que anon nunca receba INSERT/UPDATE', () => {
    expect(sql).not.toMatch(/anon nunca recebe/i);
    expect(sql).not.toMatch(/anon NÃO recebe INSERT\/UPDATE/);
  });
});
