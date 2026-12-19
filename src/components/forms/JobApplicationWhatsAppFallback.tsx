import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Mail,
  MessageCircle,
  ShieldCheck,
  Upload,
  UserPlus,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { COMPANY, CONTACTS, getWhatsAppUrl } from '@/config';
import { buildJobApplicationMessage } from '@/utils/message-builder';
import { buildPublicJobPath } from '@/utils/job-slug-alias';

const guestApplicationSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo.'),
  email: z.string().trim().email('Informe um e-mail válido.'),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value.replace(/\D/g, '').length >= 10,
      'Informe um telefone com DDD.',
    ),
  city: z.string().trim().min(2, 'Informe sua cidade e estado.'),
  contract: z.string().optional(),
  experience: z.string().trim().max(300).optional(),
  message: z.string().trim().max(600).optional(),
  consent: z.boolean().refine(Boolean, {
    message: 'Autorize o uso dos dados para continuar no WhatsApp.',
  }),
});

type GuestApplicationData = z.infer<typeof guestApplicationSchema>;

const contractOptions = [
  { value: '', label: 'Selecione, se desejar' },
  { value: 'clt', label: 'CLT' },
  { value: 'temporary', label: 'Temporário' },
  { value: 'internship', label: 'Estágio' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'contracted', label: 'Prestação de serviço' },
];

interface JobApplicationWhatsAppFallbackProps {
  jobTitle: string;
  city?: string;
  state?: string;
  slug?: string;
}

/**
 * Alternativa honesta para visitante sem conta.
 *
 * O site apenas prepara os dados e abre o WhatsApp de Seleção da J&S. Não há
 * persistência, protocolo ou upload no navegador. O currículo é anexado pelo
 * próprio candidato dentro da conversa do WhatsApp.
 */
export function JobApplicationWhatsAppFallback({
  jobTitle,
  city,
  state,
  slug,
}: JobApplicationWhatsAppFallbackProps) {
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GuestApplicationData>({
    resolver: zodResolver(guestApplicationSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      city: [city, state].filter(Boolean).join('/'),
      contract: '',
      experience: '',
      message: '',
      consent: false,
    },
  });

  const onSubmit = (data: GuestApplicationData) => {
    const canonicalUrl = slug
      ? `${window.location.origin}${buildPublicJobPath(slug)}`
      : window.location.href;
    const message = [
      buildJobApplicationMessage({
        jobTitle,
        name: data.name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        contract: data.contract,
        experience: data.experience,
        message: data.message,
      }),
      '',
      `Link da vaga: ${canonicalUrl}`,
      '',
      'Autorizo o compartilhamento destes dados com a equipe de Seleção para este processo seletivo.',
      'Vou anexar meu currículo nesta conversa.',
    ].join('\n');
    const url = getWhatsAppUrl(CONTACTS.whatsapp, message);

    setPreparedUrl(url);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card variant="default" className="rounded-2xl p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="bg-primary/10 text-primary rounded-xl p-3">
          <MessageCircle aria-hidden="true" className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-foreground text-xl font-bold">
            Candidate-se pelo WhatsApp sem criar conta
          </h3>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Preencha sua apresentação. O sistema abrirá o WhatsApp de Seleção da{' '}
            {COMPANY.name} com os dados prontos; depois, anexe o currículo na
            própria conversa.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 grid gap-4 sm:grid-cols-2"
      >
        <Input
          label="Nome completo *"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="E-mail *"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Telefone/WhatsApp *"
          inputMode="tel"
          autoComplete="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <Input
          label="Cidade/UF *"
          autoComplete="address-level2"
          error={errors.city?.message}
          {...register('city')}
        />
        <Select
          label="Tipo de contrato desejado"
          error={errors.contract?.message}
          {...register('contract')}
        >
          {contractOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        <Input
          label="Experiência profissional"
          placeholder="Ex.: 2 anos em produção"
          error={errors.experience?.message}
          {...register('experience')}
        />
        <div className="sm:col-span-2">
          <Textarea
            label="Apresentação (opcional)"
            rows={4}
            placeholder="Conte rapidamente sua experiência com a função."
            error={errors.message?.message}
            {...register('message')}
          />
        </div>

        <div className="border-border bg-muted/30 rounded-xl border p-4 sm:col-span-2">
          <div className="flex items-start gap-3">
            <Upload
              aria-hidden="true"
              className="text-primary mt-0.5 h-5 w-5 shrink-0"
            />
            <div>
              <p className="text-foreground text-sm font-semibold">
                Currículo em PDF ou documento
              </p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                O navegador não consegue anexar um arquivo automaticamente ao
                WhatsApp. Depois que a conversa abrir, toque no clipe e escolha
                seu currículo. Nenhum arquivo é enviado ou armazenado por esta
                página.
              </p>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="text-foreground flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
              {...register('consent')}
            />
            <span>
              Autorizo o uso dos meus dados para esta candidatura e o
              compartilhamento com a equipe responsável pelo processo.
            </span>
          </label>
          {errors.consent && (
            <p role="alert" className="text-destructive mt-2 text-sm">
              {errors.consent.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4 sm:col-span-2">
          <Button type="submit" variant="primary" size="lg">
            <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
            Enviar apresentação e anexar currículo no WhatsApp
          </Button>

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <Link
              to="/cadastro/candidato"
              className="border-border text-foreground hover:bg-muted inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 font-semibold"
            >
              <UserPlus aria-hidden="true" className="h-4 w-4" />
              Criar conta e acompanhar
            </Link>
            <Link
              to="/trabalhe-conosco"
              className="border-border text-foreground hover:bg-muted inline-flex min-h-11 items-center justify-center rounded-lg border px-4 py-2.5 font-semibold"
            >
              Entrar no Banco de Talentos
            </Link>
          </div>

          <p className="text-muted-foreground flex items-start gap-2 text-xs leading-relaxed">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            Este caminho não cria protocolo nem candidatura no sistema. Para
            acompanhar etapas e evitar duplicidade, crie uma conta de candidato.
          </p>
          <p className="text-muted-foreground flex items-center gap-2 text-xs">
            <Mail aria-hidden="true" className="h-4 w-4" />
            Currículos e vagas: {CONTACTS.selectionEmail}
          </p>

          {preparedUrl && (
            <p role="status" className="text-muted-foreground text-xs">
              Apresentação preparada. Se o aplicativo não abriu,{' '}
              <a
                className="text-primary font-semibold underline"
                href={preparedUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                abra o WhatsApp manualmente
              </a>
              .
            </p>
          )}
        </div>
      </form>
    </Card>
  );
}
