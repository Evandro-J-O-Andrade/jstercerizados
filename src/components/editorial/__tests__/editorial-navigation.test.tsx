import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import JSEEditorialPortal, {
  type JSEArticle,
} from '@/components/editorial/JSEEditorialPortal';
import { BLOG_EDITORIAL_TOPICS } from '@/components/editorial/editorial-topics';

const articles: JSEArticle[] = [
  {
    id: '1',
    slug: 'como-fazer-um-curriculo-que-se-destaque',
    title: 'Currículo',
    category: 'Carreira',
    href: '/blog/como-fazer-um-curriculo-que-se-destaque',
  },
  {
    id: '2',
    slug: 'como-se-preparar-para-entrevista',
    title: 'Entrevista',
    category: 'Entrevista',
    href: '/blog/como-se-preparar-para-entrevista',
  },
  {
    id: '3',
    slug: 'recrutamento-e-selecao-como-funciona',
    title: 'RH',
    category: 'RH',
    href: '/blog/recrutamento-e-selecao-como-funciona',
  },
  {
    id: '4',
    slug: 'mao-de-obra-temporaria-ou-efetiva',
    title: 'Empresas',
    category: 'Empresas',
    href: '/blog/mao-de-obra-temporaria-ou-efetiva',
  },
  {
    id: '5',
    slug: 'tendencias-de-rh-2026',
    title: 'Tendências',
    category: 'Tendências',
    href: '/blog/tendencias-de-rh-2026',
  },
];

function Harness() {
  return (
    <MemoryRouter initialEntries={['/blog']}>
      <Routes>
        <Route
          path="/blog"
          element={
            <JSEEditorialPortal
              hero={{ title: 'Blog', description: 'Desc' }}
              topics={BLOG_EDITORIAL_TOPICS}
              articles={articles}
              courses={[]}
            />
          }
        />
        <Route path="*" element={<div />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('JSEEditorialPortal navigation/topics', () => {
  it('renderiza 12 cards temáticos com ação acessível', () => {
    render(<Harness />);
    const grid = screen.getByLabelText('Temas profissionais');
    const links = within(grid).getAllByRole('link');
    const buttons = within(grid).getAllByRole('button');
    expect(links.length + buttons.length).toBe(12);
  });

  it('cards de artigo publicado navegam para o conteúdo correto', () => {
    render(<Harness />);
    const grid = screen.getByLabelText('Temas profissionais');
    expect(
      within(grid).getByRole('link', { name: /currículo profissional/i }),
    ).toHaveAttribute('href', '/blog/como-fazer-um-curriculo-que-se-destaque');
    expect(
      within(grid).getByRole('link', { name: /entrevista de emprego/i }),
    ).toHaveAttribute('href', '/blog/como-se-preparar-para-entrevista');
    expect(
      within(grid).getByRole('link', { name: /processo seletivo/i }),
    ).toHaveAttribute('href', '/blog/recrutamento-e-selecao-como-funciona');
    expect(
      within(grid).getByRole('link', { name: /tendências do mercado/i }),
    ).toHaveAttribute('href', '/blog/tendencias-de-rh-2026');
  });

  it('cards de domínio navegam para rotas reais', () => {
    render(<Harness />);
    const grid = screen.getByLabelText('Temas profissionais');
    expect(
      within(grid).getByRole('link', { name: /cursos e qualificação/i }),
    ).toHaveAttribute('href', '/cursos');
    expect(
      within(grid).getByRole('link', { name: /facilities e terceirização/i }),
    ).toHaveAttribute('href', '/servicos/facilities');
    expect(
      within(grid).getByRole('link', { name: /vagas e oportunidades/i }),
    ).toHaveAttribute('href', '/vagas/');
  });

  it('cards sem conteúdo publicado específico mostram estado honesto ao filtrar', () => {
    render(<Harness />);
    const grid = screen.getByLabelText('Temas profissionais');
    const primeiro = within(grid).getByRole('button', {
      name: /primeiro emprego/i,
    });
    fireEvent.click(primeiro);
    expect(
      screen.getByText('Não há artigos publicados nesta categoria.'),
    ).toBeInTheDocument();
  });
});
