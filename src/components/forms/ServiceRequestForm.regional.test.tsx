import type { ComponentType } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ServiceRequestForm } from './ServiceRequestForm';

const RegionalServiceRequestForm =
  ServiceRequestForm as unknown as ComponentType<{
    serviceSlug?: string;
    serviceLabel?: string;
    initialCity?: string;
  }>;

describe('regional service request prefill', () => {
  it('prefills city and a real published service not in the legacy option list', async () => {
    render(
      <MemoryRouter>
        <RegionalServiceRequestForm
          serviceSlug="terceirizacao"
          serviceLabel="Terceirização"
          initialCity="Poá"
        />
      </MemoryRouter>,
    );

    const city = screen.getByLabelText('Cidade');
    const service = screen.getByLabelText('Serviço');
    await waitFor(() => {
      expect(city).toHaveValue('Poá');
      expect(service).toHaveValue('terceirizacao');
    });
    expect(screen.getByRole('option', { name: 'Terceirização' })).toHaveValue(
      'terceirizacao',
    );

    fireEvent.change(city, { target: { value: 'Ferraz de Vasconcelos' } });
    expect(city).toHaveValue('Ferraz de Vasconcelos');
  });
});
