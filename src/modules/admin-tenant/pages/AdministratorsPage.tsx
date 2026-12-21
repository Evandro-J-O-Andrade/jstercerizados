/**
 * AdministratorsPage — Gestão de administradores para o proprietário.
 *
 * Permite visualizar e gerenciar administradores do ambiente.
 * Acesso restrito ao perfil de proprietário.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, Pencil, Shield, UserPlus } from 'lucide-react';
import { EmptyState } from '@/components/fallback';
import { Button, Input } from '@/components/ui';
import { useAccount } from '@/contexts/AccountContext';
import { useAuth } from '@/contexts/AuthContext';
import { peopleRepository } from '@/repositories/people.repository';
import {
  roleAssignmentRepository,
  type TenantAdministrator,
} from '@/repositories/role-assignment.repository';
import { roleRepository } from '@/repositories/role.repository';
import type { Role } from '@/types/domain/role';

interface AdminRow {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  joinedAt: string;
}

export function formatTenantAdministratorError(error: Error): string {
  const message = error.message || '';
  if (
    /PGRST202|42883|list_tenant_administrators.*(does not exist|schema cache)/i.test(
      message,
    )
  ) {
    return 'Gestão de administradores aguarda a migration RPC aprovada no Supabase; nenhuma alteração foi executada.';
  }
  return message || 'Não foi possível concluir a operação administrativa.';
}

export function mapAdministratorRow(
  person: {
    id: string;
    full_name: string | null;
    email: string | null;
    status: string | null;
    created_at: string | null;
  },
  role = 'Administrador',
): AdminRow {
  return {
    id: person.id,
    name: person.full_name?.trim() || 'Pessoa sem nome informado',
    email: person.email?.trim() || 'E-mail não informado',
    role,
    status: person.status === 'active' ? 'active' : 'inactive',
    joinedAt: person.created_at ?? '',
  };
}

export function mapTenantAdministratorRow(row: TenantAdministrator): AdminRow {
  return {
    id: row.person_id,
    name: row.full_name?.trim() || 'Pessoa sem nome informado',
    email: row.email?.trim() || 'E-mail não informado',
    role: row.role_name,
    status: row.person_status === 'active' ? 'active' : 'inactive',
    joinedAt: '',
  };
}

export function isEffectiveAdministratorAssignment(
  assignment: {
    person_id?: string;
    tenant_id?: string | null;
    expires_at?: string | null;
    role: { name: string; scope: 'global' | 'tenant' | null } | null;
  },
  tenantId: string,
  now = new Date(),
): boolean {
  if (
    !assignment.role ||
    !['admin_master', 'tenant_admin'].includes(assignment.role.name)
  )
    return false;
  if (assignment.expires_at && new Date(assignment.expires_at) <= now)
    return false;
  if (assignment.role.name === 'admin_master') {
    return assignment.role.scope === 'global' && assignment.tenant_id == null;
  }
  return (
    assignment.role.scope === 'tenant' && assignment.tenant_id === tenantId
  );
}

export default function AdministratorsPage() {
  const { permissions, isAdminMaster, currentTenantId } = useAuth();
  const { identity } = useAccount();
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [eligiblePeople, setEligiblePeople] = useState<
    Array<{ id: string; full_name: string; email: string | null }>
  >([]);
  const [tenantRoles, setTenantRoles] = useState<Role[]>([]);
  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const hasPermission = permissions.some(
    (p: any) => p.name === 'owner.administrators.read',
  );
  const canManage =
    isAdminMaster ||
    permissions.some((p: any) => p.name === 'owner.administrators.manage');
  const optionRoles = useMemo(
    () =>
      tenantRoles.filter(
        (role) => role.scope === 'tenant' && role.name !== 'admin_master',
      ),
    [tenantRoles],
  );

  useEffect(() => {
    if ((!hasPermission && !isAdminMaster) || !currentTenantId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void roleAssignmentRepository
      .listTenantAdministrators(currentTenantId)
      .then((result) => {
        if (cancelled) return;
        if (result.error) {
          setError(formatTenantAdministratorError(result.error));
          setAdmins([]);
          return;
        }
        setAdmins(result.data.map(mapTenantAdministratorRow));
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? formatTenantAdministratorError(cause)
              : 'Não foi possível carregar os administradores.',
          );
          setAdmins([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentTenantId, hasPermission, isAdminMaster]);

  useEffect(() => {
    if (!canManage || !currentTenantId) return;
    let cancelled = false;
    void Promise.all([
      peopleRepository.findEligiblePeople(currentTenantId),
      roleRepository.findAll(currentTenantId),
    ])
      .then(([people, roles]) => {
        if (cancelled) return;
        setEligiblePeople(people);
        setTenantRoles(roles);
      })
      .catch((cause) => {
        if (!cancelled)
          setError(
            cause instanceof Error
              ? formatTenantAdministratorError(cause)
              : 'Não foi possível carregar opções administrativas.',
          );
      });
    return () => {
      cancelled = true;
    };
  }, [canManage, currentTenantId]);

  const reload = async () => {
    if (!currentTenantId) return;
    const result =
      await roleAssignmentRepository.listTenantAdministrators(currentTenantId);
    if (result.error) setError(formatTenantAdministratorError(result.error));
    else setAdmins(result.data.map(mapTenantAdministratorRow));
  };

  const inviteExistingPerson = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentTenantId || !selectedPersonId || !selectedRoleId) {
      setError('Selecione uma pessoa já cadastrada e um papel de tenant.');
      return;
    }
    setActionLoading(true);
    setError(null);
    setNotice(null);
    const result = await roleAssignmentRepository.inviteTenantMember({
      tenantId: currentTenantId,
      personId: selectedPersonId,
      roleId: selectedRoleId,
    });
    setActionLoading(false);
    if (result.error) {
      setError(formatTenantAdministratorError(result.error));
      return;
    }
    setNotice(
      'Pessoa vinculada ao tenant. Nenhum usuário Auth ou e-mail foi criado por esta operação.',
    );
    setSelectedPersonId('');
    setSelectedRoleId('');
    setShowInvite(false);
    await reload();
  };

  const saveProfile = async (admin: AdminRow) => {
    if (!currentTenantId || !editingName.trim()) {
      setError('O nome não pode ficar vazio.');
      return;
    }
    setActionLoading(true);
    setError(null);
    const updateError =
      await roleAssignmentRepository.updateTenantMemberProfile(
        currentTenantId,
        admin.id,
        editingName.trim(),
      );
    setActionLoading(false);
    if (updateError) {
      setError(formatTenantAdministratorError(updateError));
      return;
    }
    setNotice('Nome atualizado após confirmação do backend.');
    setEditingId(null);
    await reload();
  };

  if (!hasPermission && !isAdminMaster) {
    return (
      <div className="p-6 text-center">
        <Shield className="text-destructive mx-auto mb-2 h-8 w-8" />
        <h2 className="text-foreground text-lg font-semibold">
          Acesso não autorizado
        </h2>
        <p className="text-muted-foreground">
          Você não possui permissão para visualizar administradores.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-foreground text-2xl font-bold">
            Administradores
          </h2>
          <p className="text-muted-foreground">
            Gerencie os administradores do ambiente {identity.contextLabel}.
          </p>
        </div>
        {canManage && (
          <Button
            type="button"
            size="sm"
            leftIcon={<UserPlus className="h-4 w-4" />}
            onClick={() => {
              setShowInvite((value) => !value);
              setError(null);
            }}
          >
            Adicionar pessoa existente
          </Button>
        )}
      </section>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {showInvite && canManage && (
        <form
          onSubmit={inviteExistingPerson}
          className="border-border bg-card space-y-4 rounded-lg border p-6 shadow-sm"
        >
          <div>
            <h3 className="text-foreground text-lg font-semibold">
              Vincular pessoa já cadastrada
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Esta operação cria o vínculo administrativo previsto pela RPC. Ela
              não cria usuário Auth nem envia e-mail.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-muted-foreground text-sm font-medium">
              Pessoa
              <select
                className="border-input bg-surface text-foreground mt-1.5 w-full rounded-lg border px-4 py-2.5"
                value={selectedPersonId}
                onChange={(event) => setSelectedPersonId(event.target.value)}
              >
                <option value="">Selecione uma pessoa</option>
                {eligiblePeople.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.full_name} {person.email ? `— ${person.email}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-muted-foreground text-sm font-medium">
              Papel de tenant
              <select
                className="border-input bg-surface text-foreground mt-1.5 w-full rounded-lg border px-4 py-2.5"
                value={selectedRoleId}
                onChange={(event) => setSelectedRoleId(event.target.value)}
              >
                <option value="">Selecione um papel permitido</option>
                {optionRoles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowInvite(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" size="sm" loading={actionLoading}>
              Vincular
            </Button>
          </div>
        </form>
      )}

      <div className="border-border bg-card rounded-lg border p-6 shadow-sm">
        {error && (
          <div className="border-destructive/35 bg-destructive/10 mb-4 flex items-start gap-3 rounded-xl border p-4 text-sm">
            <AlertCircle
              aria-hidden="true"
              className="text-destructive mt-0.5 size-4 shrink-0"
            />
            <p>Consulta não concluída: {error}</p>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="divide-border min-w-full divide-y">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold uppercase">
                  Nome
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold uppercase">
                  E-mail
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold uppercase">
                  Cargo
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold uppercase">
                  Status
                </th>
                <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold uppercase">
                  Vigência
                </th>
                <th className="text-muted-foreground px-4 py-3 text-right text-xs font-semibold uppercase">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center">
                    <Loader2
                      aria-hidden="true"
                      className="text-muted-foreground mx-auto h-6 w-6 animate-spin"
                    />
                    <p className="text-muted-foreground mt-2 text-sm">
                      Carregando administradores autorizados…
                    </p>
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center">
                    <EmptyState
                      title="Nenhum administrador cadastrado"
                      description="A consulta tenant-scoped não retornou administradores ativos neste ambiente."
                    />
                  </td>
                </tr>
              ) : (
                admins.map((a) => (
                  <tr
                    key={a.id}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="text-foreground px-4 py-3 text-sm font-medium">
                      {editingId === a.id ? (
                        <div className="flex min-w-64 items-center gap-2">
                          <Input
                            value={editingName}
                            onChange={(event) =>
                              setEditingName(event.target.value)
                            }
                            aria-label="Nome do administrador"
                          />
                          <Button
                            type="button"
                            size="sm"
                            loading={actionLoading}
                            onClick={() => void saveProfile(a)}
                          >
                            Salvar
                          </Button>
                        </div>
                      ) : (
                        a.name
                      )}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-sm">
                      {a.email}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-sm">
                      {a.role}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-sm">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                          a.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-sm">
                      {a.status === 'active' ? 'Vigente' : 'Inativa'}
                    </td>
                    <td className="px-4 py-3 text-right text-sm">
                      {canManage && editingId !== a.id ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          leftIcon={<Pencil className="h-4 w-4" />}
                          onClick={() => {
                            setEditingId(a.id);
                            setEditingName(a.name);
                            setError(null);
                          }}
                        >
                          Editar nome
                        </Button>
                      ) : (
                        <span
                          className="text-muted-foreground"
                          title="Revogação depende de assignment_id na RPC de listagem"
                        >
                          Revogação indisponível
                        </span>
                      )}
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
