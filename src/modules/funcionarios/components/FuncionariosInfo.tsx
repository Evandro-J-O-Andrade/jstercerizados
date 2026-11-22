/**
 * Blocos de informação reutilizáveis das telas da célula Funcionários.
 *
 * Centraliza o par rótulo/valor para que as páginas de autoatendimento não
 * improvisem estilos diferentes. Quando o dado não existe, o valor exibido é
 * sempre uma ausência explícita ("Não informado") — nunca um traço solto ou um
 * valor presumido.
 */

import type { ReactNode } from 'react';
import { cn } from '@/utils';

export function InfoGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <dl className={cn('grid gap-3 sm:grid-cols-2', className)}>{children}</dl>
  );
}

export function InfoItem({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'border-border bg-card/60 rounded-lg border p-3',
        className,
      )}
    >
      <dt className="text-muted-foreground text-[11px]">{label}</dt>
      <dd className="text-foreground mt-0.5 text-sm font-semibold break-words">
        {value}
      </dd>
      {hint && <p className="text-muted-foreground mt-0.5 text-[11px]">{hint}</p>}
    </div>
  );
}