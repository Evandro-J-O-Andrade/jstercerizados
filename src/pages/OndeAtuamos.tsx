import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { Container } from '@/components/common/Container';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';

export default function OndeAtuamos() {
  return (
    <>
      <SEO
        title="Onde Atuamos | J&S Empregos"
        description="Consulte a cobertura regional da J&S Empregos LTDA. A publicação de municípios depende de validação operacional e editorial."
        noindex
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Onde Atuamos', href: '/onde-atuamos' },
        ]}
      />
      <Section className="bg-background pt-28">
        <Container>
          <div className="mx-auto max-w-4xl">
            <div className="border-primary/20 bg-primary/5 text-primary mb-8 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Cobertura regional
            </div>
            <h1 className="text-foreground max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
              Onde a J&amp;S Empregos LTDA atua
            </h1>
            <p className="text-muted-foreground mt-6 max-w-2xl text-lg leading-8">
              Estamos estruturando uma cobertura regional baseada em dados
              reais, serviços publicados e relações operacionais comprovadas.
            </p>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <article className="border-border bg-card rounded-2xl border p-6 shadow-sm">
                <div className="flex items-start gap-4">
                  <ShieldCheck
                    className="text-primary mt-1 h-6 w-6 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="text-foreground text-xl font-semibold">
                      Sede institucional
                    </h2>
                    <p className="text-muted-foreground mt-2">
                      {COMPANY.address.city} — {COMPANY.address.state}, Brasil
                    </p>
                    <p className="text-muted-foreground mt-3 text-sm">
                      Esta informação identifica a sede configurada. Ela não
                      representa, sozinha, toda a cobertura operacional da
                      empresa.
                    </p>
                  </div>
                </div>
              </article>

              <article className="border-border bg-muted/20 rounded-2xl border border-dashed p-6">
                <h2 className="text-foreground text-xl font-semibold">
                  Cobertura em validação
                </h2>
                <p className="text-muted-foreground mt-2">
                  Municípios e páginas regionais só serão publicados após
                  confirmação no catálogo autorizado. Nenhuma localidade foi
                  inferida ou criada apenas para SEO.
                </p>
              </article>
            </div>

            <div className="mt-10 flex flex-wrap gap-3">
              <Button to="/servicos">
                Conheça nossos serviços{' '}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
              <Button to="/contato" variant="outline">
                Fale com a J&amp;S
              </Button>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
