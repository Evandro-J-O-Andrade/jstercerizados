/**
 * Menu inferior mobile: quatro destinos comerciais e o atalho "Menu".
 *
 * O item "Menu" abre o mesmo drawer do header via `MobileNavContext`; não existe
 * um segundo menu paralelo. Os destinos vêm do catálogo único
 * (`src/config/publicNavigation.ts`), junto com navbar e rodapé.
 */
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { cn } from '@/utils';
import { useMobileNav } from '@/contexts/MobileNavContext';
import { PUBLIC_BOTTOM_NAV, isActivePath } from '@/config/publicNavigation';

export function PublicBottomNavigation() {
  const { pathname } = useLocation();
  const { isOpen, toggle } = useMobileNav();

  return (
    <nav
      aria-label="Navegação inferior"
      className="bg-card border-border fixed right-0 bottom-0 left-0 z-30 border-t backdrop-blur-xl backdrop-saturate-150 lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-2 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
        {PUBLIC_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={
                item.href === '/'
                  ? () => window.scrollTo({ top: 0, behavior: 'smooth' })
                  : undefined
              }
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'text-muted-foreground hover:bg-muted/50 hover:text-foreground relative flex min-w-[56px] flex-col items-center gap-1.5 rounded-xl px-3 py-2 transition-all duration-200',
                isActive && 'text-primary',
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="publicBottomNavIndicator"
                  className="bg-primary/20 absolute -top-1 left-1/2 h-0.5 w-10 -translate-x-1/2 rounded-full"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
              <Icon className="h-6 w-6" />
              <span className="text-[10px] font-medium tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={isOpen ? 'Fechar menu completo' : 'Abrir menu completo'}
          className="text-muted-foreground hover:bg-muted/50 hover:text-foreground relative flex min-w-[56px] flex-col items-center gap-1.5 rounded-xl px-3 py-2 transition-all duration-200"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
          <span className="text-[10px] font-medium tracking-tight">Menu</span>
        </button>
      </div>
    </nav>
  );
}
