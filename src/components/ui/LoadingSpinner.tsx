import { motion } from 'framer-motion';
import { cn } from '@/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Anel de carregamento institucional (contrato protegido — ver loading-contract.ts).
 *
 * Decisão visual (aprovada nesta tarefa): UM único anel, com arco laranja/dourado
 * luminoso e espesso sobre um trilho escuro discreto, halo controlado e rotação
 * contínua de 360°. A implementação anterior desenhava dois arcos girando em
 * direções opostas (`animate-spin` + `animate-spin-reverse`), o que produzia o
 * ruído visual de "círculos pequenos" — este componente existe para eliminar isso
 * sem criar um segundo framework de loading.
 *
 * Acessibilidade e movimento reduzido:
 *  - `role="status"` + `aria-live="polite"` + `aria-busy` no invólucro;
 *  - `motion-safe:animate-spin` mantém a rotação só quando o visitante permite;
 *  - com `prefers-reduced-motion: reduce` o anel fica estático (sem giro), com o
 *    halo em pulsação suave para ainda indicar atividade.
 */
const SIZE_MAP = {
  sm: 'h-8 w-8',
  md: 'h-14 w-14',
  lg: 'h-24 w-24',
} as const;

export function LoadingSpinner({
  size = 'md',
  className,
}: LoadingSpinnerProps) {
  return (
    <div
      className={cn('relative shrink-0', SIZE_MAP[size], className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Carregando"
    >
      {/* Halo luminoso controlado (desfocado, atrás do anel). */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 rounded-full bg-primary/15 blur-md',
          'motion-safe:animate-pulse motion-reduce:animate-none',
        )}
      />
      {/* Trilho escuro discreto — dá contraste ao arco em dark e light mode. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border-[5px] border-black/10 dark:border-white/10"
      />
      {/* Arco único laranja/dourado luminoso, girando 360°. */}
      <div
        aria-hidden="true"
        className={cn(
          'absolute inset-0 rounded-full border-[5px] border-transparent',
          'border-t-primary border-r-primary/60',
          'shadow-[0_0_18px_2px_rgba(212,160,23,0.45)]',
          'motion-safe:animate-spin motion-reduce:animate-none',
        )}
      />
    </div>
  );
}

interface LoadingOverlayProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  fullScreen?: boolean;
  'data-testid'?: string;
}

export function LoadingOverlay({
  size = 'md',
  className,
  fullScreen = false,
  'data-testid': dataTestId,
}: LoadingOverlayProps) {
  return (
    <motion.div
      data-testid={dataTestId}
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.99 }}
      transition={{ duration: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
      className={cn(
        'flex items-center justify-center',
        fullScreen && 'bg-background/80 fixed inset-0 z-50 backdrop-blur-sm',
        className,
      )}
    >
      <LoadingSpinner size={size} />
    </motion.div>
  );
}