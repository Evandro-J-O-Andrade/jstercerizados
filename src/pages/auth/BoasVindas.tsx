import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Shield,
  Briefcase,
  Building2,
  Users,
  DollarSign,
  Headphones,
  ArrowRight,
  UserCheck,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageLoader } from '@/components/ui/PageLoader';
import { SEO } from '@/components/ui/SEO';
import { useAccount } from '@/contexts/AccountContext';
import { useAuth } from '@/contexts/AuthContext';
import { COMPANY } from '@/config';
import { resolveReturnPath } from '@/core/routing/access-policy';

type AreaInfo = {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  areaLabel: string;
  profileLabel: string;
};

function getAreaInfo(
  roles: {
    name: string;
    is_global?: boolean | null;
    scope?: 'global' | 'tenant' | null;
  }[],
  isAdminMaster: boolean,
): AreaInfo {
  if (isAdminMaster) {
    return {
      title: 'Área de Gestão',
      description:
        'Aqui você encontrará as ferramentas e informações necessárias para acompanhar e administrar suas operações.',
      icon: Shield,
      areaLabel: 'Gestão',
      profileLabel: 'Administrador Master',
    };
  }

  const roleNames = roles.map((r) => r.name.toLowerCase());

  if (
    roleNames.some(
      (n) =>
        n.includes('finance') ||
        n.includes('fiscal') ||
        n.includes('accounting'),
    )
  ) {
    return {
      title: 'Área Financeira',
      description:
        'A partir daqui você poderá acompanhar informações, indicadores e recursos financeiros disponíveis para o seu perfil.',
      icon: DollarSign,
      areaLabel: 'Financeiro',
      profileLabel: 'Usuário Financeiro',
    };
  }

  if (
    roleNames.some(
      (n) =>
        n.includes('rh') ||
        n.includes('recruiter') ||
        n.includes('recruitment'),
    )
  ) {
    return {
      title: 'Área de Recursos Humanos',
      description:
        'Aqui você poderá acompanhar processos seletivos, candidatos e oportunidades de recrutamento.',
      icon: Users,
      areaLabel: 'Recursos Humanos',
      profileLabel: 'Usuário de RH',
    };
  }

  if (
    roleNames.some(
      (n) =>
        n.includes('commercial') ||
        n.includes('sales') ||
        n.includes('cliente'),
    )
  ) {
    return {
      title: 'Área Comercial',
      description:
        'Aqui você poderá acompanhar clientes, parceiros e oportunidades de negócio.',
      icon: Building2,
      areaLabel: 'Comercial',
      profileLabel: 'Usuário Comercial',
    };
  }

  if (
    roleNames.some(
      (n) =>
        n.includes('support') ||
        n.includes('atendimento') ||
        n.includes('helpdesk'),
    )
  ) {
    return {
      title: 'Área de Atendimento',
      description:
        'Aqui você poderá acompanhar chamados, solicitações e o atendimento aos clientes.',
      icon: Headphones,
      areaLabel: 'Atendimento',
      profileLabel: 'Usuário de Atendimento',
    };
  }

  if (roleNames.some((n) => n.includes('candidato'))) {
    return {
      title: 'Área do Candidato',
      description:
        'Aqui você poderá acompanhar seu currículo, candidaturas, vagas e oportunidades disponíveis.',
      icon: Briefcase,
      areaLabel: 'Candidato',
      profileLabel: 'Candidato',
    };
  }

  if (roleNames.some((n) => n.includes('empresa'))) {
    return {
      title: 'Área da Empresa',
      description:
        'Aqui você poderá acompanhar suas vagas, candidaturas e processos de contratação.',
      icon: Building2,
      areaLabel: 'Empresa',
      profileLabel: 'Empresa',
    };
  }

  return {
    title: 'Área do Usuário',
    description:
      'Aqui você encontrará as ferramentas e informações necessárias para acompanhar suas atividades.',
    icon: UserCheck,
    areaLabel: 'Geral',
    profileLabel: 'Usuário',
  };
}

