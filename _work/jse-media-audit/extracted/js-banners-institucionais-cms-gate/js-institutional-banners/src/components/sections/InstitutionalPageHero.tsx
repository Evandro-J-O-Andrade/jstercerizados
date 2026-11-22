import { useId } from 'react';
import { Link } from 'react-router-dom';
import './institutional-page-hero.css';

export type InstitutionalHeroAction = {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary';
};

/** Presentation-only component. The CMS / route repository owns all the data. */
export type InstitutionalHeroProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  imageUrl: string;
  actions?: InstitutionalHeroAction[];
  className?: string;
};

export function InstitutionalPageHero({
  eyebrow,
  title,
  description,
  imageUrl,
  actions = [],
  className = '',
}: InstitutionalHeroProps) {
  const titleId = useId();
  return (
    <section className={`js-institutional-hero ${className}`.trim()} aria-labelledby={titleId}>
      <img src={imageUrl} alt="" className="js-institutional-hero__image" loading="eager" decoding="async" fetchPriority="high" />
      <div className="js-institutional-hero__shade" aria-hidden="true" />
      <div className="js-institutional-hero__content">
        {eyebrow && <p className="js-institutional-hero__eyebrow">{eyebrow}</p>}
        <h1 id={titleId} className="js-institutional-hero__title">{title}</h1>
        {description && <p className="js-institutional-hero__description">{description}</p>}
        {actions.length > 0 && (
          <div className="js-institutional-hero__actions">
            {actions.map((action) => (
              <Link
                key={`${action.href}:${action.label}`}
                to={action.href}
                className={`js-institutional-hero__button js-institutional-hero__button--${action.variant ?? 'primary'}`}
              >
                {action.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
