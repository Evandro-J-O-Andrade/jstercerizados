import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { PageLoader } from '@/components/ui/PageLoader';
import { Button } from '@/components/ui/Button';
import {
  carryReturnTo,
  isGlobalAdminRoute,
  isGlobalRoute,
  isTenantSelectionPath,
} from '@/core/routing/access-policy';

interface AuthRouteProps {
  children: React.ReactNode;
}

/**
 * Estado explícito para Admin Master sem tenant e sem membership.
 *
 * Não redireciona para a área global (isso seria um redirecionamento
 * silencioso) e não renderiza a rota tenant-scoped (isso violaria o isolamento).
 * A saída oferecida é uma rota global explícita.
 */
function TenantContextRequiredState() {
  return (
    <main className="bg-background flex min-h-dvh items-center justify-center px-4 py-10">
      <section
        role="alert"
        data-testid="tenant-context-required"
        className="bg-card border-border w-full max-w-xl rounded-2xl border p-6 text-center shadow-sm sm:p-8"
      >
        <h1 className="text-foreground text-xl font-bold">
          Contexto de organização necessário
        </h1>
        <p className="text-muted-foreground mt-3 text-sm leading-6">
          Esta área exige uma organização (tenant) ativa e autorizada. Não há
          contexto selecionado para esta sessão e não foi possível encaminhar
          para seleção automática. Selecione um tenant autorizado ou acesse uma
          rota global permitida.
        </p>
        <Button variant="primary" size="lg" className="mt-6" to="/dashboard/global">
          Acessar a Central Global
        </Button>
      </section>
    </main>
  );
}

export function AuthRoute({ children }: AuthRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    person,
    firstLoginState,
    legalAcceptances,
    recoveryMode,
    tenantMemberships,
    currentTenantId,
    isAdminMaster,
    isCandidate,
  } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader />;
  }

  if (!isAuthenticated || !person) {
    return (
      <Navigate
        to="/login"
        replace
        state={carryReturnTo(location.state, location)}
      />
    );
  }

  if (recoveryMode) {
    return <Navigate to="/redefinir-senha" replace />;
  }

  if (firstLoginState?.must_change_password) {
    return <Navigate to="/primeiro-acesso/senha" replace />;
  }

  const hasAcceptedTerms = legalAcceptances.some(
    (a) => a.document_type === 'terms',
  );

  const termsVersion = firstLoginState?.terms_version;
  const hasTermsInFirstLogin = Boolean(termsVersion);

  const termsAccepted = hasAcceptedTerms || hasTermsInFirstLogin;

  if (!termsAccepted) {
    return <Navigate to="/auth/terms" replace />;
  }

  const welcomeCompleted = Boolean(firstLoginState?.welcome_completed_at);

  if (!welcomeCompleted) {
    return <Navigate to="/auth/welcome" replace />;
  }

  const hasMembership = Array.isArray(tenantMemberships)
    ? tenantMemberships.length > 0
    : false;

  // Usuários corporativos exigem membership ativa; Candidatos e Admin Master global são isentos
  if (!hasMembership && !isAdminMaster && !isCandidate) {
    return <Navigate to="/onboarding" replace />;
  }

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const tenantSelectionRoute = isTenantSelectionPath(normalizedPath);
  const globalAdminRoute = isGlobalAdminRoute(normalizedPath, isAdminMaster);
  // Preserva o destino original: se a navegação já carrega `from`, ele é mantido.
  const returnState = carryReturnTo(location.state, location);

// Admin Master sem tenant em rota tenant-scoped: exigir contexto explícito.
  // Com memberships, encaminha para seleção preservando o destino original.
  // Sem memberships, exibe estado explícito — nunca redirect silencioso para
  // a área Admin Master.
  if (
    isAdminMaster &&
    !currentTenantId &&
    normalizedPath.startsWith('/dashboard') &&
    !globalAdminRoute
  ) {
    if (import.meta.env.DEV) {
      console.debug('[AuthRoute] Admin Master sem tenant em rota tenant-scoped', {
        path: normalizedPath,
        hasMembership,
        returnState,
        globalAdminRoute,
        isGlobalRoute: isGlobalRoute(normalizedPath),
      });
    }
    if (hasMembership) {
      return (
        <Navigate to="/selecionar-tenant" replace state={returnState} />
      );
    }
    return <TenantContextRequiredState />;
  }

  // Demais perfis com membership ativa também exigem tenant explícito antes de
  // acessar qualquer rota tenant-scoped.
  if (
    hasMembership &&
    !currentTenantId &&
    !tenantSelectionRoute &&
    !globalAdminRoute
  ) {
    return (
      <Navigate to="/selecionar-tenant" replace state={returnState} />
    );
  }

  return <>{children}</>;
}

