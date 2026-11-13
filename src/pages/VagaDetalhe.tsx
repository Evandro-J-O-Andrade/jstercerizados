import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/common/Container';
import { JobApplicationForm } from '@/components/forms/JobApplicationForm';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { usePublicJobBySlugAsVaga } from '@/hooks/useJobs';
import { getSupabaseClient } from '@/lib/supabase';
import { COMPANY } from '@/config';
import { SafeImage } from '@/components/ui/SafeImage';
import {
  ArrowLeft,
  MapPin,
  Clock,
  DollarSign,
  Briefcase,
  CalendarDays,
  Hourglass,
} from 'lucide-react';

const CONTRATO_LABELS: Record<string, string> = {
  CLT: 'CLT',
  ESTAGIO: 'Estágio',
  TEMPORARIO: 'Temporário',
  FREELA: 'Freelance',
  TERCEIRIZADO: 'Terceirizado',
  CD: 'C/D',
};

const MODALIDADE_LABELS: Record<string, string> = {
  PRESENCIAL: 'Presencial',
  HIBRIDO: 'Híbrido',
  REMOTO: 'Remoto',
};

const NIVEL_LABELS: Record<string, string> = {
  ESTAGIO: 'Estágio',
  JUNIOR: 'Júnior',
  PLENO: 'Pleno',
  SENIOR: 'Sênior',
  MASTER: 'Master',
  LIDERANCA: 'Liderança',
};

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return null;
  }
}

