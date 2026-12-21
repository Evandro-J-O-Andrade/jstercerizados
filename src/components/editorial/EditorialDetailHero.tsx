import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import type { JSEMedia } from './JSEEditorialPortal';

interface EditorialDetailHeroProps {
  title: string;
  description?: string;
  eyebrow?: string;
  backHref: string;
  backLabel: string;
  media?: JSEMedia;
  meta?: ReactNode;
  notice?: ReactNode;
  actions?: ReactNode;
}

/**
 * Shared first screen for public editorial details. The area fills the
 * available desktop viewport, while the image keeps its own composition.
 * Never hide readable text or faces by using a fullscreen cover crop.
 */
export function EditorialDetailHero({
  title,
  description,
  eyebrow,
  backHref,
  backLabel,
  media,
  meta,
  notice,
  actions,
}: EditorialDetailHeroProps) {
  return (
    <header
      className={`grid min-h-[calc(100svh-5rem)] min-w-0 items-center gap-8 py-8 sm:gap-10 sm:py-12 lg:gap-12 lg:py-14 ${media?.src ? 'lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]' : ''}`}
    >
      <div className="min-w-0">
        <Link
          to={backHref}
          className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </Link>
        {eyebrow && (
          <p className="text-primary mb-3 text-sm font-semibold">{eyebrow}</p>
        )}
        <h1 className="text-foreground max-w-4xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl lg:text-5xl xl:text-6xl">
          {title}
        </h1>
        {description && (
          <p className="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed">
            {description}
          </p>
        )}
        {meta && (
          <div className="text-muted-foreground mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {meta}
          </div>
        )}
        {notice && <div className="mt-6 max-w-2xl">{notice}</div>}
        {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
      </div>
      {media?.src && (
        <figure className="border-border bg-card overflow-hidden rounded-3xl border shadow-sm">
          <ResponsiveMedia
            src={media.src}
            alt={media.alt}
            ratio="banner"
            fit="contain"
            focalX={media.objectPosition?.split(' ')[0]}
            focalY={media.objectPosition?.split(' ')[1]}
            containsText={media.containsText}
            priority
            widths={[]}
            wrapperClass="w-full"
            imageClass="block"
          />
        </figure>
      )}
    </header>
  );
}
