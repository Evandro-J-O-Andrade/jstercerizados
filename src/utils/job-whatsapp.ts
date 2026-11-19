import { getWhatsAppUrl } from '@/config/contacts';

interface JobWhatsAppShareInput {
  phone: string | null | undefined;
  title: string;
  company?: string | null;
  city?: string | null;
  state?: string | null;
  canonicalUrl: string;
}

/** Normaliza telefone brasileiro para o formato aceito por wa.me. */
export function normalizeWhatsAppNumber(
  value: string | null | undefined,
): string | null {
  const digits = value?.replace(/\D/g, '') ?? '';

  if (/^55[1-9]\d{9,10}$/.test(digits)) return digits;
  if (/^[1-9]\d{9,10}$/.test(digits)) return `55${digits}`;

  return null;
}

export function buildJobWhatsAppShareUrl(
  input: JobWhatsAppShareInput,
): string | null {
  const phone = normalizeWhatsAppNumber(input.phone);
  if (!phone) return null;

  const location = [input.city, input.state].filter(Boolean).join(', ');
  const message = [
    '*Vaga publicada pela J&S Empregos LTDA*',
    '',
    `*Vaga:* ${input.title}`,
    input.company ? `*Empresa:* ${input.company}` : null,
    location ? `*Local:* ${location}` : null,
    '',
    `*Ver vaga:* ${input.canonicalUrl}`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return getWhatsAppUrl(phone, message);
}
