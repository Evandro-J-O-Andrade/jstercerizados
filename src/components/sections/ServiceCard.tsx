import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { Service } from '@/types/common';
import { SERVICE_ICONS } from '@/constants/icons';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import { normalizeHtmlPath } from '@/utils/canonical-url';
import {
  resolveServiceCover,
  resolveServiceCoverObjectPosition,
} from '@/lib/images/image-resolver';

interface ServiceCardProps {
  service: Service;
  index: number;
  imageSlug?: string;
  variant?: 'compact' | 'premium';
  href?: string;
  actionLabel?: string;
  linkLabel?: string;
  animateOnView?: boolean;
}

const CATEGORY_LABELS: Record<Service['category'], string> = {
  rh: 'Recursos Humanos',
  facilities: 'Facilities',
  terceirizacao: 'Terceirização',
  candidato: 'Para Candidatos',
};

const CATEGORY_COLORS: Record<Service['category'], string> = {
  rh: 'bg-primary/10 text-primary border-primary/20',
  facilities: 'bg-amber/10 text-amber-700 border-amber/20',
  terceirizacao: 'bg-emerald/10 text-emerald-700 border-emerald/20',
  candidato: 'bg-violet/10 text-violet-700 border-violet/20',
};

export function ServiceCard({
  service,
  index,
  variant = 'premium',
  imageSlug = service.slug,
  href = normalizeHtmlPath(`/servicos/${service.slug}`),
  actionLabel = 'Saiba mais',
  linkLabel,
  animateOnView = true,
}: ServiceCardProps) {
  const Icon: ComponentType<{ className?: string }> =
    SERVICE_ICONS[service.icon] || SERVICE_ICONS.shield;
  const categoryColor = CATEGORY_COLORS[service.category] || CATEGORY_LABELS.rh;

  const coverSrc = resolveServiceCover(service.image, { slug: imageSlug });
  const objectPosition = resolveServiceCoverObjectPosition({
    slug: imageSlug,
  });

  const isCompact = variant === 'compact';

  return (
    <motion.div
      initial={animateOnView ? { opacity: 0, y: isCompact ? 20 : 30 } : false}
      whileInView={animateOnView ? { opacity: 1, y: 0 } : undefined}
      viewport={animateOnView ? { once: true } : undefined}
      transition={{
        duration: 0.6,
        ease: [0.25, 0.4, 0.25, 1],
        delay: index * 0.08,
      }}
      whileHover={isCompact ? { y: -4 } : { y: -6, scale: 1.01 }}
      className={isCompact ? 'min-h-[260px]' : 'min-h-[320px]'}
    >
      <Link
        to={href}
        aria-label={linkLabel}
        className={`group bg-card border-border hover:border-primary/30 focus-visible:ring-primary relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300 focus-visible:ring-2 focus-visible:outline-none ${isCompact ? 'shadow-sm hover:shadow-md' : 'shadow-premium hover:shadow-glow'} `}
      >
        <div className="bg-primary/10 absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <div
          className={
            isCompact
              ? 'relative aspect-[4/3] overflow-hidden'
              : 'relative aspect-[4/3] overflow-hidden'
          }
        >
          <ResponsiveMedia
            src={coverSrc}
            alt={service.title}
            ratio="card"
            focalX={objectPosition?.split(' ')[0]}
            focalY={objectPosition?.split(' ')[1]}
            fit="cover"
            className="h-full w-full transition-transform duration-700 group-hover:scale-105"
            priority={index < 3}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="absolute right-3 bottom-3 left-3">
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryColor} `}
            >
              {CATEGORY_LABELS[service.category]}
            </span>
          </div>
        </div>

        <div
          className={
            isCompact ? 'flex flex-1 flex-col p-4' : 'flex flex-1 flex-col p-5'
          }
        >
          <div className="mb-2 flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${categoryColor.replace('bg-', 'bg-').replace('text-', 'text-').replace('border-', 'border-')} `}
            >
              <Icon className={isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            </div>
            <h3
              className={
                isCompact
                  ? 'text-foreground text-sm font-semibold'
                  : 'text-foreground text-base font-semibold'
              }
            >
              {service.title}
            </h3>
          </div>

          <p
            className={`text-muted-foreground mb-3 line-clamp-2 flex-1 ${isCompact ? 'text-xs' : 'text-sm'} `}
          >
            {service.shortDescription || service.description}
          </p>

          <div className="mb-3 min-h-[16px]">
            {service.benefits && service.benefits.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {service.benefits.slice(0, isCompact ? 2 : 3).map((benefit) => (
                  <span
                    key={benefit}
                    className={`bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs ${isCompact ? 'text-[10px]' : ''} `}
                  >
                    {benefit}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div
            className={`text-primary mt-auto flex items-center font-medium transition-transform duration-300 group-hover:translate-x-1 ${isCompact ? 'text-xs' : 'text-sm'} `}
          >
            {actionLabel}
            <ArrowRight
              className={isCompact ? 'ml-1 h-3.5 w-3.5' : 'ml-1 h-4 w-4'}
            />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
