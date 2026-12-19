import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { submitOwnJobApplication } from '@/services/job-application.service';
import { JobApplicationForm } from '@/components/forms/JobApplicationForm';

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('@/services/job-application.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/services/job-application.service')>();
  return { ...actual, submitOwnJobApplication: vi.fn() };
});
const job = {
  id: '11111111-1111-4111-8111-111111111111',
  tenantId: '22222222-2222-4222-8222-222222222222',
  title: 'Auxiliar de Laminação',
  city: 'Poá',
  state: 'SP',
  slug: 'auxiliar-de-laminacao-poa-2026-11',
};

function renderForm() {
  return render(
    <MemoryRouter initialEntries={[`/vagas/${job.slug}`]}>
      <JobApplicationForm job={job} />
    </MemoryRouter>,
  );
}

function LoginStateProbe() {
  const location = useLocation();
  return <output data-testid="login-state">{JSON.stringify(location.state)}</output>;
}

describe('JobApplicationForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('orienta o visitante a entrar sem alegar candidatura', () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      person: null,
      currentTenantId: null,
    } as ReturnType<typeof useAuth>);

    renderForm();

    expect(
      screen.getByRole('link', { name: /entrar para se candidatar/i }),
    ).toHaveAttribute('href', '/login');
    expect(
      screen.queryByText(/candidatura registrada/i),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/nome completo/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /enviar apresentação e anexar currículo no whatsapp/i,
      }),
    ).toBeInTheDocument();
  });

  it('retorna da autenticação à rota canônica da vaga', () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      person: null,
      currentTenantId: null,
    } as ReturnType<typeof useAuth>);

    render(
      <MemoryRouter initialEntries={[`/vagas/${job.slug}`]}>
        <Routes>
          <Route path="/vagas/:slug" element={<JobApplicationForm job={job} />} />
          <Route path="/login" element={<LoginStateProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole('link', { name: /entrar para se candidatar/i }),
    );

    expect(screen.getByTestId('login-state')).toHaveTextContent(
      '"pathname":"/vagas/auxiliar-de-laminacao-poa/"',
    );
  });

  it('só confirma depois que o serviço devolve a candidatura persistida', async () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: {
        id: '33333333-3333-4333-8333-333333333333',
        full_name: 'Ana Souza',
        email: 'ana@example.com',
      },
      currentTenantId: job.tenantId,
    } as ReturnType<typeof useAuth>);
    vi.mocked(submitOwnJobApplication).mockResolvedValue({
      status: 'created',
      applicationId: '55555555-5555-4555-8555-555555555555',
    });

    renderForm();
    expect(
      screen.getByRole('link', { name: /revisar currículo/i }),
    ).toHaveAttribute('href', '/candidato/curriculo');
    fireEvent.change(screen.getByLabelText(/apresentação ao recrutador/i), {
      target: { value: 'Tenho experiência na área.' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /enviar candidatura/i }),
    );

    await waitFor(() =>
      expect(screen.getByText(/candidatura registrada/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/55555555/i)).toBeInTheDocument();
    expect(submitOwnJobApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        jobId: job.id,
        tenantId: job.tenantId,
        personId: '33333333-3333-4333-8333-333333333333',
        coverLetter: 'Tenho experiência na área.',
      }),
    );
  });

  it('informa duplicidade sem criar falso novo sucesso', async () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: {
        id: '33333333-3333-4333-8333-333333333333',
        full_name: 'Ana Souza',
        email: 'ana@example.com',
      },
      currentTenantId: job.tenantId,
    } as ReturnType<typeof useAuth>);
    vi.mocked(submitOwnJobApplication).mockResolvedValue({
      status: 'existing',
      applicationId: '66666666-6666-4666-8666-666666666666',
    });

    renderForm();
    fireEvent.click(
      screen.getByRole('button', { name: /enviar candidatura/i }),
    );

    expect(
      await screen.findByText(/você já se candidatou a esta vaga/i),
    ).toBeInTheDocument();
  });

  it('não mostra sucesso quando a persistência falha', async () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: {
        id: '33333333-3333-4333-8333-333333333333',
        full_name: 'Ana Souza',
        email: 'ana@example.com',
      },
      currentTenantId: job.tenantId,
    } as ReturnType<typeof useAuth>);
    vi.mocked(submitOwnJobApplication).mockRejectedValue(
      new Error('Falha controlada'),
    );

    renderForm();
    fireEvent.click(
      screen.getByRole('button', { name: /enviar candidatura/i }),
    );

    expect(
      await screen.findByText(/não foi possível registrar sua candidatura/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/candidatura registrada/i),
    ).not.toBeInTheDocument();
  });
});
