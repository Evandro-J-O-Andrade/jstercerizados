export type VacancyMedia = {
  cardImageUrl?: string | null;
  heroImageUrl?: string | null;
  altText?: string | null;
  objectPosition?: string | null;
};
export type PublicVacancy = {
  id: string; slug: string; title: string; summary?: string | null;
  description?: string | null; location?: string | null; contractType?: string | null;
  salaryLabel?: string | null; benefits?: string[];
  published: boolean; expiresAt?: string | null;
  companyName?: string | null; companySlug?: string | null; companyLogoUrl?: string | null;
  media?: VacancyMedia;
};
