import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { PageLoader } from '@/components/ui/PageLoader';
import { Button } from '@/components/ui/Button';
import { Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { normalizeError } from '@/lib/error-normalizer';
import { hasPermission } from '@/utils/rbac';
import type { Role } from '@/types/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
  allowedPermissions?: string[];
  requireAdminMaster?: boolean;
  requireTenantAccess?: boolean;
  requireAnyRole?: boolean;
}

function hasRole(roles: Role[], roleName: string): boolean {
  return roles.some((r) => r.name === roleName);
}

/**
 * Caminhos da célula Candidato dentro do dashboard.
 *
 * O Candidato é uma célula de primeira classe do SaaS e sua home é
 * `/dashboard/candidato`. O hardlock de RBAC abaixo continua impedindo o
 * acesso ao restante de `/dashboard/*` (governança, financeiro, RH etc.),
 * que não pertencem ao escopo do candidato.
 */
export function isCandidatoCellPath(pathname: string): boolean {
  return (
    pathname === '/dashboard/candidato' ||
    pathname.startsWith('/dashboard/candidato/')
  );
}

export function ProtectedRoute({
  children,
  allowedRoles,
  allowedPermissions,
  requireAdminMaster,
  requireTenantAccess,
  requireAnyRole,
}: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    person,
    tenantMemberships,
    roles,
    permissions,
    isAdminMaster,
    isCandidate,
    isEmpresa,
    authError,
  } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader />;
  }

  if (authError) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md text-center"
        >
          <div className="bg-warning/10 mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full">
            <Shield className="text-warning h-10 w-10" />
          </div>
          <h2 className="text-foreground mb-4 text-2xl font-bold">
            Autenticação indisponível
          </h2>
          <p className="text-muted-foreground mb-6">
            {normalizeError(authError).userMessage}
          </p>
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              window.location.reload();
            }}
          >
            Tentar novamente
          </Button>
        </motion.div>
      </div>
    );
  }

  if (!isAuthenticated || !person) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // RBAC hardlock: candidato puro nunca deve entrar em /dashboard/*, exceto na
  // própria célula (/dashboard/candidato*), que é a home do candidato no shell
  // compartilhado do SaaS.
  if (
    !isAdminMaster &&
    isCandidate &&
    location.pathname.startsWith('/dashboard') &&
    !isCandidatoCellPath(location.pathname)
  ) {
    return <Navigate to="/dashboard/candidato" replace />;
  }

  // RBAC hardlock: empresa (company_representative) nunca deve entrar na
  // célula do candidato.
  if (
    !isAdminMaster &&
    isEmpresa &&
    isCandidatoCellPath(location.pathname)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  /**
   * Negação de acesso é SEMPRE um 403 explícito.
   *
   * Antes, alguns caminhos caíam em `Navigate to="/dashboard"`. Quando o
   * dispatcher de `/dashboard` resolvia de volta para a rota negada (ou o
   * próprio guard estava montado em `/dashboard`), isso reabria o guard e
   * produzia loop de navegação. Renderizar o 403 mantém a URL, informa o
   * usuário e não depende de nenhum redirect para sair do estado.
   */
  const denyAccess = (): React.ReactElement => <AccessDenied />;

  if (requireAdminMaster && !isAdminMaster) {
    return denyAccess();
  }

  if (requireTenantAccess && tenantMemberships.length === 0) {
    // Onboarding é um portão de primeiro acesso, não uma negação de rota.
    // A rota `/onboarding` fica fora de `/dashboard`, portanto não reabre
    // este guard.
    return <Navigate to="/onboarding" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasAllowedRole = allowedRoles.some((role) => hasRole(roles, role));
    if (!hasAllowedRole) {
      return denyAccess();
    }
  }

  if (allowedPermissions && allowedPermissions.length > 0) {
    const hasAllowedPermission = allowedPermissions.some((perm) =>
      hasPermission(permissions, perm),
    );
    if (!hasAllowedPermission) {
      return denyAccess();
    }
  }

  if (requireAnyRole && roles.length === 0) {
    return denyAccess();
  }

  return <>{children}</>;
}

function AccessDenied() {
  return (
    <div
      role="alert"
      data-testid="access-denied"
      className="flex min-h-[60dvh] items-center justify-center"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md text-center"
      >
        <div className="bg-destructive/10 mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full">
          <Shield className="text-destructive h-10 w-10" />
        </div>
        <h2 className="text-foreground mb-2 text-4xl font-bold">403</h2>
        <h2 className="text-foreground mb-4 text-2xl font-bold">
          Acesso não autorizado
        </h2>
        <p className="text-muted-foreground mb-6">
          Você não tem permissão para acessar esta área. Se acredita que isso é
          um engano, fale com o administrador.
        </p>
        <Button variant="primary" size="lg" to="/">
          Voltar ao início
        </Button>
      </motion.div>
    </div>
  );
}
