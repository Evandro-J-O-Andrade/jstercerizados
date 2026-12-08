import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Phone,
  MapPin,
} from 'lucide-react';
import { PageLoader } from '@/components/ui/PageLoader';
import { Button } from '@/components/ui/Button';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { Section } from '@/components/sections/Section';
import { ErrorState } from '@/components/fallback/ErrorState';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { usePublicServiceBySlug } from '@/hooks/useServices';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';
import GoogleReputation from '@/components/sections/GoogleReputation';

export default function ServicoRegional() {
  const { slug, municipio } = useParams<{ slug: string; municipio: string }>();
  const { service, isLoading, isNotFound, error, refetch } =
    usePublicServiceBySlug(slug);

  if (isLoading) return <PageLoader />;

  if (error) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <ErrorState
          onRetry={() => void refetch()}
          onBack={() => window.history.back()}
          backLabel="Voltar"
        />
      </div>
    );
  }

  if (isNotFound || !service) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <NotFoundState
          title="Serviço não encontrado"
          message="O serviço que você está procurando não está disponível."
          backLabel="Voltar aos Serviços"
          onBack={() => window.history.back()}
        />
      </div>
    );
  }

  // Parse municipio from URL slug (e.g., "aruja-sp" -> "Arujá", "SP")
  const municipioParts = (municipio ?? '').split('-');
  const uf = municipioParts.pop()?.toUpperCase() ?? 'SP';
  const municipioNome = municipioParts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');

  const metaTitle = `${service.title} em ${municipioNome}/${uf} — ${COMPANY.name}`;
  const metaDescription =
    service.shortDescription ||
    `${service.title} em ${municipioNome}/${uf}. Conheça nossas soluções em ${service.title.toLowerCase()} para empresas da região de ${municipioNome}.`;

  const canonicalUrl = `/servicos/${service.slug}/${municipio}`;

  return (
    <div>
      <SEO
        title={metaTitle}
        description={metaDescription}
        type="Service"
        service={{
          name: `${service.title} em ${municipioNome}`,
          description: metaDescription,
          slug: canonicalUrl,
          image: service.heroImage ?? service.image,
          providerName: COMPANY.name,
        }}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Serviços', href: '/servicos' },
          { label: service.title, href: `/servicos/${service.slug}` },
          {
            label: `${service.title} em ${municipioNome}`,
            href: canonicalUrl,
          },
        ]}
      />

      {/* Hero */}
      <section className="relative overflow-hidden py-24 pt-32">
        <div className="from-primary/5 to-background absolute inset-0 bg-gradient-to-b" />
        <Container className="relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mx-auto max-w-3xl text-center"
          >
            <Link
              to={`/servicos/${service.slug}`}
              className="text-primary hover:text-primary/80 mb-6 inline-flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              {service.title}
            </Link>
            <div className="bg-primary/10 text-primary mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
              <MapPin className="h-4 w-4" />
              <span>
                {municipioNome} — {uf}
              </span>
            </div>
            <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-5xl">
              {service.title} em {municipioNome}/{uf}
            </h1>
            <p className="text-muted-foreground mt-6 text-lg leading-relaxed">
              {metaDescription}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a
                href={getWhatsAppUrl(
                  COMPANY.whatsapp,
                  WHATSAPP_MESSAGES.services,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="secondary" size="lg">
                  <Phone className="mr-2 h-5 w-5" />
                  Solicitar Orçamento
                </Button>
              </a>
              <Link to="/contato">
                <Button variant="outline" size="lg">
                  Fale Conosco
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </Container>
      </section>

      {/* Benefits */}
      <Section className="bg-surface-alt">
        <Container>
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <h2 className="text-foreground text-3xl font-bold">
              Por que escolher {service.title} em {municipioNome}?
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {(service.benefits ?? []).map((benefit: string) => (
              <div
                key={benefit}
                className="card-base flex items-start gap-3 rounded-2xl p-6"
              >
                <CheckCircle2 className="text-primary mt-1 h-5 w-5 flex-shrink-0" />
                <span className="text-muted-foreground">{benefit}</span>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      {/* Google Reputation */}
      <GoogleReputation mode="LINK_ONLY" />

      {/* CTA */}
      <Section>
        <Container>
          <div className="text-center">
            <h2 className="text-foreground text-3xl font-bold">
              Precisa de {service.title.toLowerCase()} em {municipioNome}?
            </h2>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl">
              Entre em contato e descubra como podemos atender sua empresa na
              região de {municipioNome}/{uf}.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/servicos">
                <button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl px-6 py-3 font-medium transition-colors">
                  Ver todos os serviços
                </button>
              </Link>
              <Link to="/onde-atuamos">
                <button className="border-border text-foreground hover:bg-muted rounded-xl border px-6 py-3 font-medium transition-colors">
                  Onde atuamos
                </button>
              </Link>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
