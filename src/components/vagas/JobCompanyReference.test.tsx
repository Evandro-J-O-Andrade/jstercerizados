import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { JobCompanyReference } from './JobCompanyReference';

describe('JobCompanyReference', () => {
  it('exibe a referência real do cliente e os links autorizados', () => {
    render(
      <MemoryRouter>
        <JobCompanyReference
          companyName="Abarca Móveis"
          companyLogo="/images/clientes/Abarca Moveis.jpg"
          companyWebsite="https://www.abarcamoveis.com.br/"
          whatsappUrl="https://wa.me/551123505222?text=Vaga"
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('img', { name: /Abarca Móveis/i })).toHaveAttribute(
      'src',
      '/images/clientes/Abarca Moveis.jpg',
    );
    expect(
      screen.getByRole('link', { name: /ver cliente na j&s/i }),
    ).toHaveAttribute('href', '/clientes');
    expect(
      screen.getByRole('link', { name: /visitar site da empresa/i }),
    ).toHaveAttribute('href', 'https://www.abarcamoveis.com.br/');
    expect(
      screen.getByRole('link', { name: /enviar vaga pelo whatsapp/i }),
    ).toHaveAttribute('href', 'https://wa.me/551123505222?text=Vaga');
  });

  it('não cria link de WhatsApp quando o banco não fornece contato válido', () => {
    render(
      <MemoryRouter>
        <JobCompanyReference companyName="Empresa" whatsappUrl={null} />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole('link', { name: /enviar vaga pelo whatsapp/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/WhatsApp da empresa não cadastrado/i),
    ).toBeInTheDocument();
  });
});
