import { useId } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Headset,
  Layers3,
  ShieldCheck,
  TrendingDown,
  UsersRound,
  Workflow,
} from 'lucide-react';

export interface ServiceBenefitsGridProps {
  heading: string;
  description?: string | null;
  benefits?: readonly string[] | null;
  ctaHref: string;
  ctaLabel: string;
  ctaAriaLabel?: string;
}

const BENEFIT_ICON_RULES: ReadonlyArray<{
  pattern: RegExp;
  icon: LucideIcon;
}> = [
  {
    pattern: /profissional|equipe|pessoa|talento|recrut|selec/,
    icon: UsersRound,
  },
  { pattern: /process|gestao|controle|integr/, icon: Workflow },
  { pattern: /custo|econom|reduc/, icon: TrendingDown },
  { pattern: /flex|tempor|demanda|period/, icon: Clock3 },
  { pattern: /escala|cresci|volume|capacidade/, icon: Layers3 },
  { pattern: /conform|legis|segur|certific/, icon: ShieldCheck },
  { pattern: /suporte|atendimento|acompanh/, icon: Headset },
];

function benefitIcon(benefit: string): LucideIcon {
  const normalized = benefit
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');

  return (
    BENEFIT_ICON_RULES.find(({ pattern }) => pattern.test(normalized))?.icon ??
    CheckCircle2
  );
}

/** Renders only benefits supplied by the published service record. */
export function ServiceBenefitsGrid({
  heading,
  description,
  benefits,
  ctaHref,
  ctaLabel,
  ctaAriaLabel,
}: ServiceBenefitsGridProps) {
  const publishedBenefits = (benefits ?? []).filter(
    (benefit) => benefit.trim().length > 0,
  );
  const headingId = useId();

  if (publishedBenefits.length === 0) return null;

  return (
    <div aria-labelledby={headingId}>
      <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-10">
        <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
          Benefícios
        </p>
        <h2
          id={headingId}
          className="text-foreground mt-2 text-3xl font-bold sm:text-4xl"
        >
          {heading}
        </h2>
        {description?.trim() ? (
          <p className="text-muted-foreground mx-auto mt-3 max-w-2xl leading-relaxed">
            {description}
          </p>
        ) : null}
      </div>

      <ul
        aria-label="Benefícios do serviço"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {publishedBenefits.map((benefit, index) => {
          const Icon = benefitIcon(benefit);

          return (
            <li
              key={`${index}-${benefit}`}
              className="group border-border bg-card hover:border-primary/30 hover:shadow-premium flex h-full flex-col rounded-2xl border p-5 shadow-sm transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none sm:p-6"
            >
              <span className="border-primary/20 bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-200 motion-reduce:transition-none">
                <Icon
                  className="h-5 w-5"
                  aria-hidden="true"
                  strokeWidth={1.8}
                />
              </span>
              <h3 className="text-foreground text-lg leading-snug font-semibold">
                {benefit}
              </h3>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex justify-center sm:mt-10">
        <a
          href={ctaHref}
          aria-label={ctaAriaLabel ?? ctaLabel}
          className="bg-primary text-primary-foreground hover:shadow-premium focus-visible:ring-primary focus-visible:ring-offset-background inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transform-none motion-reduce:transition-none"
        >
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
