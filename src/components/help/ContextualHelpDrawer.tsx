'use client';

import { useEffect, useRef } from 'react';
import { X, ChevronRight, ExternalLink } from 'lucide-react';
import { cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useContextualHelp } from '@/platform/help';
import type { HelpEntry } from '@/platform/help';

interface ContextualHelpDrawerProps {
  className?: string;
}

export function ContextualHelpDrawer({ className }: ContextualHelpDrawerProps = {}) {
  const { isOpen, closeHelp, activeEntry, status, toggleHelp } = useContextualHelp();
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const el = drawerRef.current;
    el?.focus();
    const trigger = triggerRef.current;
    return () => {
      trigger?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeHelp();
    }
    if (isOpen) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, closeHelp]);

  if (!isOpen) return null;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/40 backdrop-blur-sm',
          isMobile ? '' : 'hidden',
        )}
        onClick={closeHelp}
      />
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Ajuda desta página"
        className={cn(
          'fixed top-0 right-0 z-50 flex h-full flex-col',
          isMobile
            ? 'w-full'
            : 'w-[420px] max-w-[90vw]',
          className,
        )}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background">
          <h2 className="text-foreground font-semibold text-sm">Ajuda desta página</h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleHelp}
              className="text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={closeHelp}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Fechar ajuda"
              data-testid="drawer-close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {status === 'loading' ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground text-sm">
              Carregando orientação…
            </div>
          ) : status === 'error' ? (
            <Card variant="outline" className="p-4">
              <p className="text-destructive text-sm">
                Não foi possível carregar a orientação. Tente novamente.
              </p>
              <button
                type="button"
                onClick={() => {}}
                className="mt-2 text-primary text-sm font-medium hover:underline"
              >
                Tentar novamente
              </button>
            </Card>
          ) : status === 'empty' || !activeEntry ? (
            <Card variant="outline" className="p-4">
              <p className="text-muted-foreground text-sm">
                Ainda não há orientação para esta ação.
              </p>
              <p className="text-muted-foreground text-xs mt-1">
                Consulte a central AVA para tutoriais disponíveis.
              </p>
            </Card>
          ) : (
            <HelpEntryContent entry={activeEntry} />
          )}
        </div>
      </div>
    </>
  );
}

function HelpEntryContent({ entry }: { entry: HelpEntry }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-foreground font-bold text-base">{entry.title}</h3>
        <p className="text-muted-foreground text-sm mt-1">{entry.summary}</p>
        <span className="inline-block mt-2 text-[10px] uppercase tracking-wider text-muted-foreground">
          v{entry.version} · atualizado {new Date(entry.updatedAt).toLocaleDateString('pt-BR')}
        </span>
      </div>
      {entry.bodyBlocks.length > 0 && (
        <div className="space-y-3">
          {entry.bodyBlocks.map((block) => (
            <HelpBlock key={block.id} block={block} />
          ))}
        </div>
      )}
      {entry.tutorialSlug && (
        <Card variant="outline" className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-muted-foreground text-xs font-medium">
              Quer se aprofundar?
            </span>
          </div>
          <button
            type="button"
            className="text-primary text-sm font-medium hover:underline flex items-center gap-1 w-fit"
            onClick={() => {
              const url = `/dashboard/ava/${entry.tutorialSlug}`;
              window.open(url, '_blank', 'noopener,noreferrer');
            }}
          >
            Ver tutorial completo no AVA
            <ExternalLink className="ml-1 h-3 w-3" />
          </button>
        </Card>
      )}
    </div>
  );
}

function HelpBlock({ block }: { block: NonNullable<HelpEntry['bodyBlocks']>[number] }) {
  const kindIcon: Record<string, typeof ChevronRight> = {
    text: ChevronRight,
    list: ChevronRight,
    example: ChevronRight,
    requirement: ChevronRight,
    prerequisite: ChevronRight,
    troubleshoot: ChevronRight,
    nextStep: ChevronRight,
    source: ChevronRight,
  };
  const Icon = kindIcon[block.kind] ?? ChevronRight;

  return (
    <div className={cn('rounded-lg border p-3', block.kind === 'source' && 'border-border/50 bg-muted/30')}>
      {block.title && (
        <div className="flex items-center gap-1.5 mb-1">
          <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {block.title}
          </span>
        </div>
      )}
      <p className="text-sm text-foreground">{block.content}</p>
    </div>
  );
}
