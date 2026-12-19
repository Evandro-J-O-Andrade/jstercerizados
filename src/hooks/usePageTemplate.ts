import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  pageTemplateRepository,
  type PageTemplateResolution,
} from '@/repositories/page-template.repository';

const EMPTY: PageTemplateResolution = {
  found: false,
  key: '',
  raw: null,
  resolved: null,
  vars: {},
  missing: [],
  error: null,
};

export type PageTemplateScope = 'public' | 'session';

function normalizeNullableUuid(
  value: string | null | undefined,
): string | null {
  const normalized = value?.trim();
  if (!normalized) return null;

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidPattern.test(normalized) ? normalized : null;
}

export function usePageTemplate(
  key: string,
  scope: PageTemplateScope = 'session',
): {
  data: PageTemplateResolution;
  loading: boolean;
} {
  const { person, currentTenantId, isAdminMaster } = useAuth();
  const personId =
    scope === 'public' || isAdminMaster
      ? null
      : normalizeNullableUuid(person?.id);
  const tenantId =
    scope === 'public' ? null : normalizeNullableUuid(currentTenantId);

  const [data, setData] = useState<PageTemplateResolution>({ ...EMPTY, key });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    pageTemplateRepository
      .resolve(key, personId, tenantId)
      .then((res) => {
        if (!alive) return;
        setData(res);
      })
      .catch((err) => {
        if (!alive) return;
        console.error('[PAGE_TEMPLATE:HOOK] error', err);
        setData({
          ...EMPTY,
          key,
          error:
            err instanceof Error ? err.message : 'Erro ao resolver template',
        });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [key, personId, tenantId]);

  return { data, loading };
}
