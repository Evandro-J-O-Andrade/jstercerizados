# Task 1 fix round 1 review package

## Current diff
```diff
diff --git a/src/components/vagas/vacancyPhotos.ts b/src/components/vagas/vacancyPhotos.ts
index 9ad9ab75..c2ce2541 100644
--- a/src/components/vagas/vacancyPhotos.ts
+++ b/src/components/vagas/vacancyPhotos.ts
@@ -1,113 +1,68 @@
-/**
- * Acervo fotográfico do portal de vagas.
- *
- * REGRAS DESTE MÓDULO
- * - Só referencia arquivos que existem em `public/images/vagas/**`.
- * - Fotografias não contêm texto impresso: títulos, badges e CTAs são HTML.
- * - Nenhuma foto é associada a uma empresa ou local real de trabalho. Quando a
- *   foto é de categoria (e não específica da vaga), o consumidor deve tratá-la
- *   como ilustrativa.
- * - Não criar nem renomear assets aqui: o Bunker/CMS continua sendo a fonte das
- *   imagens próprias da vaga (`jobs.metadata.imagem_url` e `media_assets`).
- */
+import {
+  VACANCY_MEDIA_MANIFEST,
+  type VacancyMediaPurpose,
+  type VacancyPhoto,
+} from './vacancyMediaManifest';
 
-export interface VacancyPhoto {
-  src: string;
-  alt: string;
-  objectPosition?: string;
-  /**
-   * Fotografia de acervo genérico (não é o local/equipe do contratante).
-   * Quando `true`, a interface exibe o selo "Imagem ilustrativa".
-   */
-  illustrative?: boolean;
-}
+export type { VacancyPhoto } from './vacancyMediaManifest';
 
 /** Banner institucional do portal (fotografia sem texto). */
 export const VACANCY_PORTAL_BANNER =
   '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';
 
-/**
- * Fotografias específicas por slug de vaga.
- *
- * As chaves são slugs REAIS e explícitos — nada de `includes` sobre o slug,
- * que associaria a foto à vaga errada. O alias abaixo usa o slug publicado da
- * oportunidade de laminação da Abarca Móveis.
- */
-const PHOTOS_BY_SLUG: Readonly<Record<string, VacancyPhoto>> = {
-  'auxiliar-de-laminacao': {
-    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
-    alt: 'Profissionais de indústria com EPIs em área de laminação',
-    objectPosition: 'center 32%',
-    illustrative: true,
-  },
-  'auxiliar-de-laminacao-poa-2026-11': {
-    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
-    alt: 'Profissionais de indústria com EPIs em área de laminação',
-    objectPosition: 'center 32%',
-    illustrative: true,
-  },
-};
-
-/**
- * Fotografias por categoria profissional.
- *
- * Existe apenas para as categorias com acervo real aprovado. Categorias sem
- * fotografia caem no layout institucional — nunca em imagem de outra profissão
- * escolhida por semelhança de texto.
- */
-const PHOTOS_BY_CATEGORY: Readonly<Record<string, VacancyPhoto>> = {
-  facilities: {
-    src: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
-    alt: 'Profissionais de limpeza e conservação em ambiente empresarial',
-    objectPosition: 'center 40%',
-    illustrative: true,
-  },
-  industria: {
-    src: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
-    alt: 'Profissional industrial com capacete e equipamentos de proteção',
-    objectPosition: 'center 32%',
-    illustrative: true,
-  },
-  rh: {
-    src: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
-    alt: 'Equipe de recrutamento durante uma entrevista profissional',
-    objectPosition: 'center 38%',
-    illustrative: true,
-  },
-  gestao: {
-    src: '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
-    alt: 'Profissional de gestão acompanhando a operação de uma equipe',
-    objectPosition: 'center 40%',
-    illustrative: true,
-  },
-  portaria: {
-    src: '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
-    alt: 'Profissional de portaria com controle de acesso em ambiente corporativo',
-    objectPosition: 'center 38%',
-    illustrative: true,
-  },
-};
-
 export interface VacancyPhotoResolution {
   photo: VacancyPhoto | null;
-  /** `true` quando a foto representa a categoria, não a vaga específica. */
   illustrative: boolean;
 }
 
