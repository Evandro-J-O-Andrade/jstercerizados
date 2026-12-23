import type { ReactNode } from 'react';
import { Container } from '@/components/common/Container';
import { SafeImage } from '@/components/ui/SafeImage';

// Imagens do acervo editorial-premium já integrado localmente.
// São ilustrativas e não representam pessoas ou instalações dos clientes.
export const BUSINESS_HERO_MEDIA = {
  empresas: {
    src: '/images/editorial-premium/blog/empresas-planejamento-de-mao-de-obra/capa.webp',
    alt: 'Ilustração de profissionais planejando uma equipe em ambiente de trabalho',
  },
  clientes: {
    src: '/images/editorial-premium/blog/rh-gestao-de-pessoas-para-empresas/capa.webp',
    alt: 'Ilustração de uma conversa profissional em um escritório',
  },
} as const;

interface BusinessPageHeroProps {
  title: string;
  description: string;
  media: { src: string; alt: string };
  children?: ReactNode;
}

export function BusinessPageHero({
  title,
  description,
  media,
  children,
}: BusinessPageHeroProps) {
  return (
    <section
      aria-labelledby="business-page-title"
      className="border-border bg-background border-b pt-24 pb-8 sm:pb-12 lg:pt-28 lg:pb-14"
    >
      <Container>
        <div className="grid min-w-0 items-center gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12 2xl:gap-16">
          <div className="min-w-0">
            <h1
              id="business-page-title"
              className="text-foreground max-w-[22ch] text-[clamp(2rem,3.2vw,4rem)] leading-[1.12] font-bold tracking-tight"
            >
              {title}
            </h1>
            <p className="text-muted-foreground mt-4 max-w-[60ch] text-base leading-relaxed sm:text-lg">
              {description}
            </p>
            {children ? (
              <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
                {children}
              </div>
            ) : null}
          </div>
          <div className="border-border bg-card relative aspect-video min-w-0 overflow-hidden rounded-2xl border">
            <SafeImage
              src={media.src}
              alt={media.alt}
              objectFit="contain"
              loading="eager"
              decoding="async"
              skeleton={false}
              className="block h-full w-full"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