export default function VagaDetalhe() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { job: vaga, isLoading, isNotFound, error, refetch } =
    usePublicJobBySlugAsVaga(slug);

  // Redireciona slugs antigos para o novo endereço da vaga
  useEffect(() => {
    if (!slug || !isNotFound || isLoading) return;

    let cancelled = false;
    (async () => {
      try {
        const supabase = getSupabaseClient();
        if (!supabase) return;

        const { data, error } = await supabase
          .from('job_slug_redirects')
          .select('new_slug')
          .eq('old_slug', slug)
          .maybeSingle();

        if (cancelled) return;

        if (!error && data?.new_slug) {
          navigate(`/vagas/${data.new_slug}`, { replace: true });
        }
      } catch {
        // Não bloqueia o fluxo se a consulta falhar
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, isNotFound, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <p className="text-muted-foreground">Carregando vaga...</p>
      </div>
    );
  }

  if (!vaga || isNotFound) {
    // `error` != null significa falha de consulta (rede, RLS, PostgREST), não
    // ausência da vaga. Nesse caso não afirmamos "vaga não encontrada":
    // oferecemos nova tentativa e preservamos a URL canônica para o visitante.
    if (error) {
      return (
        <div className="min-h-screen">
          <SEO
            title={`Vaga indisponível — ${COMPANY.name}`}
            description="Não foi possível carregar esta vaga agora."
            noindex
          />
          <Section className="pt-20 md:pt-28">
            <Container>
              <div
                role="alert"
                className="mx-auto max-w-xl rounded-2xl border p-8 text-center"
              >
                <h1 className="text-foreground text-2xl font-bold">
                  Não foi possível carregar a vaga
                </h1>
                <p className="text-muted-foreground mt-3 text-sm">
                  Houve uma falha ao consultar os dados desta oportunidade. Ela
                  pode continuar existindo — tente novamente em instantes.
                </p>
                <p className="text-muted-foreground mt-2 text-xs">
                  Código técnico: {error}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="bg-primary text-primary-foreground rounded-lg px-5 py-2 text-sm font-semibold"
                  >
                    Tentar novamente
                  </button>
                  <Link
                    to="/vagas"
                    className="border-border rounded-lg border px-5 py-2 text-sm font-semibold"
                  >
                    Ver todas as vagas
                  </Link>
                </div>
              </div>
            </Container>
          </Section>
        </div>
      );
    }

    return (
      <div className="min-h-screen">
        <Section className="pt-20 md:pt-28">
          <Container>
            <NotFoundState
              title="Vaga não encontrada"
              message="A vaga que você está procurando não existe ou foi preenchida."
              backLabel="Ver todas as vagas"
              onBack={() => navigate('/vagas')}
            />
          </Container>
        </Section>
      </div>
    );
  }

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });

  const publishedAtLabel = formatDate(vaga.dataPublicacao);
  const expiresAtLabel = formatDate(vaga.expiresAt);
  const qtyVagas =
    typeof vaga.vagas === 'number' && vaga.vagas > 1
      ? `${vaga.vagas} vagas`
      : null;
  const nivelLabel = vaga.nivel ? NIVEL_LABELS[vaga.nivel] : null;
  const salaryDisplay =
    vaga.salarioMin != null
      ? `${formatCurrency(vaga.salarioMin)}${
          vaga.salarioTipo === 'hora' ? ' / hora' : ''
        }${
          vaga.salarioTipo !== 'hora' && vaga.salarioMax
            ? ' – ' + formatCurrency(vaga.salarioMax)
            : ''
        }`
      : (vaga.salarioTexto ?? null);

  const employmentTypeMap: Record<string, string> = {
    CLT: 'FULL_TIME',
    ESTAGIO: 'INTERN',
    TEMPORARIO: 'TEMPORARY',
    FREELA: 'CONTRACTOR',
    TERCEIRIZADO: 'CONTRACTOR',
    CD: 'CONTRACTOR',
  };

  return (
    <div className="min-h-screen">
      <SEO
        title={`${vaga.titulo} — ${COMPANY.name}`}
        description={
          vaga.descricao || `Oportunidade de ${vaga.titulo} na ${COMPANY.name}.`
        }
        keywords={[
          vaga.titulo,
          vaga.area || '',
          'vaga',
          'emprego',
          'trabalho',
          COMPANY.name,
          'RH',
          'recrutamento',
          'seleção',
        ].filter(Boolean)}
        type="Article"
        image={vaga.imagemUrl || vaga.empresaLogo}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Vagas', href: '/vagas' },
          { label: vaga.titulo, href: `/vagas/${vaga.slug}` },
        ]}
        jobPosting={{
          title: vaga.titulo,
          description:
            vaga.descricao ||
            `Oportunidade de ${vaga.titulo} na ${COMPANY.name}.`,
          datePosted: vaga.data_publicacao || vaga.dataPublicacao,
          validThrough: vaga.expiresAt ?? undefined,
          hiringOrgName: vaga.empresa || undefined,
          hiringOrgLogo: vaga.empresaLogo || undefined,
          city: vaga.cidade,
          state: vaga.estado,
          employmentType: vaga.tipoContrato
            ? employmentTypeMap[vaga.tipoContrato]
            : undefined,
          workLocationType:
            vaga.modalidade === 'REMOTO' ? 'TELECOMMUTE' : undefined,
          salaryMin: vaga.salarioMin,
          salaryMax: vaga.salarioMax,
          salaryUnit: vaga.salarioTipo === 'hora' ? 'HOUR' : 'MONTH',
          benefits:
            vaga.beneficios && vaga.beneficios.length > 0
              ? vaga.beneficios
              : undefined,
          requirements: vaga.requisitos,
          responsibilities: vaga.responsibilities,
          slug: vaga.slug,
        }}
      />
      <Section className="pt-20 md:pt-32">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Link
              to="/vagas"
              className="text-muted-foreground hover:text-primary mb-6 flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para vagas
            </Link>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.6 }}
              className="mb-8 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                {vaga.empresaLogo && (
                  <Card
                    variant="default"
                    className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl p-0"
                  >
                    <SafeImage
                      src={vaga.empresaLogo}
                      alt={vaga.empresa ?? 'Logo da empresa'}
                      className="h-full w-full object-contain"
                    />
                  </Card>
                )}
                <div>
                  <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-5xl">
                    {vaga.titulo}
                  </h1>
                  {vaga.empresa && (
                    <p className="text-muted-foreground mt-2 text-lg">
                      {vaga.empresa}
                    </p>
                  )}
                  <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    {nivelLabel && <span>• {nivelLabel}</span>}
                    {qtyVagas && <span>• {qtyVagas}</span>}
                    {publishedAtLabel && (
                      <span className="inline-flex items-center gap-1">
                        • <CalendarDays className="h-3 w-3" /> Publicada em{' '}
                        {publishedAtLabel}
                      </span>
                    )}
                    {expiresAtLabel && (
                      <span className="inline-flex items-center gap-1">
                        • <Hourglass className="h-3 w-3" /> Expira em{' '}
                        {expiresAtLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {vaga.tipoContrato && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    vaga.tipoContrato === 'CLT'
                      ? 'bg-success/10 text-success'
                      : 'bg-primary/10 text-primary'
                  }`}
                >
                  {CONTRATO_LABELS[vaga.tipoContrato]}
                </span>
              )}
            </motion.div>

            {vaga.imagemUrl && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.6 }}
                className="mb-8"
              >
                <img
                  src={vaga.imagemUrl}
                  alt={vaga.titulo}
                  className="w-full h-64 object-cover rounded-2xl bg-muted shadow-sm"
                />
              </motion.div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
            >
              {vaga.area && (
                <div className="flex items-center gap-3">
                  <Briefcase className="text-primary h-5 w-5" />
                  <span className="text-sm">{vaga.area}</span>
                </div>
              )}
              {vaga.cidade && vaga.estado && (
                <div className="flex items-center gap-3">
                  <MapPin className="text-primary h-5 w-5" />
                  <span className="text-sm">
                    {vaga.cidade}, {vaga.estado}
                  </span>
                </div>
              )}
              {vaga.workSchedule && (
                <div className="flex items-center gap-3">
                  <Clock className="text-primary h-5 w-5" />
                  <span className="text-sm">{vaga.workSchedule}</span>
                </div>
              )}
              {vaga.modalidade && (
                <div className="flex items-center gap-3">
                  <Briefcase className="text-primary h-5 w-5" />
                  <span className="text-sm">
                    {MODALIDADE_LABELS[vaga.modalidade]}
                  </span>
                </div>
              )}
              {salaryDisplay && (
                <div className="flex items-center gap-3">
                  <DollarSign className="text-primary h-5 w-5" />
                  <span className="text-sm">{salaryDisplay}</span>
                </div>
              )}
              {vaga.workload && (
                <div className="flex items-center gap-3">
                  <Clock className="text-primary h-5 w-5" />
                  <span className="text-sm">{vaga.workload}</span>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
            >
              {vaga.descricao && (
                <div className="border-border mb-8 border-t pt-8">
                  <h2 className="text-foreground mb-4 text-xl font-semibold">
                    Sobre a vaga
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {vaga.descricao}
                  </p>
                </div>
              )}

              {vaga.responsibilities && (
                <div className="border-border mb-8 border-t pt-8">
                  <h2 className="text-foreground mb-4 text-xl font-semibold">
                    Responsabilidades e atribuições
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {vaga.responsibilities}
                  </p>
                </div>
              )}

              {vaga.requisitos && (
                <div className="border-border mb-8 border-t pt-8">
                  <h2 className="text-foreground mb-4 text-xl font-semibold">
                    Requisitos e qualificações
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    {vaga.requisitos}
                  </p>
                </div>
              )}

              {vaga.beneficios && vaga.beneficios.length > 0 && (
                <div className="border-border mb-8 border-t pt-8">
                  <h2 className="text-foreground mb-4 text-xl font-semibold">
                    Benefícios
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {vaga.beneficios.map((beneficio) => (
                      <span
                        key={beneficio}
                        className="bg-primary/10 text-primary rounded-full px-4 py-2 text-sm font-medium"
                      >
                        {beneficio}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              <JobApplicationForm
                job={{
                  id: vaga.id,
                  title: vaga.titulo,
                  city: vaga.cidade ?? '',
                  state: vaga.estado ?? '',
                }}
              />
            </motion.div>
          </motion.div>
        </Container>
      </Section>
    </div>
  );
}
