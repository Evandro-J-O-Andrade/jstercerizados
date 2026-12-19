import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  LogIn,
  Upload,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Textarea';
import {
  JobApplicationError,
  submitOwnJobApplication,
  type SubmitOwnJobApplicationResult,
} from '@/services/job-application.service';
import { JobApplicationWhatsAppFallback } from './JobApplicationWhatsAppFallback';
import { buildPublicJobPath } from '@/utils/job-slug-alias';

interface JobApplicationFormProps {
  job: {
    id: string;
    tenantId?: string;
    title: string;
    city: string;
    state: string;
    slug?: string;
  };
  /** Quando falso, não renderiza o JobApplicationWhatsAppFallback interno
   *  (útil quando o componente pai já renderiza o fallback separado). */
  showWhatsAppFallback?: boolean;
}
function protocolOf(applicationId: string): string {
  return applicationId.slice(0, 8).toUpperCase();
}

export function JobApplicationForm({
  job,
  showWhatsAppFallback = true,
}: JobApplicationFormProps) {
  const { isAuthenticated, isLoading, person, currentTenantId } = useAuth();
  const [coverLetter, setCoverLetter] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitOwnJobApplicationResult | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const returnPath = job.slug ? buildPublicJobPath(job.slug) : '/vagas/';

  if (isLoading) {
    return (
      <Card variant="default" className="rounded-2xl p-6 sm:p-8">
        <p role="status" className="text-muted-foreground text-sm">
          Verificando sua sessão para a candidatura…
        </p>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-4">
        <Card variant="default" className="rounded-2xl p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="bg-primary/10 text-primary rounded-xl p-3">
              <LogIn aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-foreground text-xl font-bold">
                Entre para se candidatar
              </h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                Sua conta protege seus dados, evita candidaturas duplicadas e
                permite acompanhar o processo seletivo.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/login"
                  state={{ from: { pathname: returnPath } }}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex min-h-11 items-center rounded-lg px-5 py-2.5 text-sm font-semibold"
                >
                  Entrar para se candidatar
                </Link>
                <Link
                  to="/cadastro/candidato"
                  className="border-border text-foreground hover:bg-muted inline-flex min-h-11 items-center rounded-lg border px-5 py-2.5 text-sm font-semibold"
                >
                  Criar conta de candidato
                </Link>
              </div>
            </div>
          </div>
        </Card>

        {showWhatsAppFallback && (
          <JobApplicationWhatsAppFallback
            jobTitle={job.title}
            city={job.city}
            state={job.state}
            slug={job.slug}
          />
        )}
      </div>
    );
  }

  if (
    !person ||
    !currentTenantId ||
    !job.tenantId ||
    currentTenantId !== job.tenantId
  ) {
    return (
      <Card variant="default" className="rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <AlertCircle
            aria-hidden="true"
            className="text-warning mt-1 h-5 w-5 shrink-0"
          />
          <div>
            <h3 className="text-foreground font-semibold">
              Complete o contexto da sua conta
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Selecione a empresa vinculada ao seu cadastro e confirme seu
              perfil antes de enviar a candidatura.
            </p>
            <Link
              to="/selecionar-tenant"
              state={{ from: { pathname: returnPath } }}
              className="text-primary mt-4 inline-flex min-h-11 items-center font-semibold underline"
            >
              Selecionar empresa
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const jobTenantId = job.tenantId;

  if (result) {
    const isExisting = result.status === 'existing';
    return (
      <Card variant="default" className="rounded-2xl p-6 sm:p-8">
        <div role="status" className="flex items-start gap-4">
          <CheckCircle2
            aria-hidden="true"
            className="text-success mt-1 h-6 w-6 shrink-0"
          />
          <div>
            <h3 className="text-foreground text-xl font-bold">
              {isExisting
                ? 'Você já se candidatou a esta vaga'
                : 'Candidatura registrada'}
            </h3>
            <p className="text-muted-foreground mt-2 text-sm">
              {isExisting
                ? 'Mantivemos a candidatura original para evitar registros duplicados.'
                : 'A J&S Empregos LTDA recebeu sua candidatura no sistema.'}
            </p>
            <p className="text-foreground mt-4 text-sm font-semibold">
              Protocolo: {protocolOf(result.applicationId)}
            </p>
            <Link
              to="/candidato/candidaturas"
              className="text-primary mt-4 inline-flex min-h-11 items-center gap-2 font-semibold underline"
            >
              <FileCheck2 aria-hidden="true" className="h-4 w-4" />
              Acompanhar candidaturas
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const submission = await submitOwnJobApplication({
        jobId: job.id,
        tenantId: jobTenantId,
        personId: person.id,
        coverLetter,
      });
      setResult(submission);
    } catch (submissionError) {
      setError(
        submissionError instanceof JobApplicationError
          ? submissionError.message
          : 'Não foi possível registrar sua candidatura. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card variant="default" className="rounded-2xl p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="bg-primary/10 text-primary rounded-xl p-3">
            <UserRound aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-foreground text-xl font-bold">
              Candidatar-se como {person.full_name}
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Usaremos os dados e o currículo já cadastrados no seu perfil. Você
              poderá acompanhar o andamento na Área do Candidato.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <Textarea
            id="job-cover-letter"
            label="Apresentação ao recrutador (opcional)"
            value={coverLetter}
            onChange={(event) => setCoverLetter(event.target.value)}
            rows={5}
            maxLength={3000}
            placeholder="Conte brevemente por que esta oportunidade combina com seu perfil."
          />
          <p className="text-muted-foreground mt-2 text-xs">
            Nenhum arquivo novo será enviado nesta etapa. Atualize seu currículo
            pela Área do Candidato antes de continuar, se necessário.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/10 text-destructive mt-5 rounded-xl border p-4 text-sm"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            <FileCheck2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Enviar candidatura
          </Button>
          <div className="flex flex-wrap gap-4">
            <Link
              to="/candidato/curriculo"
              className="text-primary inline-flex min-h-11 items-center gap-2 font-semibold underline"
            >
              <Upload aria-hidden="true" className="h-4 w-4" />
              Revisar currículo
            </Link>
            <Link
              to="/candidato/perfil"
              className="text-primary inline-flex min-h-11 items-center font-semibold underline"
            >
              Revisar meu perfil
            </Link>
          </div>
        </div>
      </Card>
    </form>
  );
}
