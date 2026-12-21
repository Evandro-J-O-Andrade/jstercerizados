export type ServiceAreaStatus = 'draft' | 'published' | 'archived';

export interface ServiceArea {
  id: string;
  tenant_id: string;
  service_id: string;
  city: string;
  uf: string;
  headline: string | null;
  description: string | null;
  highlights: string[];
  seo_title: string | null;
  seo_description: string | null;
  status: ServiceAreaStatus;
  published_at: string | null;
  published_by_person_id: string | null;
  created_by_person_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceAreaInput {
  tenant_id: string;
  service_id: string;
  city: string;
  uf: string;
  headline?: string | null;
  description?: string | null;
  highlights?: string[];
  seo_title?: string | null;
  seo_description?: string | null;
  status?: ServiceAreaStatus;
  published_at?: string | null;
  created_by_person_id?: string | null;
}
