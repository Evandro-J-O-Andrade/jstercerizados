import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { Service } from '@/types/common';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import {
  resolveServiceCover,
  resolveServiceCoverObjectPosition,
} from '@/lib/images/image-resolver';

interface ServicesLandingCardProps {
  service: Service;
  index: number;
  variant?: 'featured' | 'catalog';
}

export function ServicesLandingCard({
  service,
  index,
  variant = 'featured',
}: ServicesLandingCardProps) {
  const coverSrc = resolveServiceCover(service.image, { slug: service.slug });
  const objectPosition = resolveServiceCoverObjectPosition({
    slug: service.slug,
  });

  const benefits = service.benefits?.slice(0, 2) ?? [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        duration: 0.5,
        ease: [0.25, 0.4, 0.25, 1],
        delay: index * 0.08,
      }}
      className={variant === 'catalog' ? 's4-card s4-card--catalog' : 's4-card'}
      data-service-id={service.id}
    >
      <Link
        to={`/servicos/${service.slug}`}
        className="s4-card__inner"
        aria-label={`Saiba mais sobre ${service.title}`}
      >
        <div className="s4-card__media">
          <ResponsiveMedia
            src={coverSrc}
            alt={service.title}
            ratio="card"
            focalX={objectPosition?.split(' ')[0]}
            focalY={objectPosition?.split(' ')[1]}
            fit="cover"
            className="h-full w-full"
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="s4-card__body">
          <h3 className="s4-card__title">{service.title}</h3>
          <p className="s4-card__description">
            {service.shortDescription || service.description}
          </p>

          {benefits.length > 0 && (
            <ul className="s4-card__benefits" aria-label="Benefícios">
              {benefits.map((benefit) => (
                <li key={benefit}>
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                  {benefit}
                </li>
              ))}
            </ul>
          )}

          <span className="s4-card__link">
            Saiba mais
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
