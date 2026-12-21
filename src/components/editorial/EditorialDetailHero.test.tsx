import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { EditorialDetailHero } from './EditorialDetailHero';

describe('EditorialDetailHero', () => {
  it('renders one readable heading before the visual, with a non-cropped eager image', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <EditorialDetailHero
          title="Portaria e Atendimento"
          description="Tema de qualificação"
          backHref="/cursos"
          backLabel="Voltar para cursos"
          media={{ src: '/images/test.webp', alt: 'Profissionais de portaria' }}
        />
      </MemoryRouter>,
    );
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html.indexOf('<h1')).toBeLessThan(html.indexOf('<img'));
    expect(html).toContain('100svh');
    expect(html).toContain('object-fit:contain');
    expect(html).toContain('alt="Profissionais de portaria"');
    expect(html).toContain('fetchPriority="high"');
    expect(html).not.toContain('srcSet=');
    expect(html).toContain('href="/cursos"');
  });
});
