/**
 * Tipos públicos para o portal editorial de vagas.
 *
 * Estes tipos são adaptados do mapper real de `jobs` (src/modules/recrutamento).
 * NÃO inventamos campos: cada aqui vem do schema ou do metadata do job.
 */
export interface VacancyMedia {
  cardImageUrl?: string | null;
  heroImageUrl?: string | null;
  altText?: string | null;
  objectPosition?: string | null;
}

export interface PublicVacancy {
  id: string;
  slug: string;
  title: string;
  summary?: string | null;
  description?: string | null;
  location?: string | null;
  contractType?: string | null;
  salaryLabel?: string | null;
  benefits?: string[];
  published: boolean;
  expiresAt?: string | null;
  companyName?: string | null;
  companyLogoUrl?: string | null;
  media?: VacancyMedia;
  workMode?: string | null;
  workSchedule?: string | null;
  area?: string | null;
}
