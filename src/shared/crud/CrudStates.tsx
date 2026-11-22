import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Plus, Eye, AlertTriangle } from 'lucide-react';

/**
 * L3 — loading de operação CRUD (contrato: loading-contract.ts).
 *
 * Usa o MESMO anel institucional dos níveis L1/L2, no tamanho compacto `sm`.
 * Antes usava `Loader2` do lucide, um spinner genérico fora do contrato — o que
 * quebra a regra do visual compartilhado e produz um segundo desenho de loading
 * no mesmo produto.
 */
export function CrudLoadingState() {
  return (
    <div className="flex items-center justify-center py-12">
      <LoadingSpinner size="sm" />
    </div>
  );
}

interface CrudErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function CrudErrorState({ message, onRetry }: CrudErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-red-600">
      <AlertTriangle className="h-8 w-8" />
      <p>{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Tentar novamente
        </Button>
      )}
    </div>
  );
}

interface CrudEmptyStateProps {
  message: string;
  canCreate: boolean;
  onCreate: () => void;
}

export function CrudEmptyState({
  message,
  canCreate,
  onCreate,
}: CrudEmptyStateProps) {
  return (
    <div className="text-muted-foreground flex flex-col items-center justify-center gap-3 py-12">
      <Eye className="h-8 w-8" />
      <p>{message}</p>
      {canCreate && (
        <Button onClick={onCreate}>
          <Plus className="h-4 w-4" />
          Criar primeiro registro
        </Button>
      )}
    </div>
  );
}

export function CrudCreateButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick}>
      <Plus className="h-4 w-4" />
      <span className="hidden sm:inline">Novo</span>
    </Button>
  );
}
