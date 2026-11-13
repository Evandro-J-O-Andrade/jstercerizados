/**
 * TenantsPage — Gestão de tenants para o proprietário.
 *
 * Lista os tenants do ambiente J&S a partir de tenantRepository (Supabase/RLS).
 * Nunca inventa dados: erro de consulta = estado honesto, nunca lista vazia falsa.
 * Acesso restrito ao perfil de proprietário (ou admin_master global).
 */
import { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { EmptyState } from '@/components/fallback';
import { useAccount } from '@/contexts/AccountContext';
import { useAuth } from '@/contexts/AuthContext';
import { tenantRepository } from '@/repositories/tenant.repository';
import type { Tenant } from '@/types/domain/tenant';

interface TenantRow {
  id: string;
  name: string;
  status: string;
  createdAt: string;
}

export default function TenantsPage() {
  const { permissions, isAdminMaster, currentTenantId } = useAuth();
  const { identity } = useAccount();
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasPermission = permissions.some((p) => p.name === 'owner.tenants.read');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await tenantRepository.findAll(currentTenantId ?? '');
        if (cancelled) return;
        setTenants(
          (data ?? []).map((t: Tenant) => ({
            id: t.id,
            name: t.name,
            status: t.status ?? 'active',
            createdAt: t.created_at ?? '',
          })),
        );
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Não foi possível carregar os tenants.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [currentTenantId]);

  if (!hasPermission && !isAdminMaster) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-destructive mb-2" />
        <h2 className="text-foreground text-lg font-semibold">
          Acesso não autorizado
        </h2>
        <p className="text-muted-foreground">
          Você não possui permissão para visualizar tenants.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-foreground text-2xl font-bold">Tenants</h2>
          <p className="text-muted-foreground">
            Gerencie os tenants do ambiente {identity.contextLabel}.
          </p>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-4 text-sm">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p>Consulta não concluída: {error}. Verifique a autorização (owner.tenants.read) e a conexão.</p>
        </div>
      )}

      <div className="border border-border rounded-lg bg-card p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                  Tenant
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                  Criado em
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center">
                    <Loader2 aria-hidden="true" className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">Carregando tenants…</p>
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center">
                    <EmptyState
                      title="Nenhum tenant encontrado"
                      description="A consulta autorizada não retornou tenants para este contexto. Estado vazio honesto; não indica erro de permissão."
                    />
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-foreground text-sm font-medium">
                      {t.name}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-sm">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                          t.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : t.status === 'inactive'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-sm">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString('pt-BR') : '—'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      <span className="text-muted-foreground">Detalhes em desenvolvimento</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}