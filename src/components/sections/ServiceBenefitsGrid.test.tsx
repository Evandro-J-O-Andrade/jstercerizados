import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ServiceBenefitsGrid } from './ServiceBenefitsGrid';

describe('ServiceBenefitsGrid', () => {
  it('renders only published benefit strings, real context, and the supplied CTA', () => {
    render(
      <ServiceBenefitsGrid
        heading="Assessoria em RH para empresas"
        description="Gestão de pessoas e consultoria estratégica."
        benefits={[
          'Profissional de RH dedicado',
          'Otimização de processos internos',
          'Suporte em legislação trabalhista',
        ]}
        ctaHref="#solicitar-orcamento"
        ctaLabel="Solicitar orçamento"
        ctaAriaLabel="Solicitar orçamento para Assessoria em RH em Poá"
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Assessoria em RH para empresas' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Gestão de pessoas e consultoria estratégica.'),
    ).toBeInTheDocument();

    const list = screen.getByRole('list', { name: 'Benefícios do serviço' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    for (const title of [
      'Profissional de RH dedicado',
      'Otimização de processos internos',
      'Suporte em legislação trabalhista',
    ]) {
      expect(within(list).getByRole('heading', { name: title })).toBeVisible();
    }
    expect(
      within(list).queryByText(/equipe selecionada|certificada|24\/7/i),
    ).toBeNull();

    const cta = screen.getByRole('link', {
      name: 'Solicitar orçamento para Assessoria em RH em Poá',
    });
    expect(cta).toHaveAttribute('href', '#solicitar-orcamento');
    expect(list.className).toContain('sm:grid-cols-2');
    expect(list.className).toContain('lg:grid-cols-3');
  });

  it('does not render a benefit section or CTA when no approved benefits exist', () => {
    const { container } = render(
      <ServiceBenefitsGrid
        heading="Benefícios de Facilities"
        benefits={[]}
        ctaHref="https://wa.me/5511968380592"
        ctaLabel="Solicitar orçamento"
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
