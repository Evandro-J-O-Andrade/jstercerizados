import { Building2, ExternalLink, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '@/components/ui/SafeImage';

interface JobCompanyReferenceProps {
  companyName: string;
  companyLogo?: string | null;
  companyWebsite?: string | null;
  whatsappUrl: string | null;
}

export function JobCompanyReference({
  companyName,
  companyLogo,
  companyWebsite,
  whatsappUrl,
}: JobCompanyReferenceProps) {
  return (
    <section
      aria-labelledby="job-company-title"
      className="border-border bg-card mb-8 overflow-hidden rounded-2xl border shadow-sm"
    >
      <div className="from-primary/10 via-card to-accent/10 grid gap-5 bg-gradient-to-br p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:p-6">
        <div className="border-border bg-background flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border p-2 shadow-sm">
          {companyLogo ? (
            <SafeImage
              src={companyLogo}
              alt={`Logo da ${companyName}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <Building2 className="text-primary h-9 w-9" aria-hidden="true" />
          )}
        </div>

        <div>
          <p className="text-primary text-xs font-bold tracking-[0.16em] uppercase">
            Empresa contratante
          </p>
          <h2
            id="job-company-title"
            className="text-foreground mt-1 text-2xl font-bold"
          >
            {companyName}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Cliente da J&S Empregos LTDA com cadastro empresarial verificado.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 p-5 sm:p-6">
        <Link
          to="/clientes"
          className="border-border text-foreground hover:bg-muted inline-flex min-h-11 items-center justify-center rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
        >
          Ver cliente na J&S
        </Link>

        {companyWebsite && (
          <a
            href={companyWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="border-border text-foreground hover:bg-muted inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors"
          >
            Visitar site da empresa
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        )}

        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-success text-success-foreground inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-opacity hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Enviar vaga pelo WhatsApp
          </a>
        ) : (
          <span className="text-muted-foreground inline-flex min-h-11 items-center text-sm">
            WhatsApp da empresa não cadastrado.
          </span>
        )}
      </div>
    </section>
  );
}
