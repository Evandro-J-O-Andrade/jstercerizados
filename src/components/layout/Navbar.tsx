import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import {
  Menu,
  X,
  Sun,
  Moon,
  Phone,
  Instagram,
  Facebook,
  Linkedin,
  Youtube,
  ChevronDown,
  ChevronRight,
  LogIn,
  LayoutDashboard,
  UserPlus,
} from 'lucide-react';
import { cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useMobileNav } from '@/contexts/MobileNavContext';
import { IMAGES } from '@/config/images';
import {
  COMPANY,
  SOCIAL_LINKS,
  WHATSAPP_MESSAGES,
  getWhatsAppUrl,
} from '@/config';
import {
  PUBLIC_PRIMARY_NAV,
  PUBLIC_DRAWER_SECTIONS,
  PUBLIC_PRIMARY_ACTIONS,
  isActivePath,
  type PublicNavItem,
} from '@/config/publicNavigation';
import '@/styles/navbar-modes.css';

const itemVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: { opacity: 1, x: 0 },
};

const TikTokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    width="1em"
    height="1em"
    {...props}
  >
    <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
  </svg>
);

export function Navbar() {
  const { isOpen, close: closeMenu, open: openMenu } = useMobileNav();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const dropdownContainerRef = useRef<HTMLDivElement>(null);
  const drawerFocusRef = useFocusTrap(isOpen);
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  // Fecha o submenu ao navegar: sem isso, o menu fica "preso" aberto sobre a
  // página nova até o usuário clicar fora.
  useEffect(() => {
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  // Fecha o drawer apenas quando a rota realmente muda — nunca quando o drawer
  // abre (sem essa guarda, abrir o menu o fecharia no mesmo instante).
  const lastRouteRef = useRef(`${location.pathname}${location.search}`);
  useEffect(() => {
    const key = `${location.pathname}${location.search}`;
    if (lastRouteRef.current === key) return;
    lastRouteRef.current = key;
    if (isOpen) closeMenu();
    setOpenDropdown(null);
  }, [location.pathname, location.search, isOpen, closeMenu]);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      // Foco síncrono no botão de fechar antes de qualquer ocultação de
      // ancestral, para evitar "Blocked aria-hidden because descendant
      // retained focus".
      const closeBtn = document.getElementById('mobile-drawer-close');
      if (closeBtn) {
        closeBtn.focus();
      } else {
        setTimeout(
          () => document.getElementById('mobile-drawer-close')?.focus(),
          0,
        );
      }
    } else {
      document.body.style.overflow = '';
      // Só restaura o foco se o elemento ainda estiver visível e focável.
      if (
        previousFocusRef.current &&
        previousFocusRef.current.offsetParent !== null
      ) {
        previousFocusRef.current.focus();
      }
    }
  }, [isOpen]);

  // Ao ampliar a janela para o modo desktop completo o drawer deixa de existir no
  // layout: fechá-lo evita estado órfão (foco fora da tela / scroll travado).
  // 1440 px de viewport é o primeiro tamanho homologado para o desktop completo,
  // que é o ponto onde ícones, textos e ações completos cabem sem colisão.
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1440px)');
    const sync = (): void => {
      if (query.matches) closeMenu();
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [closeMenu]);

  // Sincroniza transparência do header no scroll (somente desktop).
  useEffect(() => {
    const handleScroll = (): void => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fechamento por clique fora: acessível sem depender de hover.
  useEffect(() => {
    if (!openDropdown) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!dropdownContainerRef.current?.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [openDropdown]);

  // Escape também fecha o submenu do desktop (o drawer é tratado pelo provider).
  useEffect(() => {
    if (!openDropdown) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [openDropdown]);

  const handleDrawerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>): void => {
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [],
  );

  const drawerVariants = {
    hidden: { opacity: 0, x: '100%', transition: { duration: 0.3 } },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.4, staggerChildren: 0.06 },
    },
    exit: { opacity: 0, x: '100%', transition: { duration: 0.3 } },
  };

  // O drawer é renderizado via portal direto no document.body para
  // separar seu contexto de composição do header (que recebe
  // backdrop-blur no scroll). Assim o drawer permanece 100% sólido,
  // independente do estado scrolled do cabeçalho.
  const drawerContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="jse-nav-backdrop overlay-backdrop fixed inset-0 z-[55]"
            onClick={closeMenu}
            aria-hidden="true"
          />
          <motion.div
            key="mobile-drawer"
            id="mobile-navigation-drawer"
            ref={(el) => {
              drawerRef.current = el;
              drawerFocusRef.current = el;
            }}
            onKeyDown={handleDrawerKeyDown}
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="jse-nav-drawer overlay-panel border-border fixed top-0 right-0 z-[60] h-full w-[85%] max-w-md border-l shadow-xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="flex items-center justify-between p-4">
              <span className="text-foreground text-lg font-semibold">
                Menu
              </span>
              <Button
                id="mobile-drawer-close"
                variant="ghost"
                size="icon"
                onClick={closeMenu}
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav
              aria-label="Navegação completa"
              className="flex flex-col gap-2 px-3 py-1"
            >
              <div className="space-y-1">
                <p className="text-primary mb-2 text-xs font-bold tracking-wider uppercase">
                  Navegação
                </p>
                {PUBLIC_PRIMARY_NAV.map(({ label, href, icon: Icon }) => (
                  <motion.div key={`drawer-${label}`} variants={itemVariants}>
                    <Link
                      to={href}
                      onClick={closeMenu}
                      className={cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200',
                        isActivePath(location.pathname, href)
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {label}
                    </Link>
                  </motion.div>
                ))}
              </div>

              {PUBLIC_DRAWER_SECTIONS.map((section) => (
                <MobileAccordion
                  key={section.title}
                  title={section.title}
                  links={section.items}
                  onClose={closeMenu}
                />
              ))}

              <div className="space-y-1 pt-1">
                <p className="text-primary mb-2 text-xs font-bold tracking-wider uppercase">
                  Ações
                </p>
                <motion.div variants={itemVariants}>
                  <Link
                    to={PUBLIC_PRIMARY_ACTIONS.cadastrarCurriculo}
                    onClick={closeMenu}
                    className="bg-primary text-primary-foreground block rounded-lg px-3 py-2 text-center text-sm font-medium"
                  >
                    Cadastrar Currículo
                  </Link>
                </motion.div>
                <motion.div variants={itemVariants}>
                  <Link
                    to={isAuthenticated ? '/dashboard' : '/login'}
                    onClick={closeMenu}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground block rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                  >
                    {isAuthenticated ? 'Meu Painel' : 'Entrar'}
                  </Link>
                </motion.div>
              </div>
            </nav>

            <div className="border-border mt-3.5 border-t px-4 py-6">
              <p className="text-muted-foreground mb-4 text-xs font-semibold tracking-wider uppercase">
                Redes Sociais
              </p>
              <div className="flex flex-wrap gap-3">
                <motion.a
                  href={getWhatsAppUrl(
                    COMPANY.whatsapp,
                    WHATSAPP_MESSAGES.whatsappButton,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.1 }}
                  className="bg-primary text-primary-foreground flex h-10 w-10 items-center justify-center rounded-full transition-colors"
                  aria-label="WhatsApp"
                >
                  <Phone className="h-5 w-5" />
                </motion.a>
                <SocialLink href={SOCIAL_LINKS.instagram} label="Instagram">
                  <Instagram className="h-5 w-5" />
                </SocialLink>
                <SocialLink href={SOCIAL_LINKS.facebook} label="Facebook">
                  <Facebook className="h-5 w-5" />
                </SocialLink>
                <SocialLink href={SOCIAL_LINKS.linkedin} label="LinkedIn">
                  <Linkedin className="h-5 w-5" />
                </SocialLink>
                <SocialLink href={SOCIAL_LINKS.youtube} label="YouTube">
                  <Youtube className="h-5 w-5" />
                </SocialLink>
                <SocialLink href={SOCIAL_LINKS.tiktok} label="TikTok">
                  <TikTokIcon className="h-5 w-5" />
                </SocialLink>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.25, 0.4, 0.25, 1] }}
        className={cn(
          'jse-navbar-header fixed top-0 right-0 left-0 z-50 shadow-lg transition-shadow duration-300',
          scrolled && 'jse-navbar-header--scrolled shadow-xl',
        )}
      >
        {/*
        Dois modos por largura de viewport (media queries em
        `src/styles/navbar-modes.css`), não por container query:
          - < 1440px -> hamburger + drawer completo;
          - 1440px+  -> ícones + rótulos + CTAs com rótulos.
        Quando a tela diminui, os itens agrupam até virar hamburger.
        O limite vem da soma medida (marca 204 + menu 715 + CTAs 281 + gaps),
        então a troca acontece antes de qualquer colisão.
      */}
        <div className="jse-navbar-row flex items-center justify-between gap-2 px-4 py-2 min-[1536px]:px-8 min-[1800px]:px-12 sm:px-6">
          {/*
          A marca não é H1: cada página pública tem o seu próprio H1. Manter o
          nome da empresa como H1 faria toda página do portal anunciar o mesmo
          título principal para leitores de tela e buscadores.
        */}
          <Link
            to="/"
            className="jse-navbar-brand flex shrink-0 items-center gap-2 pl-1 sm:gap-3 sm:pl-2"
          >
            <motion.img
              src={
                resolvedTheme === 'dark' ? IMAGES.logo.dark : IMAGES.logo.light
              }
              alt={COMPANY.name}
              className="drop-shadow-glow h-[52px] w-auto shrink-0 min-[390px]:h-[56px] min-[1440px]:h-[60px]"
              whileHover={{ scale: 1.05 }}
              loading="eager"
            />
            {/*
            A marca é intocável: nome completo sempre visível, sem truncar e sem
            sumir em breakpoint nenhum. A navegação é que se adapta — em telas
            estreitas os grupos passam ao drawer completo, e a marca mantém
            `whitespace-nowrap` para nunca virar "J&S Empre...".
          */}
            <span className="text-foreground text-[20px] font-extrabold tracking-tight whitespace-nowrap min-[390px]:text-[22px] min-[1440px]:text-[24px]">
              {COMPANY.brand}
            </span>
          </Link>

          <nav
            ref={dropdownContainerRef}
            aria-label="Navegação principal"
            className="jse-nav-primary"
          >
            {PUBLIC_PRIMARY_NAV.map((item) => {
              return item.children ? (
                <PrimaryDropdown
                  key={item.label}
                  item={item}
                  open={openDropdown === item.label}
                  onToggle={() =>
                    setOpenDropdown((prev) =>
                      prev === item.label ? null : item.label,
                    )
                  }
                  onClose={() => setOpenDropdown(null)}
                />
              ) : (
                <PrimaryLink key={item.label} item={item} />
              );
            })}
          </nav>

          <div className="jse-nav-ctas flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              className="h-9 w-9"
            >
              {resolvedTheme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>

            {/*
            A ação primária de cadastro. Ela aparece somente no desktop completo
            (container >= 1440px); abaixo disso o drawer oficial oferece
            "Cadastrar Currículo". Não existe modo intermediário somente com ícones.
            A jornada "Quero uma vaga" do hero não substitui este acesso: são
            destinos diferentes (/trabalhe-conosco).
          */}
            <Button
              to={PUBLIC_PRIMARY_ACTIONS.cadastrarCurriculo}
              variant="outline"
              size="sm"
              aria-label="Cadastrar Currículo"
              title="Cadastrar Currículo"
              className="jse-nav-cta h-9 gap-1.5 px-2 text-xs font-medium"
            >
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="jse-nav-cta-label">Cadastrar Currículo</span>
            </Button>

            {/*
            O acesso ("Entrar" / "Meu Painel") acompanha o modo desktop; no
            mobile ele vive no drawer, que já oferece os dois destinos.
          */}
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                aria-label="Meu Painel"
                className="jse-nav-cta"
              >
                <Button
                  variant="primary"
                  size="sm"
                  className="h-9 gap-1.5 px-2 text-xs font-medium"
                >
                  <LayoutDashboard
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="jse-nav-cta-label">Meu Painel</span>
                </Button>
              </Link>
            ) : (
              <Link to="/login" aria-label="Entrar" className="jse-nav-cta">
                <Button
                  variant="primary"
                  size="sm"
                  className="h-9 gap-1.5 px-2 text-xs font-medium"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="jse-nav-cta-label">Entrar</span>
                </Button>
              </Link>
            )}

            <button
              type="button"
              onClick={openMenu}
              aria-expanded={isOpen}
              aria-label="Abrir menu"
              className="jse-nav-burger hover:bg-muted ml-1 shrink-0 items-center justify-center rounded-md p-2 transition-colors"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </motion.header>

      {createPortal(drawerContent, document.body)}
    </>
  );
}

