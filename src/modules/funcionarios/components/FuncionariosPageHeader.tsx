/**
 * Cabeçalho padrão das páginas da célula Funcionários.
 *
 * Centraliza o título operacional da página (o shell do SaaS não renderiza
 * título de célula), evitando que cada tela improvise um cabeçalho diferente.
 */

import type { ComponentType, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { FUNCIONARIOS_HOME_ROUTE } from '@/modules/funcionarios/constants';

interface FuncionariosPageHeaderProps {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  /** Selo opcional à direita do título (ex.: situação funcional). */
  badge?: ReactNode;
  /** Ações à direita do cabeçalho. */
  actions?: ReactNode;
  /** Quando `true`, exibe breadcrumb de volta ao painel. */
  breadcrumb?: boolean;
}

export function FuncionariosPageHeader({
  title,
  description,
  icon: Icon,
  badge,
  actions,
  breadcrumb = false,
}: FuncionariosPageHeaderProps) {
  return (
    <header className="mb-6">
      {breadcrumb && (
        <nav aria-label="Você está aqui" className="mb-3">
          <ol className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <li>
              <Link to={FUNCIONARIOS_HOME_ROUTE} className="hover:text-foreground">
                Meu painel
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3" />
            </li>
            <li className="text-foreground font-medium">{title}</li>
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-300">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-foreground text-xl font-bold sm:text-2xl">
                {title}
              </h1>
              {badge}
            </div>
            {description && (
              <p className="text-muted-foreground mt-1 text-sm">{description}</p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}

/** Selo de situação funcional reutilizável. */
export function FuncionariosStatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'danger' | 'warning' | 'secondary';
}) {
  const variant =
    tone === 'success'
      ? 'success'
      : tone === 'danger'
        ? 'danger'
        : tone === 'warning'
          ? 'warning'
          : 'secondary';

  return <Badge variant={variant}>{label}</Badge>;
}