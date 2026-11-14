'use client';

import type { ReactNode } from 'react';
import { HelpTrigger } from '@/components/help';
import { EmptyState } from '@/components/fallback/EmptyState';
import { ErrorState } from '@/components/fallback/ErrorState';
import { RouteLoadingFallback } from '@/components/ui/RouteLoadingFallback';
import type { HelpTarget } from '@/platform/help';

interface IntegracoesPageShellProps {
  /** Título exibido no cabeçalho da página. */
  title: string;
  /** Descrição curta do propósito da página. */
  description: string;
  /** viewKey estável usada para resolver a ajuda contextual. */
  viewKey: string;
  /** Rota canônica registrada da página (usada pela ajuda contextual). */
  routePattern: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** Estado vazio (apenas quando não há erro e a carga terminou). */
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Ações do cabeçalho (ex.: atualizar). */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Cabeçalho + estados canônicos (loading/erro/vazio) das páginas da célula
 * Integrações. Mantém o padrão visual já aprovado (Card, EmptyState, ErrorState,
 * RouteLoadingFallback) e conecta o HelpTrigger ao provedor de ajuda existente.
 */
export function IntegracoesPageShell({
  title,
  description,
  viewKey,
  routePattern,
  loading,
  error,
  onRetry,
  isEmpty = false,
  emptyTitle = 'Nenhum registro encontrado',
  emptyDescription,
  actions,
  children,
}: IntegracoesPageShellProps) {
  const helpTarget: Partial<HelpTarget> = {
    cellId: 'integracoes',
    routePattern,
    viewKey,
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            <HelpTrigger target={helpTarget} label="Ajuda desta página" />
          </div>
          <p className="text-muted-foreground mt-1 text-sm">{description}</p>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>

      {loading ? (
        <RouteLoadingFallback />
      ) : error ? (
        <ErrorState
          title="Não foi possível carregar as integrações"
          message={error}
          onRetry={onRetry}
          retryLabel="Tentar novamente"
        />
      ) : isEmpty ? (
        <div className="card-base rounded-xl">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </div>
      ) : (
        children
      )}
    </div>
  );
}