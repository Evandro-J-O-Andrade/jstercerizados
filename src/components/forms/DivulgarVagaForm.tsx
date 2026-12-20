import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FormField } from '@/components/ui/FormField';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormAlert } from '@/components/ui/FormAlert';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SubmissionPreparedNotice } from '@/components/forms/SubmissionPreparedNotice';
import { COMPANY, getWhatsAppUrl, WHATSAPP_MESSAGES } from '@/config';
import type { JobCreatePayload } from '@/types/common';
import { normalizeError } from '@/lib/error-normalizer';
import {
  sanitizeText,
  sanitizeName,
  sanitizeEmail,
  sanitizePhone,
  sanitizeTextarea,
} from '@/utils/sanitize';

const contractTypeOptions = [
  { value: '', label: 'Selecione o tipo de contratação' },
  { value: 'CLT', label: 'CLT' },
  { value: 'TEMPORARIO', label: 'Temporário' },
  { value: 'EFETIVO', label: 'Efetivo' },
  { value: 'FREELANCE', label: 'Freelance' },
  { value: 'ESTAGIO', label: 'Estágio' },
  { value: 'AUTONOMO', label: 'Autônomo' },
];

const workModeOptions = [
  { value: '', label: 'Selecione a modalidade' },
  { value: 'PRESENCIAL', label: 'Presencial' },
  { value: 'HIBRIDO', label: 'Híbrido' },
  { value: 'REMOTO', label: 'Remoto' },
];

const salaryTypeOptions = [
  { value: '', label: 'Selecione o tipo de salário' },
  { value: 'MENSAL', label: 'Mensal' },
  { value: 'HORA', label: 'Por hora' },
  { value: 'DIARIA', label: 'Diária' },
  { value: 'NEGOCIAVEL', label: 'A combinar' },
];

