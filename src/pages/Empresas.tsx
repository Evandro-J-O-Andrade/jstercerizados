import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { ErrorState } from '@/components/fallback/ErrorState';
import { usePublicClients } from '@/hooks/usePublicCompanies';
import { ClientCard } from '@/components/sections/ClientCard';
import {
  BUSINESS_HERO_MEDIA,
  BusinessPageHero,
} from '@/components/sections/BusinessPageHero';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';
import { ArrowRight, Phone } from 'lucide-react';

const businessSolutions = [
  {
    title: 'Recursos Humanos',
    description:
      'Seleção e contratação conforme o perfil, a necessidade e a operação da empresa.',
    items: [
      'Recrutamento e Seleção',
      'Mão de Obra Temporária',
      'Mão de Obra Efetiva',
      'Assessoria em RH',
    ],
  },
  {
    title: 'Facilities e terceirização',
    description:
      'Serviços de apoio para a rotina e a infraestrutura das empresas.',
    items: [
      'Limpeza e Conservação',
      'Jardinagem e Paisagismo',
      'Portaria e Zeladoria',
      'Terceirização e Facilities',
    ],
  },
] as const;

export default function Empresas() {
  const { clients, isLoading, error, refetch } = usePublicClients();
  // O catálogo continua sendo o retorno público real, inclusive sem logo.
  const publishedClients = clients.filter((client) => client.name?.trim());
  const whatsappUrl = getWhatsAppUrl(
    COMPANY.whatsapp,
    WHATSAPP_MESSAGES.comercial,
  );

  return (
    <div className="min-h-screen">
      <SEO
        title={`Para Empresas — ${COMPANY.name}`}
        description="Soluções em recrutamento, seleção, mão de obra temporária e efetiva, terceirização e facilities para empresas."
        keywords={[
          'empresas',
          'recrutamento',
          'seleção',
          'mão de obra temporária',
          'terceirização',
          'facilities',
          'RH',
          'vagas',
        ]}
        type="WebSite"
      />

      <BusinessPageHero
        title="Encontre profissionais qualificados para sua equipe"
        description="Nossa assessoria em RH e soluções de terceirização conectam empresas aos profissionais de que precisam."
        media={BUSINESS_HERO_MEDIA.empresas}
      >
        <Button to="/empresas/divulgar-vaga" variant="primary" size="lg">
          Divulgar vaga
        </Button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-border text-foreground hover:bg-muted focus-visible:ring-primary inline-flex min-h-12 items-center gap-2 rounded-lg border px-5 py-3 font-medium focus-visible:ring-2 focus-visible:outline-none"
        >
          <Phone aria-hidden="true" className="h-4 w-4" />
          Falar com um consultor
        </a>
      </BusinessPageHero>

      <Section className="py-10 lg:py-14">
        <Container>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-foreground text-2xl font-bold sm:text-3xl">
              Soluções para empresas
            </h2>
            <Link
              to="/servicos"
              className="text-primary focus-visible:ring-primary inline-flex items-center gap-2 rounded-sm font-semibold hover:underline focus-visible:ring-2"
            >
              Conhecer todos os serviços
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-6">
            {businessSolutions.map((solution) => (
              <article
                key={solution.title}
                className="bg-card border-border min-w-0 rounded-2xl border p-5 sm:p-7"
              >
                <h3 className="text-foreground text-xl font-semibold">
                  {solution.title}
                </h3>
                <p className="text-muted-foreground mt-2 max-w-[65ch] leading-relaxed">
                  {solution.description}
                </p>
                <ul className="border-border text-foreground mt-4 grid gap-x-6 gap-y-2 border-t pt-4 text-sm sm:grid-cols-2">
                  {solution.items.map((item) => (
                    <li key={item} className="flex items-baseline gap-2">
                      <span aria-hidden="true" className="text-primary">
                        •
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </Container>
      </Section>

      <Section className="bg-muted/30 py-10 lg:py-14">
        <Container>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-foreground text-2xl font-bold sm:text-3xl">
                Clientes que confiam na J&S
              </h2>
              <p className="text-muted-foreground mt-2 max-w-[65ch]">
                Empresas que escolheram nossas soluções em Recursos Humanos e
                serviços especializados.
              </p>
            </div>
            <Button to="/clientes" variant="outline">
              Conhecer clientes
              <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" />
            </Button>
          </div>
          {isLoading ? (
            <p role="status" className="text-muted-foreground py-6">
              Carregando clientes...
            </p>
          ) : error ? (
            <ErrorState
              title="Erro ao carregar clientes"
              message={error}
              onRetry={refetch}
            />
          ) : publishedClients.length === 0 ? (
            <p role="status" className="text-muted-foreground py-6">
              Nenhum cliente publicado para exibir no momento.
            </p>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {publishedClients.map((client, index) => (
                <ClientCard key={client.id} client={client} index={index} />
              ))}
            </div>
          )}
        </Container>
      </Section>

      <Section className="py-10 lg:py-14">
        <Container>
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
            <article className="border-border bg-card flex min-w-0 flex-col items-start rounded-2xl border p-5 sm:p-7">
              <h2 className="text-foreground text-xl font-bold sm:text-2xl">
                Conteúdos para empresas
              </h2>
              <p className="text-muted-foreground mt-2 mb-5 leading-relaxed">
                Orientações sobre recrutamento, gestão de pessoas e organização
                das operações.
              </p>
              <Button
                to="/empresas/conteudos"
                variant="outline"
                className="mt-auto"
              >
                Explorar conteúdos
              </Button>
            </article>
            <article className="border-border bg-card flex min-w-0 flex-col items-start rounded-2xl border p-5 sm:p-7">
              <h2 className="text-foreground text-xl font-bold sm:text-2xl">
                Seja um fornecedor J&S
              </h2>
              <p className="text-muted-foreground mt-2 mb-5 leading-relaxed">
                Se sua empresa oferece produtos ou serviços compatíveis com
                nossas operações, apresente sua proposta.
              </p>
              <Button to="/fornecedores" variant="outline" className="mt-auto">
                Quero ser fornecedor
              </Button>
            </article>
          </div>
        </Container>
      </Section>
    </div>
  );
}
