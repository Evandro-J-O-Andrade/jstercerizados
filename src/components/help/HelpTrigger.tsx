'use client';

import { CircleHelp } from 'lucide-react';
import { cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { useContextualHelp } from '@/platform/help';

interface HelpTriggerProps {
  target?: Parameters<ReturnType<typeof useContextualHelp>['openHelp']>[0];
  label?: string;
  className?: string;
  size?: 'sm' | 'md';
}

export function HelpTrigger({
  target,
  label = 'Ajuda desta página',
  className,
  size = 'sm',
}: HelpTriggerProps) {
  const { openHelp, isOpen } = useContextualHelp();

  return (
    <Button
      type="button"
      size={size}
      variant="ghost"
      onClick={() => openHelp(target)}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-label={label}
      title={label}
      className={cn(
        'text-muted-foreground hover:text-foreground hover:bg-muted',
        size === 'sm' ? 'h-8 w-8 p-0' : 'h-9 w-9 p-0',
        className,
      )}
    >
      <CircleHelp className="h-4 w-4" />
      {size === 'md' && (
        <span className="ml-1 text-xs font-medium">{label}</span>
      )}
    </Button>
  );
}
