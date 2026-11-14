'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAccount } from '@/contexts/AccountContext';
import {
  resolveNavigationCell,
} from '@/components/navigation/cell-navigation-model';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import type {
  HelpEntryBinding,
  HelpEntry,
  HelpSessionContext,
  HelpStatus,
  HelpTarget,
} from '@/platform/help';
import { resolveHelpEntry } from '@/platform/help';
import { defaultHelpEntries } from './defaultHelpEntries';

interface ContextualHelpProviderProps {
  children: ReactNode;
  bindings?: HelpEntryBinding[];
}

interface ContextualHelpValue {
  currentTarget: HelpTarget | null;
  isOpen: boolean;
  openHelp: (target?: Partial<HelpTarget>) => void;
  closeHelp: () => void;
  toggleHelp: () => void;
  activeEntry: HelpEntry | null;
  status: HelpStatus;
}

const ContextualHelpContext = createContext<ContextualHelpValue | null>(null);

export function ContextualHelpProvider({
  children,
  bindings: bindingsProp,
}: ContextualHelpProviderProps) {
  const { currentTenantId, permissions } = useAuth();
  const { activePermissions, activeTenantId } = useAccount();
  const location = useLocation();

  const bindings = useMemo(() => bindingsProp ?? defaultHelpEntries, [bindingsProp]);

  const [isOpen, setIsOpen] = useState(false);
  const [manualTarget, setManualTarget] = useState<Partial<HelpTarget> | null>(null);
  const [status, setStatus] = useState<HelpStatus>('ready');

  const grants = useMemo(() => {
    const set = new Set<string>();
    permissions?.forEach((p) => set.add(p.name));
    activePermissions?.forEach((p) => set.add(p.name));
    return set;
  }, [permissions, activePermissions]);

  const activeCell = useMemo(() => {
    const cells = cellRegistry.getEnabled().map((e) => e.cell);
    return resolveNavigationCell(location.pathname, cells);
  }, [location.pathname]);

  const currentTarget: HelpTarget | null = useMemo(() => {
    if (!activeCell?.homeRoute) return null;
    if (manualTarget) {
      return {
        cellId: manualTarget.cellId ?? activeCell.id,
        routePattern: manualTarget.routePattern ?? activeCell.homeRoute,
        viewKey: manualTarget.viewKey,
        formKey: manualTarget.formKey,
        fieldKey: manualTarget.fieldKey,
        actionKey: manualTarget.actionKey,
      };
    }
    return { cellId: activeCell.id, routePattern: activeCell.homeRoute };
  }, [activeCell, manualTarget]);

  const context: HelpSessionContext | null = useMemo(() => {
    if (!currentTarget) return null;
    return {
      ...currentTarget,
      tenantId: activeTenantId ?? currentTenantId ?? null,
      locale: 'pt-BR',
      roleKeys: [],
      permissionKeys: Array.from(grants),
    };
  }, [currentTarget, activeTenantId, currentTenantId, grants]);

  const activeEntry: HelpEntry | null = useMemo(() => {
    if (!context) return null;
    return resolveHelpEntry(bindings, context);
  }, [context, bindings]);

  useEffect(() => {
    if (!context) {
      setStatus('empty');
      return;
    }
    setStatus(activeEntry ? 'ready' : 'empty');
  }, [context, activeEntry]);

  const openHelp = useCallback(
    (target?: Partial<HelpTarget>) => {
      if (target) setManualTarget(target);
      setIsOpen(true);
    },
    [],
  );

  const closeHelp = useCallback(() => {
    setIsOpen(false);
    setManualTarget(null);
  }, []);

  const toggleHelp = useCallback(() => {
    if (isOpen) closeHelp();
    else setIsOpen(true);
  }, [isOpen, closeHelp]);

  useEffect(() => {
    if (isOpen && !context) {
      closeHelp();
    }
  }, [context, isOpen, closeHelp]);

  const value: ContextualHelpValue = useMemo(
    () => ({
      currentTarget,
      isOpen,
      openHelp,
      closeHelp,
      toggleHelp,
      activeEntry,
      status,
    }),
    [currentTarget, isOpen, openHelp, closeHelp, toggleHelp, activeEntry, status],
  );

  return (
    <ContextualHelpContext.Provider value={value}>
      {children}
    </ContextualHelpContext.Provider>
  );
}

export type { ContextualHelpValue };
export function useContextualHelp(): ContextualHelpValue {
  const context = useContext(ContextualHelpContext);
  if (!context) {
    throw new Error('useContextualHelp must be used within a ContextualHelpProvider');
  }
  return context;
}

export { ContextualHelpContext };