-export function resolveVacancyPhoto(input: {
-  slug?: string | null;
-  category?: string | null;
-}): VacancyPhotoResolution {
-  const slug = input.slug?.trim();
-  if (slug && PHOTOS_BY_SLUG[slug]) {
-    const photo = PHOTOS_BY_SLUG[slug];
-    return { photo, illustrative: photo.illustrative ?? false };
+/**
+ * Identifica URLs do acervo para que campos de mídia da vaga ou da empresa
+ * também passem pela seleção editorial de finalidade, slug e aprovação.
+ */
+export function isVacancyPhotoUrl(url: string): boolean {
+  try {
+    const path = decodeURIComponent(
+      new URL(url, 'https://jsempregos.com.br').pathname,
+    )
+      .replace(/\\/g, '/')
+      .toLowerCase();
+
+    const segments: string[] = [];
+    for (const segment of path.split('/')) {
+      if (segment === '..') segments.pop();
+      else if (segment && segment !== '.') segments.push(segment);
+    }
+    if (segments.length < 2) return false;
+
+    const assetPath = segments.slice(-2).join('/');
+    return VACANCY_MEDIA_MANIFEST.some(({ src }) =>
+      src.endsWith(`/${assetPath}`),
+    );
+  } catch {
+    return false;
   }
+}
 
+export function resolveVacancyPhoto(
+  input: {
+    slug?: string | null;
+    category?: string | null;
+  },
+  purpose: VacancyMediaPurpose = 'hero',
+  excludedSource?: string,
+): VacancyPhotoResolution {
+  const slug = input.slug?.trim();
   const category = input.category?.trim();
-  if (category && PHOTOS_BY_CATEGORY[category]) {
-    return { photo: PHOTOS_BY_CATEGORY[category], illustrative: true };
-  }
+  const approved = VACANCY_MEDIA_MANIFEST.filter(
+    (photo) =>
+      photo.approvedForPublication &&
+      photo.purposes.includes(purpose) &&
+      photo.source !== excludedSource,
+  );
+  const photo =
+    (slug && approved.find((entry) => entry.slugs?.includes(slug))) ||
+    (category && approved.find((entry) => entry.categoryFallback === category)) ||
+    null;
 
-  return { photo: null, illustrative: false };
+  return { photo, illustrative: photo?.illustrative ?? false };
 }
diff --git a/src/components/vagas/vacancyVisual.test.ts b/src/components/vagas/vacancyVisual.test.ts
index ae776ae0..262cebd9 100644
--- a/src/components/vagas/vacancyVisual.test.ts
+++ b/src/components/vagas/vacancyVisual.test.ts
@@ -1,12 +1,12 @@
 import { describe, expect, it } from 'vitest';
-import { resolveVacancyVisual } from './vacancyVisual';
+import { resolveVacancyMedia, resolveVacancyVisual } from './vacancyVisual';
 
 describe('resolveVacancyVisual', () => {
   it('prioriza a imagem autorizada da vaga', () => {
     expect(
       resolveVacancyVisual({
         title: 'Analista administrativo',
         jobImageUrl: 'https://cdn.example/job.webp',
         companyLogoUrl: 'https://cdn.example/company.webp',
       }),
     ).toMatchObject({
@@ -102,11 +102,136 @@ describe('resolveVacancyVisual', () => {
         companyLogoAuthorized: false,
       }),
     ).toMatchObject({ kind: 'institutional', imageUrl: null });
   });
 
   it('nunca escolhe foto de profissão diferente por semelhança de texto', () => {
     expect(
       resolveVacancyVisual({ title: 'Pessoa desenvolvedora backend' }),
     ).toMatchObject({ kind: 'institutional', imageUrl: null });
   });
+
+  it('usa mídia real publicável da vaga antes da fotografia ilustrativa', () => {
+    const vacancy = {
+      title: 'Auxiliar administrativo',
+      slug: 'auxiliar-administrativo',
+      jobImageUrl: 'https://cdn.example/job.webp',
+      jobImageApprovedForPublication: true,
+      jobImageWidth: 960,
+      jobImageHeight: 540,
+    };
+
+    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
+      imageUrl: 'https://cdn.example/job.webp',
+      width: 960,
+      height: 540,
+      illustrative: false,
+      approvedForPublication: true,
+    });
+
+    expect(resolveVacancyMedia(vacancy, 'insider')).toMatchObject({
+      imageUrl: '/images/vagas/administrativo/insider-01-administrativo.webp',
+      illustrative: true,
+    });
+  });
+
+  it('reserva mídia própria legada sem finalidade ao hero', () => {
+    const vacancy = {
+      title: 'Auxiliar administrativo',
+      slug: 'auxiliar-administrativo',
+      jobImageUrl: 'https://cdn.example/job.webp',
+    };
+
+    expect(resolveVacancyMedia(vacancy, 'hero')?.imageUrl).toBe(vacancy.jobImageUrl);
+    expect(resolveVacancyMedia(vacancy, 'card')?.imageUrl).toBe(
+      '/images/vagas/administrativo/card-administrativo.webp',
+    );
+    expect(resolveVacancyMedia(vacancy, 'sidebar')?.imageUrl).toBe(
+      '/images/vagas/administrativo/sidebar-administrativo.webp',
+    );
+  });
+
+  it.each(['card', 'sidebar', 'insider'] as const)(
+    'usa mídia própria com finalidade explícita apenas em %s',
+    (purpose) => {
+      const vacancy = {
+        title: 'Auxiliar administrativo',
+        slug: 'auxiliar-administrativo',
+        jobImageUrl: 'https://cdn.example/job.webp',
+        jobImagePurpose: purpose,
+      };
+
+      expect(resolveVacancyMedia(vacancy, purpose)?.imageUrl).toBe(vacancy.jobImageUrl);
+      expect(resolveVacancyMedia(vacancy, 'hero')?.imageUrl).toBe(
+        '/images/vagas/administrativo/banner-administrativo.webp',
+      );
+      if (purpose !== 'insider') {
+        expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
+      }
+    },
+  );
+
+  it('omite mídia Insider que também é o logo no hero', () => {
+    const url = 'https://cdn.example/logo.webp';
+    const vacancy = {
+      title: 'Desenvolvedor React',
+      jobImageUrl: url,
+      jobImagePurpose: 'insider' as const,
+      companyLogoUrl: url,
+    };
+
+    expect(resolveVacancyMedia(vacancy, 'hero')?.imageUrl).toBe(url);
+    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
+  });
+
+  it('oculta a imagem da vaga marcada como não publicável', () => {
+    const vacancy = {
+      title: 'Assistente administrativo',
+      slug: 'assistente-administrativo-remoto',
+      jobImageUrl: 'https://cdn.example/revisao.webp',
+      jobImageApprovedForPublication: false,
+    };
+
+    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
+      imageUrl: '/images/vagas/administrativo/banner-administrativo.webp',
+      illustrative: true,
+    });
+    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
+  });
+
+  it('impede que uma prévia bloqueada seja publicada como imagem ou logo', () => {
+    const vacancy = {
+      title: 'Consultor de vendas',
+      slug: 'consultor-de-vendas-hibrido',
+      jobImageUrl:
+        'https://cdn.example/images/vagas/atendimento/banner-atendimento.webp?size=1200',
+      jobImageApprovedForPublication: true,
+      companyLogoUrl: '/images/vagas/atendimento/card-atendimento.webp',
+    };
+
+    expect(resolveVacancyMedia(vacancy, 'hero')).toBeNull();
+    expect(resolveVacancyVisual(vacancy)).toMatchObject({
+      kind: 'institutional',
+      imageUrl: null,
+    });
+  });
+
+  it('impede fotografias empresariais em qualquer finalidade confidencial', () => {
+    const vacancy = {
+      title: 'Assistente de compras',
+      slug: 'assistente-de-compras',
+      confidential: true,
+      companyName: 'Empresa privada',
+      jobImageUrl: 'https://cdn.example/job.webp',
+      jobImageApprovedForPublication: true,
+      companyLogoUrl: 'https://cdn.example/company.webp',
+    };
+
+    for (const purpose of ['card', 'hero', 'sidebar'] as const) {
+      const media = resolveVacancyMedia(vacancy, purpose);
+      expect(media?.imageUrl).toMatch(/^\/images\/vagas\/administrativo\//);
+      expect(media?.illustrative).toBe(true);
+      expect(media?.altText).not.toContain('Empresa privada');
+    }
+    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
+  });
 });
