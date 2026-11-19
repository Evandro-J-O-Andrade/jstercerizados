import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SubmissionPreparedNotice } from '@/components/forms/SubmissionPreparedNotice';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { COMPANY, getWhatsAppUrl } from '@/config';
import { Mail, MapPin, Clock, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { buildJobApplicationMessage } from '@/utils/message-builder';

const applicationSchema = z.object({
  name: z.string().min(2, 'Nome é obrigatório'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 caracteres'),
  city: z.string().min(2, 'Cidade é obrigatória'),
  contract: z.string().optional(),
  experience: z.string().optional(),
  message: z.string().optional(),
  lgpd: z.boolean().refine((val) => val === true, {
    message: 'Você precisa aceitar o consentimento LGPD',
  }),
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

const contractOptions = [
  { value: 'clt', label: 'CLT' },
  { value: 'internship', label: 'Estágio' },
  { value: 'temporary', label: 'Temporário' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'contracted', label: 'Contratado' },
];

export function JobApplicationForm({
  job,
}: {
  job: { id: string; title: string; city: string; state: string };
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** "Mensagem preparada" ≠ "candidatura enviada": o envio só existe no WhatsApp. */
  const [prepared, setPrepared] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
  });

  const onSubmit = async (data: ApplicationFormData) => {
    setIsSubmitting(true);

    try {
      const message = buildJobApplicationMessage({
        jobTitle: job.title,
        name: data.name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        contract: data.contract,
        experience: data.experience,
        message: data.message,
      });

      // A candidatura é concluída no WhatsApp, não aqui. A versão anterior fazia
      // um `fetch(..., { method: 'HEAD', mode: 'no-cors' })` cuja resposta é
      // SEMPRE opaca (`type: 'opaque'`), de modo que a checagem de erro nunca
      // disparava e a tela exibia "Candidatura enviada!" sem nada ter sido
      // enviado. Abrir a conversa é uma ação real e verificável; confirmar
      // recebimento, não.
      window.open(
        getWhatsAppUrl(COMPANY.whatsapp, message),
        '_blank',
        'noopener,noreferrer',
      );
      setPrepared(true);
      reset();
    } catch (err) {
      console.error('Erro ao preparar candidatura:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (prepared) {
    // Estado honesto compartilhado: a candidatura só existe depois que o
    // candidato envia a mensagem no WhatsApp.
    return (
      <SubmissionPreparedNotice
        contexto="sua candidatura"
        onRetry={() => setPrepared(false)}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card variant="default" className="rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <h3 className="text-foreground mb-2 text-xl font-bold">
            Candidatar-se à vaga
          </h3>
          <p className="text-muted-foreground text-sm">
            Preencha os dados e continue no WhatsApp da {COMPANY.name} para
            enviar sua mensagem e anexar o currículo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nome completo"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            label="E-mail"
            type="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Telefone/WhatsApp"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input
            label="Cidade"
            error={errors.city?.message}
            {...register('city')}
          />
          <Select
            label="Tipo de contrato desejado"
            error={errors.contract?.message}
            {...register('contract')}
          >
            {contractOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Input
            label="Experiência profissional"
            error={errors.experience?.message}
            {...register('experience')}
            placeholder="Ex.: 2 anos em atendimento"
          />
        </div>

        <div className="mt-4">
          <Textarea
            label="Mensagem"
            error={errors.message?.message}
            {...register('message')}
            rows={4}
            placeholder="Conte um pouco sobre você..."
          />
        </div>

        <div className="mt-4">
          <label className="text-muted-foreground mb-1 flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="text-primary focus:ring-primary h-4 w-4 rounded"
              {...register('lgpd')}
            />
            Autorizo o tratamento dos meus dados pessoais para esta candidatura.
          </label>
          {errors.lgpd && (
            <p className="text-destructive mt-1 text-sm">
              {errors.lgpd.message}
            </p>
          )}
        </div>

        <p className="text-muted-foreground mt-4 text-xs leading-relaxed">
          A candidatura é concluída no WhatsApp, onde você também pode anexar o
          currículo. Para participar de outras seleções,{' '}
          <Link
            to="/trabalhe-conosco"
            className="text-primary font-semibold underline"
          >
            cadastre seu currículo no banco de talentos
          </Link>
          .
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            <MessageCircle className="mr-2 h-4 w-4" />
            Continuar no WhatsApp
          </Button>

          <div className="text-muted-foreground flex flex-col gap-1 text-xs">
            <span className="flex items-center gap-2">
              <Mail className="h-3.5 w-3.5" />
              {COMPANY.email}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5" />
              Segunda a sexta: 08h às 18h
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" />
              {COMPANY.address.city} - SP
            </span>
          </div>
        </div>
      </Card>
    </form>
  );
}
