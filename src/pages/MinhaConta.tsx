'use client';

import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Mail, Phone, Shield, Building2, Key, LogOut, Settings, UserRound, IdCard } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuth } from '@/contexts/AuthContext';
import { useAccount } from '@/contexts/AccountContext';
import { SEO } from '@/components/ui/SEO';
import { COMPANY } from '@/config';

export default function MinhaConta() {
  const { person, permissions, logout, isLoading } = useAuth();
  const { identity, availableMemberships } = useAccount();
  const navigate = useNavigate();

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  }, [navigate]);

  const handleLogout = useCallback(() => {
    void logout();
  }, [logout]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <div className="text-muted-foreground">Carregando sua conta…</div>
      </div>
    );
  }

  if (!person) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <div className="text-muted-foreground">Usuário não autenticado.</div>
      </div>
    );
  }

  const activeMembership = availableMemberships.find(
    (m) => m.status === 'active',
  );

  const getStatusBadge = (status: string) => {
    const base = 'rounded px-2 py-1 text-xs font-medium';
    switch (status) {
      case 'active':
        return `${base} border-green-100 bg-green-50 text-green-700`;
      case 'pending':
        return `${base} border-yellow-100 bg-yellow-50 text-yellow-700`;
      case 'inactive':
        return `${base} border-gray-100 bg-gray-50 text-gray-700`;
      default:
        return `${base} border-border bg-muted text-muted-foreground`;
    }
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Administrador',
      manager: 'Gerente',
      member: 'Membro',
      viewer: 'Visualizador',
      owner: 'Proprietário',
      candidato: 'Candidato',
      empresa: 'Empresa',
    };
    return labels[role] || role;
  };

  return (
    <>
      <SEO
        title={`Minha conta — ${COMPANY.name}`}
        description="Suas informações pessoais, papel e contexto de tenant"
        noindex
      />

      <div className="space-y-6 p-4 sm:p-6">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <nav className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" aria-label="Breadcrumb">
              <Link to="/dashboard" className="hover:text-foreground">
                Painel
              </Link>
              <span aria-hidden>/</span>
              <span className="text-foreground" aria-current="page">Conta</span>
            </nav>
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground">Minha conta</h1>
                <p className="text-sm text-muted-foreground">
                  Gerencie suas informações pessoais, visualize seu papel e contexto organizacional.
                </p>
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleBack}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden /> Voltar
          </Button>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                  <User className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Dados pessoais</h2>
                  <p className="text-sm text-muted-foreground">Informações do seu perfil de autenticação</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="text-muted-foreground h-4 w-4 shrink-0" />
                  <span className="text-foreground font-mono text-xs bg-muted px-2 py-1 rounded">{person.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <User className="text-muted-foreground h-4 w-4 shrink-0" />
                  <span className="text-foreground">{person.full_name}</span>
                </div>
                {person.phone && (
                  <div className="flex items-center gap-3 text-sm">
                    <Phone className="text-muted-foreground h-4 w-4 shrink-0" />
                    <span className="text-foreground font-mono text-xs bg-muted px-2 py-1 rounded">{person.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-3 text-sm">
                  <Shield className="text-muted-foreground h-4 w-4 shrink-0" />
                  <span className="text-foreground">
                    Status: <span className="font-medium capitalize">Conta ativa</span>
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <IdCard className="text-muted-foreground h-4 w-4 shrink-0" />
                  <span className="text-muted-foreground">ID do usuário:</span>
                  <span className="text-foreground font-mono text-xs bg-muted px-2 py-1 rounded">{person.id}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Settings className="text-muted-foreground h-4 w-4 shrink-0" />
                  <span className="text-muted-foreground">Criado em:</span>
                  <span className="text-foreground">
                    {new Date(person.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                  <Building2 className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Contexto organizacional</h2>
                  <p className="text-sm text-muted-foreground">Seu papel e vínculos no tenant ativo</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Shield className="text-muted-foreground h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-foreground text-sm font-medium">{identity.roleLabel || 'Usuário'}</p>
                    <p className="text-muted-foreground text-xs">
                      Escopo: {identity.roleScope === 'global' ? 'Global' : 'Tenant'}
                    </p>
                  </div>
                  <span className={getStatusBadge(identity.roleScope === 'global' ? 'active' : 'pending')}>
                    {identity.roleScope === 'global' ? 'Global' : 'Tenant'}
                  </span>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Building2 className="text-muted-foreground h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-foreground text-sm font-medium font-mono text-xs bg-muted px-2 py-1 rounded">
                      {activeMembership ? activeMembership.tenant_id : '—'}
                    </p>
                    <p className="text-muted-foreground text-xs">Tenant atual: {identity.tenantLabel}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Key className="text-muted-foreground h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-foreground text-sm font-medium">{permissions.length} permissão(ões) efetiva(s)</p>
                    <p className="text-muted-foreground text-xs">Baseado no papel e escopo atuais</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card className="p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="h-5 w-5 text-primary" aria-hidden />
                <h2 className="text-sm font-semibold text-foreground">Vínculos de tenant</h2>
              </div>
              <div className="space-y-2">
                {availableMemberships.length > 0 ? (
                  availableMemberships.map((membership) => (
                    <div
                      key={membership.id}
                      className="border-border flex items-center justify-between rounded border p-3 hover:bg-muted/50 transition-colors"
                    >
                      <div>
                        <p className="text-foreground text-sm font-medium">Tenant {membership.tenant_id}</p>
                        <p className="text-muted-foreground text-xs">Papel: {getRoleLabel(membership.membership_role)}</p>
                      </div>
                      <span className={getStatusBadge(membership.status)}>
                        {membership.status === 'active' ? 'Ativo' : membership.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="py-4 text-center">
                    <Building2 className="mx-auto h-8 w-8 text-muted-foreground/50" aria-hidden />
                    <p className="mt-2 text-muted-foreground text-sm">Nenhum vínculo de tenant ativo encontrado.</p>
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-5 sm:p-6 border-dashed">
              <div className="flex items-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-primary" aria-hidden />
                <h2 className="text-sm font-semibold text-foreground">Ações da conta</h2>
              </div>
              <p className="mb-4 text-xs text-muted-foreground">
                Gerencie suas preferências e segurança.
              </p>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/dashboard/configuracoes')}>
                  <Settings className="h-4 w-4" />
                  Configurações
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/dashboard/perfil')}>
                  <UserRound className="h-4 w-4" />
                  Meu perfil
                </Button>
                <Button variant="danger" className="w-full justify-start gap-2" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sair da conta
                </Button>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </>
  );
}