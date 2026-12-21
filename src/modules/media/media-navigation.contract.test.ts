import { describe, expect, it } from 'vitest';
import { getCellSidebarEntries } from '@/components/navigation/cell-navigation-model';
import { mediaCellContract } from './cellContract';
import { MEDIA_PERMISSIONS } from './permissions';

describe('célula media: navegação e autorização efetiva', () => {
  it('mantém CMS, SEO e Manifest como caminhos relativos', () => {
    expect(mediaCellContract.routes.map((route) => route.path)).toEqual(
      expect.arrayContaining(['cms', 'seo', 'manifest']),
    );
    expect(
      mediaCellContract.routes
        .filter((route) => ['cms', 'seo', 'manifest'].includes(route.path))
        .every((route) => !route.path.startsWith('/')),
    ).toBe(true);
  });

  it('exibe os três destinos somente quando cada grant efetivo existe', () => {
    const grants = new Set([
      MEDIA_PERMISSIONS.dashboardRead,
      MEDIA_PERMISSIONS.cmsManage,
      MEDIA_PERMISSIONS.seoManage,
      MEDIA_PERMISSIONS.manifestManage,
    ]);

    const entries = getCellSidebarEntries(mediaCellContract, grants);
    expect(entries.map((entry) => entry.path)).toEqual(
      expect.arrayContaining([
        '/dashboard/media/cms',
        '/dashboard/media/seo',
        '/dashboard/media/manifest',
      ]),
    );
  });

  it('nega os destinos quando os grants não estão presentes', () => {
    const entries = getCellSidebarEntries(
      mediaCellContract,
      new Set([MEDIA_PERMISSIONS.dashboardRead]),
    );
    expect(entries.map((entry) => entry.path)).not.toEqual(
      expect.arrayContaining([
        '/dashboard/media/cms',
        '/dashboard/media/seo',
        '/dashboard/media/manifest',
      ]),
    );
  });
});
