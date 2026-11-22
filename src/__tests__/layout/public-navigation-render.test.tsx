/**
 * Testes de renderização da navegação pública.
 *
 * Verificam o que o catálogo único produz na tela: seis destinos no desktop,
 * submenu acessível por clique (sem depender de hover), quatro destinos + atalho
 * "Menu" no rodapé inferior e abertura do mesmo drawer pelo atalho.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ useAuth: vi.fn(), useTheme: vi.fn() }));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: mocks.useAuth }));
vi.mock('@/contexts/ThemeContext', () => ({ useTheme: mocks.useTheme }));

import { Navbar } from '@/components/layout/Navbar';
import { PublicBottomNavigation } from '@/components/layout/PublicBottomNavigation';
import { MobileNavProvider } from '@/contexts/MobileNavContext';

function renderNav(ui: React.ReactNode, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <MobileNavProvider>{ui}</MobileNavProvider>
    </MemoryRouter>,
  );
}

describe('Navbar desktop', () => {
  beforeEach(() => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: false });
    mocks.useTheme.mockReturnValue({
      resolvedTheme: 'light',
      toggleTheme: vi.fn(),
    });
  });

  it('exibe os sete destinos aprovados na barra principal, incluindo Contato', () => {
    renderNav(<Navbar />);
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Início',
      'Vagas',
      'Serviços',
      'Empresas',
      'Cursos',
      'Conteúdos',
      'Contato',
    ]);
    // Contato é porta de entrada comercial: precisa existir como destino real.
    expect(links.some((link) => link.getAttribute('href') === '/contato')).toBe(true);
  });

  it('mantém Cadastrar Currículo e Contato acessíveis em toda largura', () => {
    renderNav(<Navbar />);

// CTA de currículo: presença permanente com nome acessível e tooltip.
    // A visibilidade é controlada por CSS container query (jse-nav-cta),
    // não por breakpoint de viewport.
    const cadastro = screen.getAllByRole('link').find(
      (l) => l.getAttribute('href') === '/trabalhe-conosco',
    );
    expect(cadastro).toBeTruthy();
    expect(cadastro?.getAttribute('title')).toBeTruthy();
    // A classe canônica indica que o CTA é condicionado por container query.
    expect(cadastro?.className).toMatch(/jse-nav-cta/);
    // O rótulo completo é condicionado pelo mesmo mecanismo.
    const rotulo = cadastro?.querySelector('span');
    expect(rotulo?.className).toMatch(/jse-nav-cta-label/);

    // Contato: link direto com nome acessível (não depende do texto visível).
    const contato = screen.getByRole('link', { name: 'Contato' });
    expect(contato.getAttribute('href')).toBe('/contato');
    expect(contato.getAttribute('title')).toBe('Contato');
  });

  it('mantém Cadastrar Currículo acessível no mobile pelo drawer', () => {
    renderNav(<Navbar />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    // O CTA sai da barra estreita, mas continua a um clique de distância.
    const noDrawer = screen.getAllByRole('link', { name: 'Cadastrar Currículo' });
    expect(noDrawer.length).toBeGreaterThan(0);
    expect(noDrawer.some((link) => link.getAttribute('href') === '/trabalhe-conosco')).toBe(true);
  });

  it('preserva o link direto de Contato e o acionador de submenu separado', () => {
    renderNav(<Navbar />);
    // O dropdown não substitui a página: link + botão coexistem.
    expect(screen.getByRole('link', { name: 'Contato' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Abrir opções de Contato' }),
    ).toBeTruthy();
  });

  it('abre o submenu de Empresas por clique, sem exigir hover', () => {
    renderNav(<Navbar />);
    const trigger = screen.getByRole('button', { name: 'Abrir opções de Empresas' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Divulgar Vaga' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Conteúdos para Empresas' }),
    ).toBeTruthy();
  });

  it('não usa H1 para a marca (cada página tem o seu próprio H1)', () => {
    renderNav(<Navbar />);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('concorda com o rodapé inferior ao abrir o mesmo drawer', () => {
    renderNav(
      <>
        <Navbar />
        <PublicBottomNavigation />
      </>,
    );

    expect(screen.queryByRole('button', { name: 'Fechar menu' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu completo' }));
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toBeTruthy();
  });
});

describe('Navbar adaptativa (marca íntegra, navegação progressiva)', () => {
  beforeEach(() => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: false });
    mocks.useTheme.mockReturnValue({ resolvedTheme: 'light', toggleTheme: vi.fn() });
  });

  it('exibe a marca completa, sem truncar, em qualquer largura', () => {
    renderNav(<Navbar />);
    // A marca é link para a raiz e carrega o nome por extenso.
    const marca = screen.getByRole('link', { name: /J&S Empregos/ });
    expect(marca).toHaveTextContent('J&S Empregos');
    // `truncate` foi a causa do "J&S Empre..." na captura do proprietário: a
    // marca nunca pode depender de ellipsis para caber.
    expect(marca.className).not.toMatch(/\btruncate\b/);
    // O link não encolhe e o texto fica sempre inteiro, em uma linha.
    expect(marca.className).toMatch(/\bshrink-0\b/);
    const texto = marca.querySelector('span');
    expect(texto?.className).toMatch(/\bwhitespace-nowrap\b/);
    expect(texto?.className).not.toMatch(/\btruncate\b/);
  });

  it('mantém nome acessível e tooltip quando o rótulo vira só ícone', () => {
    renderNav(<Navbar />);
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });

    for (const link of within(nav).getAllByRole('link')) {
      const nome = link.getAttribute('aria-label');
      expect(nome).toBeTruthy();
      expect(link).toHaveAttribute('title', nome as string);
    }
  });

  it('alterna o rótulo visual entre modo compacto e completo', () => {
    renderNav(<Navbar />);
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    const vagas = within(nav).getByRole('link', { name: 'Vagas' });
    const rotulo = vagas.querySelector('span');

    expect(rotulo).toBeTruthy();
    // A classe canônica jse-nav-label é condicionada por container query,
    // não por breakpoint de viewport.
    expect(rotulo?.className).toMatch(/jse-nav-label/);
    expect(rotulo?.textContent).toBe('Vagas');
    // A barra só é exibida no desktop; abaixo do container query o drawer assume.
    expect(nav.className).toMatch(/jse-nav-primary/);
  });

  it('preserva o acionador de submenu como botão separado do link principal', () => {
    renderNav(<Navbar />);
    const servicos = screen.getByRole('link', { name: 'Serviços' });
    const trigger = screen.getByRole('button', { name: 'Abrir opções de Serviços' });

    expect(servicos.tagName).toBe('A');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('aria-haspopup', 'true');
  });

  it('só recolhe a ação de acesso nas larguras sem espaço (abaixo de sm)', () => {
    renderNav(<Navbar />);
    const entrar = screen.getByRole('link', { name: 'Entrar' });
    // A classe canônica jse-nav-cta controla a visibilidade por container query.
    expect(entrar.className).toMatch(/jse-nav-cta/);
  });
});

describe('PublicBottomNavigation', () => {
  beforeEach(() => {
    mocks.useAuth.mockReturnValue({ isAuthenticated: false });
    mocks.useTheme.mockReturnValue({ resolvedTheme: 'light', toggleTheme: vi.fn() });
  });

  it('tem quatro destinos comerciais e o atalho Menu', () => {
    renderNav(<PublicBottomNavigation />);
    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Início',
      'Vagas',
      'Serviços',
      'Cursos',
    ]);
    expect(
      within(nav).getByRole('button', { name: 'Abrir menu completo' }),
    ).toBeTruthy();
  });

  it('marca rota descendente como ativa', () => {
    renderNav(<PublicBottomNavigation />, '/cursos/portaria');
    const nav = screen.getByRole('navigation', { name: 'Navegação inferior' });
    expect(within(nav).getByRole('link', { name: 'Cursos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

