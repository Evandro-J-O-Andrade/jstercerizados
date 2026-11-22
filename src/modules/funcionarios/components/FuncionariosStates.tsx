/**
 * Estados explícitos da célula Funcionários.
 *
 * Cada estado do `FuncionariosLoadState` tem uma representação própria. A regra
 * de projeto é não colapsar estados: "erro de consulta" nunca é mostrado como
 * "nenhum dado", e "sem permissão" nunca é mostrado como "carregando".
 */

import type { ReactNode } from 'react';
import {
  ArrowRight,
  Building2,
  FileSignature,
  FolderCheck,
  IdCard,
  Loader2,
  ShieldAlert,
  UserRoundX,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/fallback/EmptyState';
import { ErrorState } from '@/components/fallback/ErrorState';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import { FUNCIONARIOS_BASE_ROUTE } from '@/modules/funcionarios/constants';

/** Skeleton de carregamento — não exibe números provisórios. */
export function FuncionariosLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="funcionarios-loading"
      className="space-y-4"
    >
      <span className="sr-only">Carregando seus dados funcionais</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Card key={index} className="animate-pulse p-4">
            <div className="bg-muted h-3 w-24 rounded" />
            <div className="bg-muted mt-3 h-7 w-16 rounded" />
            <div className="bg-muted mt-2 h-3 w-32 rounded" />
          </Card>
        ))}
      </div>
      <Card className="animate-pulse p-4">
        <div className="bg-muted h-3 w-40 rounded" />
        <div className="bg-muted mt-4 h-32 w-full rounded" />
      </Card>
    </div>
  );
}

/** Usuário autenticado sem tenant ativo: não há contexto para consultar. */
export function FuncionariosNoTenant() {
  return (
    <Card className="p-6">
      <EmptyState
        icon={Building2}
        title="Nenhuma empresa ativa"
        description="Sua conta não está vinculada a um tenant ativo. Selecione uma empresa para acessar a área do colaborador."
      />
    </Card>
  );
}

/** Sem a permissão de entrada na célula. */
export function FuncionariosForbidden() {
  return (
    <Card className="p-6">
      <EmptyState
        icon={ShieldAlert}
        title="Acesso não autorizado"
        description="Você não tem permissão para acessar a área do colaborador. Fale com o RH para revisar seu vínculo."
      />
    </Card>
  );
}

/** Falha real na consulta — mostra a mensagem e permite nova tentativa. */
export function FuncionariosError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card className="p-6">
      <ErrorState
        title="Não foi possível carregar seus dados"
        message={message}
        onRetry={onRetry}
        retryLabel="Tentar novamente"
      />
    </Card>
  );
}

/**
 * Usuário autenticado, com permissão, mas SEM vínculo funcional.
 *
 * Este é o estado real de qualquer pessoa que ainda não foi admitida. Ele
 * declara a jornada de admissão e para onde falar — sem inventar dados.
 */
export function FuncionariosSemVinculo({ nome }: { nome: string }) {
  const passos = [
    {
      icon: IdCard,
      titulo: 'Cadastro funcional',
      descricao: 'O RH registra seu vínculo (matrícula, admissão e situação).',
    },
    {
      icon: Building2,
      titulo: 'Cargo e lotação',
      descricao: 'Seu cargo e departamento ficam visíveis após o vínculo.',
    },
    {
      icon: FileSignature,
      titulo: 'Contrato de trabalho',
      descricao: 'O contrato vigente aparece nesta área quando registrado.',
    },
    {
      icon: FolderCheck,
      titulo: 'Documentos',
      descricao: 'Seus documentos e validades passam a ser acompanhados aqui.',
    },
  ];

  return (
    <div className="space-y-4">
      <Card className="border-teal-500/20 from-teal-500/10 via-card to-card overflow-hidden bg-gradient-to-r p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              Área do colaborador
            </p>
            <h2 className="text-foreground mt-2 text-lg font-semibold">
              Olá, {nome}. Seu vínculo funcional ainda não está ativo.
            </h2>
            <p className="text-muted-foreground mt-1 text-sm leading-6">
              Esta área mostra apenas os seus próprios dados. Assim que o RH
              registrar sua admissão, você verá aqui seus dados, cargo,
              contrato, documentos e jornada — sem precisar de outra permissão.
            </p>
          </div>
          <Button to={`${FUNCIONARIOS_BASE_ROUTE}/dados`} variant="primary" size="md">
            Ver meus dados
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="text-foreground text-sm font-semibold">
          O que fica disponível após a admissão
        </h3>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {passos.map((passo) => {
            const Icon = passo.icon;
            return (
              <li
                key={passo.titulo}
                className="border-border bg-card/60 flex items-start gap-3 rounded-lg border p-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-300">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-foreground text-xs font-semibold">
                    {passo.titulo}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-[11px] leading-4">
                    {passo.descricao}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

/**
 * Porta de estado da célula.
 *
 * Enquanto `state !== 'ready'`, renderiza o estado correspondente e NÃO as
 * páginas filhas — nenhuma tela da célula deve presumir que `stats` existe.
 */
export function FuncionariosStateGate({ children }: { children: ReactNode }) {
  const { state, error, nome, refetch } = useFuncionarios();

  switch (state) {
    case 'loading':
      return <FuncionariosLoading />;
    case 'no-tenant':
      return <FuncionariosNoTenant />;
    case 'forbidden':
      return <FuncionariosForbidden />;
    case 'error':
      return (
        <FuncionariosError
          message={
            error ??
            'Não foi possível carregar seus dados funcionais. Tente novamente em instantes.'
          }
          onRetry={() => void refetch()}
        />
      );
    case 'empty':
      return <FuncionariosSemVinculo nome={nome} />;
    case 'ready':
    default:
      return <>{children}</>;
  }
}

/** Rodapé de estado vazio reutilizável dentro de uma página já autorizada. */
export function FuncionariosVazio({
  titulo,
  descricao,
  icone: Icon = UserRoundX,
  href,
  acao,
}: {
  titulo: string;
  descricao: string;
  icone?: React.ComponentType<{ className?: string }>;
  href?: string;
  acao?: string;
}) {
  return (
    <Card className="p-6">
      <EmptyState title={titulo} description={descricao} icon={Icon} />
      {href && acao && (
        <div className="flex justify-center">
          <Button to={href} variant="outline" size="sm">
            {acao}
          </Button>
        </div>
      )}
    </Card>
  );
}

/** Aviso inline de carregamento para recarregamentos manuais. */
export function FuncionariosRecarregando() {
  return (
    <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      Atualizando
    </span>
  );
}