/** Link simples da barra principal, com destaque para rotas filhas. */
function PrimaryLink({ item }: { item: PublicNavItem }) {
  const location = useLocation();
  const { icon: Icon } = item;
  const active = isActivePath(location.pathname, item.href);

  return (
    <Link
      to={item.href}
      onClick={
        item.href === '/'
          ? () => window.scrollTo({ top: 0, behavior: 'smooth' })
          : undefined
      }
      className={cn(
        'jse-nav-item rounded-md text-sm font-medium transition-colors duration-200',
        active ? 'text-primary' : 'text-muted-foreground hover:text-primary',
      )}
      aria-current={active ? 'page' : undefined}
      aria-label={item.label}
      title={item.label}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {/*
        O texto sempre acompanha o ícone no modo desktop. Em larguras menores,
        este link sai do layout e permanece disponível no drawer completo.
      */}
      <span className="jse-nav-label">{item.label}</span>
    </Link>
  );
}

/**
 * Item com submenu: o link abre a página e o botão à direita abre as opções.
 * Nada depende de hover — teclado e toque funcionam igual.
 */
function PrimaryDropdown({
  item,
  open,
  onToggle,
  onClose,
}: {
  item: PublicNavItem;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const location = useLocation();
  const { icon: Icon, children = [] } = item;
  const active = isActivePath(location.pathname, item.href);

  return (
    <div className="relative flex items-center">
      <Link
        to={item.href}
        className={cn(
          'jse-nav-item rounded-l-md text-sm font-medium transition-colors duration-200',
          active ? 'text-primary' : 'text-muted-foreground hover:text-primary',
        )}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        title={item.label}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="jse-nav-label">{item.label}</span>
      </Link>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Abrir opções de ${item.label}`}
        className={cn(
          'rounded-r-md p-1 transition-colors duration-200',
          active ? 'text-primary' : 'text-muted-foreground hover:text-primary',
        )}
      >
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="border-border bg-background absolute top-full left-0 z-50 mt-2 max-h-[70vh] min-w-[260px] overflow-y-auto rounded-xl border p-1 shadow-xl"
          >
            {children.map((child) => {
              const ChildIcon = child.icon;

              return (
                <Link
                  key={`${child.label}-${child.href}`}
                  to={child.href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-200',
                    isActivePath(location.pathname, child.href)
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <ChildIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {child.label}
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileAccordion({
  title,
  links,
  onClose,
}: {
  title: string;
  links: PublicNavItem[];
  onClose: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const containsActive = useMemo(
    () => links.some((link) => isActivePath(location.pathname, link.href)),
    [links, location.pathname],
  );

  return (
    <motion.div
      variants={itemVariants}
      className="border-border/50 rounded-xl border p-1"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="text-foreground hover:text-primary flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-200"
        aria-expanded={isOpen}
        aria-controls={`drawer-accordion-${title}`}
      >
        <span className="flex items-center gap-2">
          <span
            className={cn(
              'text-xs font-bold tracking-wider uppercase',
              containsActive ? 'text-primary' : 'text-primary/80',
            )}
          >
            {title}
          </span>
        </span>
        <motion.span
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ duration: 0.2 }}
        >
          {isOpen ? (
            <X className="text-muted-foreground h-4 w-4" />
          ) : (
            <ChevronRight className="text-muted-foreground h-4 w-4" />
          )}
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`drawer-accordion-${title}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.25, 0.4, 0.25, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-0.5 px-2 pt-1 pb-1.5">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={`${link.label}-${link.href}`}
                    to={link.href}
                    onClick={onClose}
                    className={cn(
                      'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors duration-200',
                      isActivePath(location.pathname, link.href)
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ scale: 1.1 }}
      className="bg-muted text-muted-foreground hover:bg-primary hover:text-primary-foreground flex h-10 w-10 items-center justify-center rounded-full transition-colors"
      aria-label={label}
    >
      {children}
    </motion.a>
  );
}