diff --git a/src/components/vagas/vacancyVisual.ts b/src/components/vagas/vacancyVisual.ts
index e288c280..eefd1c46 100644
--- a/src/components/vagas/vacancyVisual.ts
+++ b/src/components/vagas/vacancyVisual.ts
@@ -1,53 +1,78 @@
-import { resolveVacancyPhoto } from './vacancyPhotos';
+import type { VacancyMediaPurpose } from './vacancyMediaManifest';
+import { isVacancyPhotoUrl, resolveVacancyPhoto } from './vacancyPhotos';
+
+export type { VacancyMediaPurpose } from './vacancyMediaManifest';
 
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
 
-interface VacancyVisualInput {
+export interface VacancyVisualInput {
   title: string;
   slug?: string | null;
   area?: string | null;
   jobImageUrl?: string | null;
+  /** Imagem legada sem finalidade explícita é elegível apenas para o hero. */
+  jobImagePurpose?: VacancyMediaPurpose;
+  /** URLs legadas já fornecidas pela camada pública podem omitir a flag. */
+  jobImageApprovedForPublication?: boolean;
+  jobImageWidth?: number | null;
+  jobImageHeight?: number | null;
   companyLogoUrl?: string | null;
+  companyLogoWidth?: number | null;
+  companyLogoHeight?: number | null;
   companyName?: string | null;
   confidential?: boolean;
   /**
    * Autorização de uso da marca/logo do contratante.
    * `undefined` preserva o comportamento atual (logo exibido quando a vaga não
    * é confidencial). O CMS pode revogar explicitamente com `false`.
    */
   companyLogoAuthorized?: boolean;
 }
 
+export interface VacancyMedia {
+  kind: Extract<VacancyVisualKind, 'job-image' | 'category-photo' | 'company-logo'>;
+  imageUrl: string;
+  altText: string;
+  /** Mídia do CMS pode chegar sem dimensões fornecidas. */
+  width: number | null;
+  height: number | null;
+  objectPosition: string;
+  illustrative: boolean;
+  approvedForPublication: true;
+}
+
 export interface VacancyVisual {
   kind: VacancyVisualKind;
   category: VacancyCategory;
   imageUrl: string | null;
   altText: string;
   companyLabel: string;
+  width: number | null;
+  height: number | null;
   /** Ponto focal da fotografia, quando o acervo define um. */
   objectPosition?: string;
   /** `true` quando a fotografia ilustra a categoria e não a vaga/empresa real. */
   illustrative: boolean;
 }
 
 const CATEGORY_TERMS: ReadonlyArray<{
   category: VacancyCategory;
   terms: readonly string[];
 }> = [
@@ -123,93 +148,116 @@ export function inferVacancyCategory(
   area?: string | null,
 ): VacancyCategory {
   const searchable = normalize(`${title} ${area ?? ''}`);
   return (
     CATEGORY_TERMS.find(({ terms }) =>
       terms.some((term) => searchable.includes(normalize(term))),
     )?.category ?? 'geral'
   );
 }
 
-/**
- * Hierarquia visual do card e da página da vaga:
- *
- * 1. imagem própria aprovada da vaga (Bunker/CMS);
- * 2. fotografia específica do slug, quando existir;
- * 3. fotografia da categoria profissional (marcada como ilustrativa);
- * 4. logo do contratante, quando a divulgação permite;
- * 5. identidade institucional J&S (gradiente + ícone da área).
- *
- * Vaga confidencial nunca revela empresa, logo ou imagem da vaga.
- */
-export function resolveVacancyVisual(input: VacancyVisualInput): VacancyVisual {
-  const category = inferVacancyCategory(input.title, input.area);
-  const companyLabel = input.confidential
+function resolveCompanyLabel(input: VacancyVisualInput): string {
+  return input.confidential
     ? 'Empresa confidencial'
     : input.companyName?.trim() || 'Divulgação pela J&S Empregos LTDA';
+}
 
-  if (input.confidential) {
-    // Vaga reservada não revela imagem própria da vaga, logo ou nome do
-    // contratante. A fotografia de categoria continua válida porque não
-    // identifica o empregador — sem ela, o portal perde a camada editorial.
-    const { photo } = resolveVacancyPhoto({ slug: input.slug, category });
-    return {
-      kind: 'confidential',
-      category,
-      imageUrl: photo?.src ?? null,
-      altText: photo
-        ? `Fotografia ilustrativa de ${categoryLabel(category)}`
-        : `Identidade neutra para a vaga de ${input.title}`,
-      companyLabel,
-      objectPosition: photo?.objectPosition,
-      illustrative: Boolean(photo),
-    };
-  }
+function publicMediaUrl(
+  url: string | null | undefined,
+  authorized: boolean,
+): string | null {
+  const source = url?.trim();
+  return authorized && source && !isVacancyPhotoUrl(source) ? source : null;
+}
 
-  if (input.jobImageUrl?.trim()) {
+/**
+ * Seleciona mídia da vaga, acervo do slug ou categoria e, por último, logo.
+ * Insider usa acervo autorizado de origem diferente da fotografia do hero.
+ */
+export function resolveVacancyMedia(
+  input: VacancyVisualInput,
+  purpose: VacancyMediaPurpose,
+): VacancyMedia | null {
+  const jobImageUrl = publicMediaUrl(
+    input.jobImageUrl,
+    !input.confidential && input.jobImageApprovedForPublication !== false,
+  );
+  const jobImagePurpose = input.jobImagePurpose ?? 'hero';
+  if (
+    jobImageUrl &&
+    jobImagePurpose === purpose &&
+    (purpose !== 'insider' || jobImageUrl !== input.companyLogoUrl?.trim())
+  ) {
     return {
       kind: 'job-image',
-      category,
-      imageUrl: input.jobImageUrl,
+      imageUrl: jobImageUrl,
       altText: `Imagem da oportunidade de ${input.title}`,
-      companyLabel,
+      width: input.jobImageWidth ?? null,
+      height: input.jobImageHeight ?? null,
+      objectPosition: 'center 35%',
       illustrative: false,
+      approvedForPublication: true,
     };
   }
 
-  const { photo, illustrative } = resolveVacancyPhoto({
+  const photoInput = {
     slug: input.slug,
-    category,
-  });
+    category: inferVacancyCategory(input.title, input.area),
+  };
+  const heroSource =
+    purpose === 'insider' && !(jobImageUrl && jobImagePurpose === 'hero')
+      ? resolveVacancyPhoto(photoInput, 'hero').photo?.source
+      : undefined;
+  const { photo } = resolveVacancyPhoto(photoInput, purpose, heroSource);
   if (photo) {
     return {
       kind: 'category-photo',
-      category,
       imageUrl: photo.src,
       altText: photo.alt,
-      companyLabel,
+      width: photo.width,
+      height: photo.height,
       objectPosition: photo.objectPosition,
-      illustrative,
+      illustrative: photo.illustrative,
+      approvedForPublication: true,
     };
   }
 
-  const logoAuthorized = input.companyLogoAuthorized !== false;
-  if (logoAuthorized && input.companyLogoUrl?.trim()) {
-    return {
-      kind: 'company-logo',
-      category,
-      imageUrl: input.companyLogoUrl,
-      altText: `Logo de ${companyLabel}`,
-      companyLabel,
-      illustrative: false,
-    };
-  }
+  const logoUrl = publicMediaUrl(
+    input.companyLogoUrl,
+    !input.confidential && input.companyLogoAuthorized !== false,
+  );
+  if (!logoUrl || purpose === 'insider') return null;
 
   return {
-    kind: 'institutional',
-    category,
-    imageUrl: null,
-    altText: `Identidade institucional para a vaga de ${input.title}`,
-    companyLabel,
+    kind: 'company-logo',
+    imageUrl: logoUrl,
+    altText: `Logo de ${resolveCompanyLabel(input)}`,
+    width: input.companyLogoWidth ?? null,
+    height: input.companyLogoHeight ?? null,
+    objectPosition: 'center',
     illustrative: false,
+    approvedForPublication: true,
+  };
+}
+
+/** Preserva o estado institucional e a identificação de vaga confidencial. */
+export function resolveVacancyVisual(
+  input: VacancyVisualInput,
+  purpose: VacancyMediaPurpose = 'hero',
+): VacancyVisual {
+  const media = resolveVacancyMedia(input, purpose);
+  const placeholder = input.confidential
+    ? `Identidade neutra para a vaga de ${input.title}`
+    : `Identidade institucional para a vaga de ${input.title}`;
+
+  return {
+    kind: input.confidential ? 'confidential' : (media?.kind ?? 'institutional'),
+    category: inferVacancyCategory(input.title, input.area),
+    companyLabel: resolveCompanyLabel(input),
+    imageUrl: media?.imageUrl ?? null,
+    altText: media?.altText ?? placeholder,
+    width: media?.width ?? null,
+    height: media?.height ?? null,
+    objectPosition: media?.objectPosition,
+    illustrative: media?.illustrative ?? false,
   };
 }
diff --git a/src/hooks/useJobs.ts b/src/hooks/useJobs.ts
index 052b3a20..9f81a18d 100644
--- a/src/hooks/useJobs.ts
+++ b/src/hooks/useJobs.ts
@@ -1,21 +1,25 @@
 import { useCallback, useEffect, useMemo, useState } from 'react';
 import { jobsRepository } from '@/modules/recrutamento/repositories/jobs.repository';
 import type {
   JobListItem,
   JobStatus,
   ContractType,
   WorkMode,
   Seniority,
 } from '@/modules/recrutamento/types';
 import type { Vaga } from '@/types/common';
-import { editorialJobImage } from '@/utils/job-media';
+import { editorialJobImage, editorialJobImagePurpose } from '@/utils/job-media';
+import {
+  canonicalizePublicJobSlug,
+  getLegacyPublicJobSlug,
+} from '@/utils/job-slug-alias';
 
 function metadataString(
   metadata: Record<string, unknown>,
   ...keys: string[]
 ): string | undefined {
   for (const key of keys) {
     const value = metadata[key];
     if (typeof value === 'string' && value.trim()) return value.trim();
   }
   return undefined;
@@ -96,24 +100,23 @@ export function mapJobListItemToVaga(job: JobListItem): Vaga {
   return {
     id: job.id,
     tenantId: job.tenant_id,
     slug: job.slug,
     titulo: job.title,
     empresa: job.company_name,
     empresaLogo: job.company_logo_url,
     empresaLogoAutorizado: job.logo_autorizado,
     empresaSite: metadataString(metadata, 'company_website'),
     empresaWhatsapp: metadataString(metadata, 'company_whatsapp'),
-    // Arte promocional com texto (cartaz do anunciante) não é fotografia:
-    // é descartada aqui para que card, hero, compartilhamento e JSON-LD usem
-    // a fotografia editorial aprovada da vaga/categoria.
+    // O filtro editorial descarta cartazes e mídia com publicação negada.
     imagemUrl: editorialJobImage(metadata, job.imagem_url),
+    imagemFinalidade: editorialJobImagePurpose(metadata),
     cidade: job.city ?? undefined,
     estado: job.state ?? undefined,
     tipo_contrato: job.contract_type
       ? contractTypeMap[job.contract_type]
       : undefined,
     tipoContrato: job.contract_type
       ? contractTypeMap[job.contract_type]
       : undefined,
     nivel: job.seniority ? seniorityMap[job.seniority] : undefined,
     salario_min: job.salary_min ?? undefined,
@@ -395,37 +398,51 @@ export function usePublicJobBySlugAsVaga(slug?: string) {
     if (!slug) {
       setItem(null);
       setError('Slug de vaga ausente na URL.');
       setIsLoading(false);
       return;
     }
     try {
       setIsLoading(true);
       setError(null);
 
-      const result = await jobsRepository.getBySlug('', slug, {
+      const canonicalSlug = canonicalizePublicJobSlug(slug);
+      let result = await jobsRepository.getBySlug('', canonicalSlug, {
         publishedOnly: true,
       });
 
+      // Janela de migração segura: depois que o canonical curto for
+      // publicado, o banco pode ainda conservar o slug anterior por alguns
+      // instantes. O fallback desaparece naturalmente quando o registro for
+      // atualizado e nunca troca tenant, permissão ou estado de publicação.
+      if (!result.error && !result.data) {
+        const legacySlug = getLegacyPublicJobSlug(canonicalSlug);
+        if (legacySlug) {
+          result = await jobsRepository.getBySlug('', legacySlug, {
+            publishedOnly: true,
+          });
+        }
+      }
+
       if (result.error) {
         // Mantém o item anterior visível? Não: sem dado confirmado, o correto é
         // não afirmar que a vaga existe nem que ela não existe.
         setItem(null);
         setError(result.error.message || 'Erro ao carregar vaga');
         return;
       }
 
-      setItem(
+      const mapped =
         result.data && !isPubliclyExpired(result.data)
           ? mapJobListItemToVaga(result.data)
-          : null,
-      );
+          : null;
+      setItem(mapped ? { ...mapped, slug: canonicalSlug } : null);
     } catch (err) {
       setItem(null);
       setError(err instanceof Error ? err.message : 'Erro ao carregar vaga');
     } finally {
       setIsLoading(false);
     }
   }, [slug]);
 
   useEffect(() => {
     load();
diff --git a/src/types/common.ts b/src/types/common.ts
index f07e9f0d..d11067ca 100644
--- a/src/types/common.ts
+++ b/src/types/common.ts
@@ -1,10 +1,12 @@
+import type { EditorialJobImagePurpose } from '@/utils/job-media';
+
 export interface BaseEntity {
   id: string;
   createdAt: string;
   updatedAt: string;
   status: 'active' | 'inactive' | 'pending';
 }
 
 export interface ContactFormData {
   name: string;
   company: string;
@@ -119,20 +121,21 @@ export interface Vaga {
   id: string;
   tenantId?: string;
   slug: string;
   titulo: string;
   empresa?: string;
   empresaLogo?: string;
   empresaLogoAutorizado?: boolean;
   empresaSite?: string;
   empresaWhatsapp?: string;
   imagemUrl?: string;
+  imagemFinalidade?: EditorialJobImagePurpose;
   cidade?: string;
   estado?: string;
   tipo_contrato?:
     'CLT' | 'ESTAGIO' | 'TEMPORARIO' | 'FREELA' | 'TERCEIRIZADO' | 'CD';
   tipoContrato?:
     'CLT' | 'ESTAGIO' | 'TEMPORARIO' | 'FREELA' | 'TERCEIRIZADO' | 'CD';
   nivel?: 'ESTAGIO' | 'JUNIOR' | 'PLENO' | 'SENIOR' | 'MASTER' | 'LIDERANCA';
   salario_min?: number;
   salarioMin?: number;
   salario_max?: number;
diff --git a/src/utils/job-media.test.ts b/src/utils/job-media.test.ts
index 48deb3b9..2dfc4cc5 100644
--- a/src/utils/job-media.test.ts
+++ b/src/utils/job-media.test.ts
@@ -37,14 +37,23 @@ describe('editorialJobImage', () => {
 
   it('preserva a imagem editorial aprovada', () => {
     expect(
       editorialJobImage(
         { image_kind: 'photo' },
         'https://cdn.example/foto.webp',
       ),
     ).toBe('https://cdn.example/foto.webp');
   });
 
+  it('descarta mídia com publicação negada no metadado', () => {
+    expect(
+      editorialJobImage(
+        { image_kind: 'photo', approved_for_publication: false },
+        'https://cdn.example/foto.webp',
+      ),
+    ).toBeUndefined();
+  });
+
   it('sem URL devolve undefined sem lançar erro', () => {
     expect(editorialJobImage({}, null)).toBeUndefined();
   });
 });
diff --git a/src/utils/job-media.ts b/src/utils/job-media.ts
index c286899d..63c6731d 100644
--- a/src/utils/job-media.ts
+++ b/src/utils/job-media.ts
@@ -4,35 +4,54 @@
  * POR QUE EXISTE: algumas vagas chegam com uma arte promocional ("cartaz")
  * enviada pelo proprietário/WhatsApp. Essa arte tem títulos, salário e texto
  * impressos e NUNCA pode ocupar card, hero ou og:image — o conteúdo da vaga é
  * renderizado em React/HTML. Sem essa distinção, o portal exibe o cartaz como
  * se fosse fotografia editorial.
  *
  * A classificação é declarativa e vem dos metadados gravados pelo CMS; nada é
  * inferido por nome de arquivo ou heurística de pixels.
  */
 export type JobMetadata = Record<string, unknown>;
+export type EditorialJobImagePurpose = 'card' | 'hero' | 'sidebar' | 'insider';
 
 /** Tipos de arte de origem que não servem como fotografia editorial. */
 const SOURCE_ART_KINDS = new Set(['poster', 'ad_art', 'banner_art', 'cartaz']);
 
 /** Origens conhecidas de cartaz promocional fornecido pelo anunciante. */
 const SOURCE_ART_ORIGINS = new Set([
   'banner_fornecido_pelo_proprietario',
   'cartaz_anunciante',
 ]);
 
 function readString(metadata: JobMetadata, key: string): string | null {
   const value = metadata[key];
   return typeof value === 'string' && value.trim() ? value.trim() : null;
 }
 
+export function editorialJobImagePurpose(
+  metadata: JobMetadata | null | undefined,
+): EditorialJobImagePurpose | undefined {
+  const purpose = metadata && readString(metadata, 'media_purpose')?.toLowerCase();
+
+  switch (purpose) {
+    case 'banner':
+      return 'hero';
+    case 'card':
+    case 'hero':
+    case 'sidebar':
+    case 'insider':
+      return purpose;
+    default:
+      return undefined;
+  }
+}
+
 /**
  * `true` quando a imagem vinculada é arte promocional com texto e deve ser
  * ignorada na composição visual (card, hero, compartilhamento e JSON-LD).
  */
 export function isSourceArtImage(
   metadata: JobMetadata | null | undefined,
 ): boolean {
   if (!metadata) return false;
 
   if (metadata.image_contains_text === true) return true;
@@ -48,14 +67,14 @@ export function isSourceArtImage(
     return true;
 
   return false;
 }
 
 /** Imagem editorial da vaga, quando o CMS aprovou uma arte limpa. */
 export function editorialJobImage(
   metadata: JobMetadata | null | undefined,
   imageUrl: string | null | undefined,
 ): string | undefined {
-  if (!imageUrl) return undefined;
+  if (!imageUrl || metadata?.approved_for_publication === false) return undefined;
   if (isSourceArtImage(metadata)) return undefined;
   return imageUrl;
 }
```

## Manifest
```ts
import type { EditorialJobImagePurpose as VacancyMediaPurpose } from '@/utils/job-media';

export type { EditorialJobImagePurpose as VacancyMediaPurpose } from '@/utils/job-media';

export interface VacancyPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
  illustrative: true;
  approvedForPublication: boolean;
  /** Reenquadramentos da mesma fotografia compartilham a origem. */
  source: string;
  purposes: readonly VacancyMediaPurpose[];
  slugs?: readonly string[];
  categoryFallback?: string;
}

const LAMINATION_SLUGS = [
  'auxiliar-de-laminacao',
  'auxiliar-de-laminacao-poa',
  'auxiliar-de-laminacao-poa-2026-11',
];

const ADMINISTRATIVE_SLUGS = [
  'assistente-administrativo-remoto',
  'auxiliar-administrativo',
  'assistente-de-compras',
];

const STAGE_02_VARIANTS = [
  { file: 'card', purpose: 'card', width: 640, height: 480 },
  { file: 'banner', purpose: 'hero', width: 1600, height: 630 },
  { file: 'sidebar', purpose: 'sidebar', width: 520, height: 680 },
  { file: 'insider-01', purpose: 'insider', width: 960, height: 640 },
  { file: 'insider-02', purpose: 'insider', width: 960, height: 640 },
] as const;

function stage02Photos(
  category: string,
  slugs: readonly string[],
  alt: string,
  approvedForPublication: boolean,
): VacancyPhoto[] {
  return STAGE_02_VARIANTS.map(({ file, purpose, width, height }) => ({
    src: `/images/vagas/${category}/${file}-${category}.webp`,
    alt,
    width,
    height,
    objectPosition: 'center',
    illustrative: true,
    approvedForPublication,
    source: `stage-02/${category}`,
    purposes: [purpose],
    slugs,
  }));
}

const PUBLIC_PHOTO = {
  illustrative: true,
  approvedForPublication: true,
} as const;

const CATEGORY_PHOTO = {
  ...PUBLIC_PHOTO,
  width: 768,
  height: 512,
  purposes: ['card', 'hero'],
} as const;

/**
 * Acervo editorial e decisÃµes de publicaÃ§Ã£o dos pacotes Stage 01 e Stage 02.
 * Os quinze recortes de montagem continuam bloqueados e fora de public/.
 */
export const VACANCY_MEDIA_MANIFEST: readonly VacancyPhoto[] = [
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    alt: 'IlustraÃ§Ã£o de profissionais com equipamentos de proteÃ§Ã£o em ambiente industrial',
    width: 980,
    height: 960,
    objectPosition: 'center 32%',
    source: 'stage-01/laminacao',
    purposes: ['hero'],
    slugs: LAMINATION_SLUGS,
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    alt: 'IlustraÃ§Ã£o de profissional industrial com capacete e equipamentos de proteÃ§Ã£o',
    width: 800,
    height: 800,
    objectPosition: 'center 32%',
    source: 'stage-01/laminacao',
    purposes: ['card', 'hero'],
    slugs: LAMINATION_SLUGS,
    categoryFallback: 'industria',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
    alt: 'IlustraÃ§Ã£o de profissionais de limpeza e conservaÃ§Ã£o',
    objectPosition: 'center 40%',
    source: 'stage-01/facilities',
    categoryFallback: 'facilities',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
    alt: 'IlustraÃ§Ã£o de uma entrevista de recrutamento',
    objectPosition: 'center 38%',
    source: 'stage-01/rh',
    categoryFallback: 'rh',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
    alt: 'IlustraÃ§Ã£o de profissional de gestÃ£o acompanhando uma equipe',
    objectPosition: 'center 40%',
    source: 'stage-01/gestao',
    categoryFallback: 'gestao',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
    alt: 'IlustraÃ§Ã£o de profissional de portaria em posto de controle de acesso',
    objectPosition: 'center 38%',
    source: 'stage-01/portaria',
    categoryFallback: 'portaria',
  },
  ...stage02Photos(
    'administrativo',
    ADMINISTRATIVE_SLUGS,
    'IlustraÃ§Ã£o de profissional de apoio administrativo usando um notebook em escritÃ³rio',
    true,
  ),
  ...stage02Photos(
    'atendimento',
    ['consultor-de-vendas-hibrido'],
    'IlustraÃ§Ã£o de profissional de atendimento usando headset',
    false,
  ),
  ...stage02Photos(
    'tecnologia',
    ['analista-de-sistemas-sr', 'desenvolvedor-react'],
    'IlustraÃ§Ã£o de profissional junto a equipamentos de infraestrutura de TI',
    false,
  ),
  ...stage02Photos(
    'logistica',
    ['auxiliar-de-expedicao'],
    'IlustraÃ§Ã£o de profissional movimentando mercadorias em armazÃ©m',
    false,
  ),
];
```

## Manifest tests
```ts
import { describe, expect, it } from 'vitest';
import { resolveVacancyMedia } from './vacancyVisual';

const purposes = ['card', 'hero', 'sidebar', 'insider'] as const;
const blockedSlugs = [
  { title: 'Consultor de vendas', slug: 'consultor-de-vendas-hibrido' },
  { title: 'Analista de sistemas', slug: 'analista-de-sistemas-sr' },
  { title: 'Desenvolvedor React', slug: 'desenvolvedor-react' },
  { title: 'Auxiliar de expediÃ§Ã£o', slug: 'auxiliar-de-expedicao' },
];

describe('acervo editorial de vagas', () => {
  it.each(blockedSlugs)('mantÃ©m as prÃ©vias fora de $slug', (vacancy) => {
    for (const purpose of purposes) {
      expect(resolveVacancyMedia(vacancy, purpose)).toBeNull();
    }
  });

  it.each([
    { title: 'Assistente administrativo', slug: 'assistente-administrativo-remoto' },
    { title: 'Auxiliar administrativo', slug: 'auxiliar-administrativo' },
    { title: 'Assistente de compras', slug: 'assistente-de-compras' },
  ])('seleciona os derivados aprovados para $slug', (vacancy) => {
    for (const [purpose, filename, width, height] of [
      ['card', 'card', 640, 480],
      ['hero', 'banner', 1600, 630],
      ['sidebar', 'sidebar', 520, 680],
    ] as const) {
      expect(resolveVacancyMedia(vacancy, purpose)).toMatchObject({
        imageUrl: `/images/vagas/administrativo/${filename}-administrativo.webp`,
        altText: expect.stringContaining('IlustraÃ§Ã£o'),
        width,
        height,
        objectPosition: expect.any(String),
        illustrative: true,
        approvedForPublication: true,
      });
    }
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });

  it('restringe a fotografia administrativa aos slugs permitidos', () => {
    const vacancy = {
      title: 'Assistente administrativo',
      slug: 'assistente-administrativo-remoto-outra-empresa',
      jobImageUrl: '/images/vagas/administrativo/card-administrativo.webp',
    };
    for (const purpose of purposes) {
      expect(resolveVacancyMedia(vacancy, purpose)).toBeNull();
    }
  });

  it.each(
    ['atendimento', 'tecnologia', 'logistica'].flatMap((category) =>
      ['card', 'banner', 'sidebar', 'insider-01', 'insider-02'].map(
        (file) => `${category}/${file}-${category}.webp`,
      ),
    ),
  )('bloqueia a prÃ©via %s tambÃ©m sob prefixos de CDN e bucket', (path) => {
    const vacancy = {
      title: 'Profissional',
      jobImageUrl: `https://cdn.example/acervo/images/${path}?width=1600`,
      companyLogoUrl: `https://bucket.example/storage/v1/object/public/kit/${path}`,
      jobImageApprovedForPublication: true,
    };

    for (const purpose of purposes) {
      expect(resolveVacancyMedia(vacancy, purpose)).toBeNull();
    }
  });

  it('confere a allowlist mesmo com separadores codificados em caminho de bucket', () => {
    const jobImageUrl =
      'https://cdn.example/storage/acervo/images/administrativo%2Ftemporario%2F..%2Fcard-administrativo.webp?raw=1';
    expect(
      resolveVacancyMedia(
        { title: 'Ajudante geral', slug: 'ajudante-geral', jobImageUrl },
        'hero',
      ),
    ).toBeNull();
    expect(
      resolveVacancyMedia(
        {
          title: 'Auxiliar administrativo',
          slug: 'auxiliar-administrativo',
          jobImageUrl,
        },
        'hero',
      ),
    ).toMatchObject({
      imageUrl: '/images/vagas/administrativo/banner-administrativo.webp',
      illustrative: true,
    });
  });

  it('usa imagens distintas no card e hero de laminaÃ§Ã£o', () => {
    const vacancy = {
      title: 'Auxiliar de LaminaÃ§Ã£o',
      slug: 'auxiliar-de-laminacao-poa',
    };
    expect(resolveVacancyMedia(vacancy, 'card')).toMatchObject({
      imageUrl: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
      width: 800,
      height: 800,
    });
    expect(resolveVacancyMedia(vacancy, 'hero')).toMatchObject({
      imageUrl: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
      width: 980,
      height: 960,
    });
    expect(resolveVacancyMedia(vacancy, 'insider')).toBeNull();
  });
});
```
