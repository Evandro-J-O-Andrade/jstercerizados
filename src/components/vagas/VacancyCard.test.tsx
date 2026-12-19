import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { VacancyCard } from './VacancyCard';
import type { Vaga } from '@/types/common';

describe('VacancyCard', () => {
  it('prioriza os dados da oportunidade e direciona ao detalhe sem descrição longa', () => {
    const vaga: Vaga = { id: '1', slug: 'auxiliar-de-laminacao-poa-2026-11', titulo: 'Auxiliar de Laminação', cidade: 'Poá', estado: 'SP', modalidade: 'PRESENCIAL', tipoContrato: 'CLT', descricao: 'Uma descrição extensa que pertence ao detalhe.', status: 'ATIVA', data_publicacao: '2026-11-01' };
    render(<MemoryRouter><VacancyCard vaga={vaga} /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: vaga.titulo })).toBeTruthy();
    expect(screen.getByText('Poá, SP')).toBeTruthy();
    expect(screen.getByText('Presencial')).toBeTruthy();
    expect(screen.queryByText(vaga.descricao!)).toBeNull();
    expect(screen.getByRole('link', { name: /ver oportunidade/i }).getAttribute('href')).toBe('/vagas/auxiliar-de-laminacao-poa/');
    expect(screen.getByRole('link', { name: /candidatar-se/i }).getAttribute('href')).toBe('/vagas/auxiliar-de-laminacao-poa/#candidatura');
  });
});