export default function AuthWelcome() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const {
    isAuthenticated,
    isLoading,
    person,
    roles,
    isAdminMaster,
    updateFirstLoginState,
    firstLoginState,
    resolvePostLoginDestination,
  } = useAuth();
  const { identity, userIdentity } = useAccount();
  const navigate = useNavigate();
  const location = useLocation();

  if (!userIdentity) {
    return <PageLoader />;
  }

  if (isLoading) {
    return <PageLoader />;
  }

  const isReturning = Boolean(firstLoginState?.welcome_completed_at);
  const area = getAreaInfo(roles, isAdminMaster);

  const handleContinue = async () => {
    if (isSubmitting || !person) {
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const result = await updateFirstLoginState({
        welcome_completed_at: new Date().toISOString(),
        first_login_completed: true,
      });

      // Só confirmar a conclusão quando a persistência exigida for bem-sucedida.
      // Antes a falha era apenas logada e a navegação acontecia: no próximo F5 a
      // Welcome era exigida de novo, sem que nada tivesse sido gravado.
      if (result.error) {
        setError(
          'Não foi possível registrar a conclusão do seu acesso. Tente novamente em instantes.',
        );
        setIsSubmitting(false);
        return;
      }
    } catch (persistError) {
      console.warn('[AUTH:WELCOME] exceção ao registrar welcome_completed_at', {
        error: persistError,
      });
      setError(
        'Não foi possível registrar a conclusão do seu acesso. Verifique sua conexão e tente novamente.',
      );
      setIsSubmitting(false);
      return;
    }

    try {
      // O destino original (location.state.from) tem prioridade sobre o destino
      // padrão do DispatcherMaster. Sem isso, o usuário que pediu um link profundo
      // (ex.: /dashboard/rh/colaboradores) era descartado de volta para a home.
      const returnTo = resolveReturnPath(location.state);
      const destination = returnTo ?? resolvePostLoginDestination(true);
      navigate(destination, { replace: true });
    } catch {
      setError('Erro ao acessar. Tente novamente.');
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated || !person) {
    return null;
  }

  return (
    <div className="flex min-h-[80dvh] items-center justify-center px-4 py-12">
      <SEO
        title={`Bem-vindo — ${COMPANY.name}`}
        description="Painel de acesso"
        noindex
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <div className="mb-6 text-center">
          <img
            src="/images/boasvindas/boasvindas.png"
            alt="Boas-vindas"
            className="mx-auto mb-4 h-32 w-32 object-contain"
          />
          <h1 className="text-foreground text-3xl font-bold">
            {isReturning
              ? `Bom te ver novamente, ${identity.firstName}! 👋`
              : `Seja bem-vindo, ${identity.firstName}! 👋`}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isReturning
              ? 'É bom ter você de volta.'
              : 'É um prazer ter você de volta.'}
          </p>
        </div>

        <div className="border-border/40 bg-card shadow-glass rounded-3xl border p-6">
          <div className="text-center">
            <h2 className="text-foreground mb-2 text-xl font-semibold">
              Você está acessando sua{' '}
              <span className="text-primary">{area.title}</span>
            </h2>
            <p className="text-muted-foreground mb-8">{area.description}</p>

            <div className="border-border bg-muted/30 mb-6 rounded-xl border p-6 text-left">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                    Usuário
                  </p>
                  <p className="text-foreground mt-1 text-sm font-medium">
                    {identity.displayName}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {identity.email}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                    Perfil
                  </p>
                  <p className="text-foreground mt-1 text-sm font-medium">
                    {userIdentity.roleLabel}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {identity.tenantLabel}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                    Contexto
                  </p>
                  <p className="text-foreground mt-1 text-sm font-medium">
                    {identity.contextLabel}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {identity.tenantLabel}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
                    Data/Hora
                  </p>
                  <div className="text-foreground mt-1 flex items-center gap-1.5 text-sm font-medium">
                    <Clock className="h-3.5 w-3.5" />
                    {identity.dateTime}
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-destructive/10 text-destructive mb-4 rounded-xl p-4 text-sm">
                {error}
              </div>
            )}

            <Button
              variant="primary"
              size="xl"
              className="w-full"
              onClick={handleContinue}
              disabled={isSubmitting}
              leftIcon={<ArrowRight className="h-5 w-5" />}
            >
              {isSubmitting
                ? 'Acessando...'
                : isReturning
                  ? 'Continuar'
                  : 'Acessar minha área'}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
