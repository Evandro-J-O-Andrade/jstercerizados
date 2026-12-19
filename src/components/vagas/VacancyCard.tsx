import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  Building2,
  DoorOpen,
  Factory,
  Headset,
  Laptop2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ArrowRight,
  Users,
} from 'lucide-react';
import type { Vaga } from '@/types/common';
import { buildPublicJobPath } from '@/utils/job-slug-alias';
import { resolveVacancyVisual, type VacancyCategory } from './vacancyVisual';
import './vacancy-portal.css';

const CATEGORY_ICONS: Record<
  VacancyCategory,
  ComponentType<{
    className?: string;
    'aria-hidden'?: boolean | 'true' | 'false';
  }>
> = {
  administrativo: Building2,
  atendimento: Headset,
  facilities: ShieldCheck,
  gestao: Users,
  industria: Factory,
  logistica: PackageCheck,
  portaria: DoorOpen,
  rh: BriefcaseBusiness,
  tecnologia: Laptop2,
  geral: BriefcaseBusiness,
};

const CONTRACT_LABELS: Record<string, string> = {
  CLT: 'CLT',
  ESTAGIO: 'Estágio',
  TEMPORARIO: 'Temporário',
  FREELA: 'Freelance',
  TERCEIRIZADO: 'Terceirizado',
  CD: 'C/D',
};

const MODALITY_LABELS: Record<string, string> = {
  PRESENCIAL: 'Presencial',
  HIBRIDO: 'Híbrido',
  REMOTO: 'Remoto',
};

function formatSalary(vaga: Vaga): string | null {
  if (vaga.salarioMin == null) return vaga.salarioTexto || null;
  const value = vaga.salarioMin.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
  // Piso e teto iguais significam salário único, não faixa: "R$ 2.100 – R$ 2.100" é ruído.
  if (vaga.salarioMax == null || vaga.salarioMax === vaga.salarioMin)
    return value;
  return `${value} – ${vaga.salarioMax.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })}`;
}

export function VacancyCard({ vaga }: { vaga: Vaga }) {
  /*
   * Finalidade `card` explícita. Sem isso o resolver cai no default `hero` e
   * um banner horizontal 2172×724 entra num card de 486×186 — a foto vira uma
   * faixa achatada e o card deixa de representar a profissão.
   */
  const visual = resolveVacancyVisual(
    {
      title: vaga.titulo,
      slug: vaga.slug,
      area: vaga.area,
      jobImageUrl: vaga.imagemUrl,
      companyLogoUrl: vaga.empresaLogo,
      companyName: vaga.empresa,
      confidential: !vaga.empresa,
      companyLogoAuthorized: vaga.empresaLogoAutorizado,
    },
    'card',
  );
  const CategoryIcon = CATEGORY_ICONS[visual.category];
  const salary = formatSalary(vaga);
  const contractLabel = vaga.tipoContrato
    ? CONTRACT_LABELS[vaga.tipoContrato] || vaga.tipoContrato
    : null;
  const modalityLabel = vaga.modalidade
    ? MODALITY_LABELS[vaga.modalidade] || vaga.modalidade
    : null;

  return (
    <article className="jse-vp__card">
      <div
        className={`jse-vp__card-media ${
          visual.kind === 'company-logo'
            ? 'jse-vp__card-media--logo'
            : visual.imageUrl
              ? ''
              : 'jse-vp__card-media--empty'
        }`}
      >
        {visual.imageUrl ? (
          <img
            src={visual.imageUrl}
            alt={visual.altText}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: visual.objectPosition ?? 'center 35%' }}
          />
        ) : (
          <CategoryIcon aria-hidden="true" />
        )}

        {contractLabel && (
          <span className="jse-vp__badge jse-vp__badge--on-media">
            {contractLabel}
          </span>
        )}
        {visual.illustrative && (
          <span className="jse-vp__badge jse-vp__badge--illustrative">
            Imagem ilustrativa
          </span>
        )}
      </div>

      <div className="jse-vp__card-body">
        <h3>{vaga.titulo}</h3>
        <p className="jse-vp__card-company">{visual.companyLabel}</p>

        <div className="jse-vp__card-meta">
          {(vaga.cidade || vaga.estado) && (
            <span>
              <MapPin aria-hidden="true" size={14} />
              {[vaga.cidade, vaga.estado].filter(Boolean).join(', ')}
            </span>
          )}
          {modalityLabel && (
            <span>
              <BriefcaseBusiness aria-hidden="true" size={14} />
              {modalityLabel}
            </span>
          )}
        </div>

        {salary && <p className="jse-vp__card-salary">{salary}</p>}

        <div className="jse-vp__card-actions">
          <Link
            className="jse-vp__button jse-vp__button--outline"
            to={buildPublicJobPath(vaga.slug)}
          >
            Ver oportunidade
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
          <Link
            className="jse-vp__card-apply"
            to={buildPublicJobPath(vaga.slug, '#candidatura')}
          >
            Candidatar-se
          </Link>
        </div>
      </div>
    </article>
  );
}
