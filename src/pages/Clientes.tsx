import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import {
  BUSINESS_HERO_MEDIA,
  BusinessPageHero,
} from '@/components/sections/BusinessPageHero';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';
import { ExternalLink, Phone } from 'lucide-react';
import { useCompaniesByType } from '@/hooks/useCompanies';
import { mapPublicCompanyByTypeToClientVisual } from '@/types/domain/client-visual';
import type { ClientVisual } from '@/types/domain/client-visual';

function externalHttpUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

/** Use a foto publicada mesmo se não existir logo. Nunca invente uma foto. */
function ClientMedia({ client }: { client: ClientVisual }) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const src = [client.image, client.logo].find((value): value is string =>
    Boolean(value && !failedSources.includes(value)),
  );

  if (!src) return null;

  const isLogo = src === client.logo;
  const secondaryLogo =
    !isLogo && client.logo && !failedSources.includes(client.logo)
      ? client.logo
      : null;
  const markFailed = (value: string) =>
    setFailedSources((previous) =>
      previous.includes(value) ? previous : [...previous, value],
    );

  return (
    <>
      <div className="bg-muted/30 border-border aspect-video overflow-hidden border-b">
        <img
          src={src}
          alt={isLogo ? `Logo de ${client.name}` : `Imagem de ${client.name}`}
          loading="lazy"
          decoding="async"
          className={`block h-full w-full object-contain ${isLogo ? 'p-6 sm:p-10' : ''}`}
          onError={() => markFailed(src)}
        />
      </div>
      {secondaryLogo && (
        <div className="border-border border-b px-5 py-3 sm:px-6">
          <img
            src={secondaryLogo}
            alt={`Logo de ${client.name}`}
            loading="lazy"
            decoding="async"
            className="h-10 w-auto max-w-full object-contain"
            onError={() => markFailed(secondaryLogo)}
          />
        </div>
      )}
    </>
  );
}

function ClientCase({ client }: { client: ClientVisual }) {
  const website = externalHttpUrl(client.website);
  const linkedin = externalHttpUrl(client.socials?.linkedin);
  const instagram = externalHttpUrl(client.socials?.instagram);
  return (
    <article className="border-border bg-card flex min-w-0 flex-col overflow-hidden rounded-2xl border">
      <ClientMedia
        key={JSON.stringify([client.image, client.logo])}
        client={client}
      />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-foreground text-xl leading-snug font-semibold">
          {client.name}
        </h3>
        {client.description && (
          <p className="text-muted-foreground mt-3 leading-relaxed">
            {client.description}
          </p>
        )}
        {(website || linkedin || instagram) && (
          <div className="border-border mt-auto flex flex-wrap items-center gap-4 border-t pt-4">
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex items-center gap-2 text-sm font-semibold hover:underline"
              >
                Conhecer empresa
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
              </a>
            )}
            {linkedin && (
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground text-sm hover:underline"
              >
                LinkedIn
              </a>
            )}
            {instagram && (
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground text-sm hover:underline"
              >
                Instagram
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function Clientes() {
  const { companies, isLoading, error, refetch } = useCompaniesByType('client');

  const confirmedClients: ClientVisual[] = useMemo(
    () =>
      companies
        .filter((row) => row.company_name)
        .map(mapPublicCompanyByTypeToClientVisual)
        .filter((client) => client.name?.trim()),
    [companies],
  );

  return (
    <div className="min-h-screen">
      <SEO
        title={`Clientes — ${COMPANY.name}`}
        description="Empresas que confiam nas soluções de RH, recrutamento, mão de obra e facilities da J&S Empregos."
        keywords={[
          'clientes',
          'empresas',
          'recrutamento',
          'seleção',
          'RH',
          'terceirização',
          'facilities',
        ]}
        type="WebSite"
      />

      <BusinessPageHero
        title="Relacionamentos que constroem confiança"
        description="Conheça as empresas que fazem parte dos relacionamentos da J&S Empregos em Recursos Humanos, recrutamento, terceirização e facilities."
        media={BUSINESS_HERO_MEDIA.clientes}
      >
        <Button to="/empresas" variant="primary" size="lg">
          Conhecer nossas soluções
        </Button>
      </BusinessPageHero>

      <Section className="py-10 lg:py-14">
        <Container>
          <h2 className="text-foreground mb-6 text-2xl font-bold sm:text-3xl">
            Nossos clientes
          </h2>
          {isLoading ? (
            <p className="text-muted-foreground py-6" role="status">
              Carregando clientes...
            </p>
          ) : error ? (
            <div className="bg-card border-border rounded-xl border p-6">
              <p className="text-destructive" role="alert">
                Não foi possível carregar os clientes publicados.
              </p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => void refetch()}
              >
                Tentar novamente
              </Button>
            </div>
          ) : confirmedClients.length === 0 ? (
            <p className="text-muted-foreground py-6" role="status">
              Nenhum cliente publicado para exibir no momento.
            </p>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {confirmedClients.map((client) => (
                <ClientCase key={client.id} client={client} />
              ))}
            </div>
          )}
        </Container>
      </Section>

      <Section className="bg-muted/30 py-10 lg:py-14">
        <Container>
          <div className="border-border bg-card grid min-w-0 items-center gap-5 rounded-2xl border p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h2 className="text-foreground text-2xl font-bold sm:text-3xl">
                Sua empresa também precisa de profissionais?
              </h2>
              <p className="text-muted-foreground mt-3 max-w-[65ch] leading-relaxed">
                Converse com nosso time comercial para conhecer as soluções de
                recrutamento, mão de obra e facilities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button to="/empresas/divulgar-vaga" variant="primary" size="lg">
                Divulgar vaga
              </Button>
              <a
                href={getWhatsAppUrl(
                  COMPANY.whatsapp,
                  WHATSAPP_MESSAGES.comercial,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="border-border text-foreground hover:bg-muted focus-visible:ring-primary inline-flex min-h-12 items-center gap-2 rounded-lg border px-5 py-3 font-medium focus-visible:ring-2 focus-visible:outline-none"
              >
                <Phone aria-hidden="true" className="h-4 w-4" />
                WhatsApp comercial
              </a>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
