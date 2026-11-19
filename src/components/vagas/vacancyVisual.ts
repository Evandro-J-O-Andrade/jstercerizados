import { resolveVacancyPhoto } from './vacancyPhotos';

export type VacancyVisualKind =
  | 'job-image'
  | 'category-photo'
  | 'company-logo'
  | 'institutional'
  | 'confidential';

export type VacancyCategory =
  | 'administrativo'
  | 'atendimento'
  | 'facilities'
  | 'gestao'
  | 'industria'
  | 'logistica'
  | 'portaria'
  | 'rh'
  | 'tecnologia'
  | 'geral';

interface VacancyVisualInput {
  title: string;
  slug?: string | null;
  area?: string | null;
  jobImageUrl?: string | null;
  companyLogoUrl?: string | null;
  companyName?: string | null;
  confidential?: boolean;
  /**
   * Autorização de uso da marca/logo do contratante.
   * `undefined` preserva o comportamento atual (logo exibido quando a vaga não
   * é confidencial). O CMS pode revogar explicitamente com `false`.
   */
  companyLogoAuthorized?: boolean;
}

export interface VacancyVisual {
  kind: VacancyVisualKind;
  category: VacancyCategory;
  imageUrl: string | null;
  altText: string;
  companyLabel: string;
  /** Ponto focal da fotografia, quando o acervo define um. */
  objectPosition?: string;
  /** `true` quando a fotografia ilustra a categoria e não a vaga/empresa real. */
  illustrative: boolean;
}

const CATEGORY_TERMS: ReadonlyArray<{
  category: VacancyCategory;
  terms: readonly string[];
}> = [
  {
    category: 'administrativo',
    terms: ['administr', 'financeir', 'contabil', 'fiscal', 'compras'],
  },
  {
    category: 'atendimento',
    terms: ['atendimento', 'recep', 'comercial', 'vendas', 'cliente'],
  },
  {
    category: 'portaria',
    terms: [
      'portaria',
      'controle de acesso',
      'vigilante',
      'segurança patrimonial',
    ],
  },
  {
    category: 'facilities',
    terms: ['limpeza', 'facilities', 'zelador', 'conservação', 'jardinagem'],
  },
  {
    category: 'gestao',
    terms: ['gestão', 'gerente', 'supervisor', 'coordenador', 'coordenação'],
  },
  {
    category: 'industria',
    terms: ['produção', 'lamina', 'operador', 'industrial', 'manutenção'],
  },
  {
    category: 'logistica',
    terms: ['logística', 'estoque', 'armaz', 'expedição', 'motorista'],
  },
  {
    category: 'rh',
    terms: ['recursos humanos', 'recrut', 'seleção', 'departamento pessoal'],
  },
  {
    category: 'tecnologia',
    terms: ['desenvolv', 'software', 'dados', 'tecnologia', 'ti ', 'devops'],
  },
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

/** Nome legível da categoria para textos alternativos. */
export function categoryLabel(category: VacancyCategory): string {
  const labels: Record<VacancyCategory, string> = {
    administrativo: 'área administrativa',
    atendimento: 'atendimento ao cliente',
    facilities: 'limpeza e conservação',
    gestao: 'gestão e liderança',
    industria: 'indústria e produção',
    logistica: 'logística',
    portaria: 'portaria e controle de acesso',
    rh: 'recursos humanos',
    tecnologia: 'tecnologia',
    geral: 'ambiente de trabalho',
  };
  return labels[category];
}

export function inferVacancyCategory(
  title: string,
  area?: string | null,
): VacancyCategory {
  const searchable = normalize(`${title} ${area ?? ''}`);
  return (
    CATEGORY_TERMS.find(({ terms }) =>
      terms.some((term) => searchable.includes(normalize(term))),
    )?.category ?? 'geral'
  );
}

/**
 * Hierarquia visual do card e da página da vaga:
 *
 * 1. imagem própria aprovada da vaga (Bunker/CMS);
 * 2. fotografia específica do slug, quando existir;
 * 3. fotografia da categoria profissional (marcada como ilustrativa);
 * 4. logo do contratante, quando a divulgação permite;
 * 5. identidade institucional J&S (gradiente + ícone da área).
 *
 * Vaga confidencial nunca revela empresa, logo ou imagem da vaga.
 */
export function resolveVacancyVisual(input: VacancyVisualInput): VacancyVisual {
  const category = inferVacancyCategory(input.title, input.area);
  const companyLabel = input.confidential
    ? 'Empresa confidencial'
    : input.companyName?.trim() || 'Divulgação pela J&S Empregos LTDA';

  if (input.confidential) {
    // Vaga reservada não revela imagem própria da vaga, logo ou nome do
    // contratante. A fotografia de categoria continua válida porque não
    // identifica o empregador — sem ela, o portal perde a camada editorial.
    const { photo } = resolveVacancyPhoto({ slug: input.slug, category });
    return {
      kind: 'confidential',
      category,
      imageUrl: photo?.src ?? null,
      altText: photo
        ? `Fotografia ilustrativa de ${categoryLabel(category)}`
        : `Identidade neutra para a vaga de ${input.title}`,
      companyLabel,
      objectPosition: photo?.objectPosition,
      illustrative: Boolean(photo),
    };
  }

  if (input.jobImageUrl?.trim()) {
    return {
      kind: 'job-image',
      category,
      imageUrl: input.jobImageUrl,
      altText: `Imagem da oportunidade de ${input.title}`,
      companyLabel,
      illustrative: false,
    };
  }

  const { photo, illustrative } = resolveVacancyPhoto({
    slug: input.slug,
    category,
  });
  if (photo) {
    return {
      kind: 'category-photo',
      category,
      imageUrl: photo.src,
      altText: photo.alt,
      companyLabel,
      objectPosition: photo.objectPosition,
      illustrative,
    };
  }

  const logoAuthorized = input.companyLogoAuthorized !== false;
  if (logoAuthorized && input.companyLogoUrl?.trim()) {
    return {
      kind: 'company-logo',
      category,
      imageUrl: input.companyLogoUrl,
      altText: `Logo de ${companyLabel}`,
      companyLabel,
      illustrative: false,
    };
  }

  return {
    kind: 'institutional',
    category,
    imageUrl: null,
    altText: `Identidade institucional para a vaga de ${input.title}`,
    companyLabel,
    illustrative: false,
  };
}