const jobSchema = z.object({
  companyName: z.string().min(2, 'Nome da empresa é obrigatório'),
  cnpj: z.string().optional(),
  contactName: z.string().min(2, 'Nome do responsável é obrigatório'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 caracteres'),
  whatsapp: z.string().optional(),
  title: z.string().min(2, 'Cargo é obrigatório'),
  quantity: z.coerce.number().min(1, 'Quantidade deve ser maior que zero'),
  contractType: z.string().min(1, 'Tipo de contratação é obrigatório'),
  city: z.string().min(2, 'Cidade é obrigatória'),
  state: z.string().length(2, 'Estado deve ter 2 caracteres (ex: SP)'),
  workMode: z.string().min(1, 'Modalidade de trabalho é obrigatória'),
  salaryMin: z.coerce.number().optional(),
  salaryMax: z.coerce.number().optional(),
  salaryType: z.string().min(1, 'Tipo de salário é obrigatório'),
  description: z
    .string()
    .min(10, 'Descrição deve ter pelo menos 10 caracteres'),
  requirements: z.string().optional(),
  benefits: z.string().optional(),
  education: z.string().optional(),
  consentLgpd: z.boolean().refine((val) => val === true, {
    message: 'Você precisa aceitar a Política de Privacidade',
  }),
});

type JobFormData = z.infer<typeof jobSchema>;

export default function DivulgarVagaForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitPrepared, setSubmitPrepared] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.input<typeof jobSchema>, unknown, JobFormData>({
    resolver: zodResolver(jobSchema),
  });

  const onSubmit = async (data: JobFormData): Promise<void> => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Sem endpoint/RPC autorizado para solicitação pública de vaga no fluxo atual:
      // não gravamos nem publicamos automaticamente. Preparamos a mensagem no
      // WhatsApp com os dados validados/sanitizados; o envio só ocorre quando o
      // visitante confirmar no aplicativo (estado honesto: "mensagem preparada").
      const payload: JobCreatePayload = {
        company: {
          name: sanitizeText(data.companyName),
          cnpj: data.cnpj ? sanitizeText(data.cnpj) : undefined,
          contactName: sanitizeName(data.contactName),
          email: sanitizeEmail(data.email),
          phone: sanitizePhone(data.phone),
          whatsapp: data.whatsapp ? sanitizePhone(data.whatsapp) : undefined,
        },
        job: {
          title: sanitizeText(data.title),
          quantity: data.quantity,
          city: sanitizeText(data.city),
          state: data.state.toUpperCase(),
          contractType: data.contractType,
          salary:
            data.salaryMin || data.salaryMax
              ? `${data.salaryMin ? `R$ ${data.salaryMin.toLocaleString('pt-BR')}` : ''}${data.salaryMin && data.salaryMax ? ' a ' : ''}${data.salaryMax ? `R$ ${data.salaryMax.toLocaleString('pt-BR')}` : ''} (${data.salaryType})`
              : `A combinar (${data.salaryType})`,
          benefits: data.benefits ? sanitizeTextarea(data.benefits) : undefined,
          schedule: data.workMode,
          description: sanitizeTextarea(data.description),
          requirements: data.requirements
            ? sanitizeTextarea(data.requirements)
            : undefined,
          education: data.education ? sanitizeText(data.education) : undefined,
        },
        source: 'website',
        consentLgpd: data.consentLgpd,
      };

      const message = `${WHATSAPP_MESSAGES.comercial}

Solicitação de divulgação de vaga (site ${COMPANY.name})

📋 *Vaga:* ${payload.job.title}
🏢 *Empresa:* ${payload.company.name}
👤 *Responsável:* ${payload.company.contactName}
📧 *E-mail:* ${payload.company.email}
📞 *Telefone:* ${payload.company.phone}
📍 *Local:* ${payload.job.city}/${payload.job.state}
💼 *Tipo:* ${payload.job.contractType}
🏠 *Modalidade:* ${payload.job.schedule}
💰 *Salário:* ${payload.job.salary}
👥 *Vagas:* ${payload.job.quantity}

📝 *Descrição:* ${payload.job.description}
${payload.job.requirements ? `\n✅ *Requisitos:* ${payload.job.requirements}` : ''}
${payload.job.benefits ? `\n🎁 *Benefícios:* ${payload.job.benefits}` : ''}
${payload.job.education ? `\n🎓 *Escolaridade:* ${payload.job.education}` : ''}

A vaga não é publicada automaticamente; envio esta solicitação para análise da equipe.`;

      window.open(
        getWhatsAppUrl(COMPANY.whatsapp, message),
        '_blank',
        'noopener,noreferrer',
      );

      setSubmitPrepared(true);
      reset();
    } catch (err) {
      setSubmitError(normalizeError(err).userMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitPrepared) {
    return (
      <Section className="pt-20 md:pt-28">
        <Container>
          <div className="mx-auto max-w-2xl">
            <SubmissionPreparedNotice
              contexto="sua solicitação de divulgação de vaga"
              onRetry={() => setSubmitPrepared(false)}
            />
            <p className="text-muted-foreground mt-4 text-center text-sm">
              A vaga não é publicada automaticamente. Após o envio no WhatsApp,
              nossa equipe analisa a solicitação e orienta os próximos passos de
              divulgação.
            </p>
          </div>
        </Container>
      </Section>
    );
  }

  return (
    <Section className="pt-20 md:pt-28">
      <Container>
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <div className="bg-primary/10 text-primary mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
                <BriefcaseBusiness className="h-4 w-4" />
                Para empresas
              </div>
              <h1 className="text-foreground text-3xl font-bold sm:text-4xl">
                Divulgue sua vaga com a J&amp;S Empregos
              </h1>
              <p className="text-muted-foreground mt-4">
                Envie os dados da empresa e da oportunidade para nossa equipe
                analisar. A solicitação é preparada no WhatsApp — nada é
                publicado automaticamente antes da revisão.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  'Análise da solicitação pela equipe J&S',
                  'Orientação sobre divulgação e perfil da vaga',
                  'Contato direto pelo canal oficial informado',
                  'Tratamento dos dados conforme a Política de Privacidade',
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <CheckCircle2 className="text-primary h-5 w-5 flex-shrink-0" />
                    <span className="text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>

              <div className="border-border bg-surface-alt mt-8 rounded-2xl border p-5">
                <h2 className="text-foreground flex items-center gap-2 text-sm font-semibold">
                  <ClipboardCheck className="text-primary h-4 w-4" />
                  Como funciona
                </h2>
                <ol className="text-muted-foreground mt-3 space-y-2 text-sm">
                  <li>1. Preencha os dados da empresa e da vaga.</li>
                  <li>
                    2. Revise as informações e confirme o consentimento LGPD.
                  </li>
                  <li>3. Abra o WhatsApp com a mensagem preparada e envie.</li>
                  <li>
                    4. Aguarde o retorno da equipe para análise e próximos
                    passos.
                  </li>
                </ol>
              </div>
            </motion.div>
          </div>

          <div className="lg:col-span-3">
            <motion.form
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              onSubmit={handleSubmit(onSubmit)}
            >
              <Card
                variant="default"
                className="shadow-premium rounded-2xl p-6 sm:p-8"
              >
                {submitError && (
                  <div className="mb-6">
                    <FormAlert variant="error" description={submitError} />
                  </div>
                )}

                <div className="mb-6">
                  <h2 className="text-foreground text-lg font-semibold">
                    Dados da empresa
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Informações de contato e identificação da empresa.
                  </p>
                </div>

                <div className="space-y-5">
                  <FormField
                    label="Nome da empresa *"
                    error={errors.companyName?.message}
                  >
                    <Input
                      placeholder="J&T Logística Ltda"
                      {...register('companyName')}
                    />
                  </FormField>

                  <FormField
                    label="CNPJ"
                    error={errors.cnpj?.message}
                    helperText="Opcional"
                  >
                    <Input
                      placeholder="00.000.000/0001-00"
                      {...register('cnpj')}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      label="Responsável *"
                      error={errors.contactName?.message}
                    >
                      <Input
                        placeholder="João Silva"
                        {...register('contactName')}
                      />
                    </FormField>
                    <FormField label="E-mail *" error={errors.email?.message}>
                      <Input
                        type="email"
                        placeholder="contato@empresa.com.br"
                        {...register('email')}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField label="Telefone *" error={errors.phone?.message}>
                      <Input
                        placeholder="(11) 99999-9999"
                        {...register('phone')}
                      />
                    </FormField>
                    <FormField
                      label="WhatsApp"
                      error={errors.whatsapp?.message}
                      helperText="Opcional"
                    >
                      <Input
                        placeholder="(11) 99999-9999"
                        {...register('whatsapp')}
                      />
                    </FormField>
                  </div>
                </div>

                <div className="mt-8 mb-6">
                  <h2 className="text-foreground text-lg font-semibold">
                    Dados da vaga
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Descreva a posição e os requisitos.
                  </p>
                </div>

                <div className="space-y-5">
                  <FormField label="Cargo *" error={errors.title?.message}>
                    <Input
                      placeholder="Auxiliar de Limpeza"
                      {...register('title')}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      label="Quantidade *"
                      error={errors.quantity?.message}
                    >
                      <Input type="number" min={1} {...register('quantity')} />
                    </FormField>
                    <FormField
                      label="Tipo de contratação *"
                      error={errors.contractType?.message}
                    >
                      <Select {...register('contractType')}>
                        {contractTypeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField label="Cidade *" error={errors.city?.message}>
                      <Input placeholder="São Paulo" {...register('city')} />
                    </FormField>
                    <FormField
                      label="Estado (sigla) *"
                      error={errors.state?.message}
                    >
                      <Input
                        placeholder="SP"
                        maxLength={2}
                        {...register('state', { valueAsNumber: false })}
                      />
                    </FormField>
                  </div>

                  <FormField
                    label="Modalidade de trabalho *"
                    error={errors.workMode?.message}
                  >
                    <Select {...register('workMode')}>
                      {workModeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <FormField
                      label="Salário mínimo"
                      error={errors.salaryMin?.message}
                      helperText="Opcional"
                    >
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="2000"
                        {...register('salaryMin', { valueAsNumber: true })}
                      />
                    </FormField>
                    <FormField
                      label="Salário máximo"
                      error={errors.salaryMax?.message}
                      helperText="Opcional"
                    >
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="3000"
                        {...register('salaryMax', { valueAsNumber: true })}
                      />
                    </FormField>
                  </div>

                  <FormField
                    label="Tipo de salário *"
                    error={errors.salaryType?.message}
                  >
                    <Select {...register('salaryType')}>
                      {salaryTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField
                    label="Descrição da vaga *"
                    error={errors.description?.message}
                  >
                    <Textarea
                      rows={4}
                      placeholder="Descreva as atividades, responsabilidades e o dia a dia da função..."
                      {...register('description')}
                    />
                  </FormField>

                  <FormField
                    label="Requisitos"
                    error={errors.requirements?.message}
                    helperText="Opcional"
                  >
                    <Textarea
                      rows={3}
                      placeholder="Ex.: Experiência prévia, certificações, conhecimentos específicos..."
                      {...register('requirements')}
                    />
                  </FormField>

                  <FormField
                    label="Benefícios"
                    error={errors.benefits?.message}
                    helperText="Opcional"
                  >
                    <Textarea
                      rows={3}
                      placeholder="Ex.: Vale-transporte, vale-refeição, plano de saúde..."
                      {...register('benefits')}
                    />
                  </FormField>

                  <FormField
                    label="Escolaridade"
                    error={errors.education?.message}
                    helperText="Opcional"
                  >
                    <Input
                      placeholder="Ensino Médio completo"
                      {...register('education')}
                    />
                  </FormField>

                  <div className="border-border bg-surface-alt rounded-xl border p-4">
                    <label className="text-foreground flex items-start gap-3 text-sm font-medium">
                      <input
                        type="checkbox"
                        className="border-input text-primary focus:ring-primary mt-0.5 h-4 w-4 rounded"
                        {...register('consentLgpd')}
                      />
                      <span>
                        Li e aceito a Política de Privacidade e autorizo o
                        tratamento dos dados pessoais para fins de recrutamento
                        e seleção.
                      </span>
                    </label>
                    {errors.consentLgpd && (
                      <p
                        className="text-destructive mt-1.5 text-sm"
                        role="alert"
                      >
                        {errors.consentLgpd.message}
                      </p>
                    )}
                  </div>

                  <p className="text-muted-foreground text-xs">
                    Ao continuar, abriremos o WhatsApp com a solicitação
                    preenchida. A vaga só será considerada após envio da
                    mensagem e análise da equipe — não há publicação automática.
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={isSubmitting}
                    leftIcon={<MessageCircle className="h-5 w-5" />}
                  >
                    Preparar solicitação no WhatsApp
                  </Button>
                </div>
              </Card>
            </motion.form>
          </div>
        </div>
      </Container>
    </Section>
  );
}
