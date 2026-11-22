/**
 * Estado compartilhado do menu mobile do portal público.
 *
 * Por que existe: o navbar e o menu inferior são dois componentes irmãos, e o
 * item "Menu" do menu inferior precisa abrir o *mesmo* drawer do header.
 * Antes, cada um tinha seu próprio estado — e era isso que obrigava a duplicar
 * menus. Aqui o estado é único, com scroll lock centralizado para que dois
 * componentes não disputem `document.body.style.overflow`.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface MobileNavState {
  /** Drawer do menu mobile aberto. */
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

const MobileNavContext = createContext<MobileNavState | null>(null);

export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((prev) => !prev), []);

  // Scroll lock centralizado: com um único dono do estado, não há risco de o
  // fundo continuar travado depois que o drawer fecha.
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  // Escape fecha o menu de qualquer ponto da árvore pública.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const value = useMemo<MobileNavState>(
    () => ({ isOpen, open, close, toggle }),
    [isOpen, open, close, toggle],
  );

  return <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>;
}

/**
 * Consome o estado do menu mobile.
 *
 * Lança em uso fora do provider de propósito: silenciar o erro esconderia um
 * drawer que nunca abre (sintoma clássico de "o botão do menu não faz nada").
 */
export function useMobileNav(): MobileNavState {
  const context = useContext(MobileNavContext);
  if (!context) {
    throw new Error('useMobileNav deve ser usado dentro de MobileNavProvider');
  }
  return context;
}