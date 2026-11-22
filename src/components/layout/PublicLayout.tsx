/**
 * Shell do portal público.
 *
 * O provider do menu mobile fica aqui porque navbar e menu inferior são irmãos:
 * o item "Menu" do rodapé inferior abre o drawer do header por um único estado.
 *
 * `js-editorial-theme` expõe os tokens de identidade (bronze/cobre) aos layouts
 * editoriais sem duplicar este shell; os componentes continuam usando as
 * variáveis semânticas (`--background`, `--primary`) para não quebrar dark/light.
 */
import { type ReactNode } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PublicBottomNavigation } from '@/components/layout/PublicBottomNavigation';
import { ScrollToTop } from '@/components/ui/ScrollToTop';
import { MobileNavProvider } from '@/contexts/MobileNavContext';

interface PublicLayoutProps {
  children?: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <MobileNavProvider>
      <div className="js-editorial-theme flex min-h-dvh flex-col overflow-x-hidden">
        <ScrollToTop />
        <Navbar />
        <main className="flex-1 pt-16 pb-24 lg:pt-20 lg:pb-0">{children}</main>
        <div className="pb-24 lg:pb-0">
          <Footer />
        </div>
        <PublicBottomNavigation />
      </div>
    </MobileNavProvider>
  );
}