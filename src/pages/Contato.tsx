import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { SafeImage } from '@/components/ui/SafeImage';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { SubmissionPreparedNotice } from '@/components/forms/SubmissionPreparedNotice';
import { COMPANY, CONTACTS, IMAGES, getWhatsAppUrl } from '@/config';
import {
  contactChannelsRepository,
  type PublicContactChannel,
} from '@/repositories/contact-channels.repository';
import {
  sanitizeName,
  sanitizeText,
  sanitizeEmail,
  sanitizePhone,
  sanitizeTextarea,
} from '@/utils/sanitize';

const contactSchema = z.object({
  name: z.string().min(2, 'Nome é obrigatório'),
  company: z.string().min(2, 'Empresa é obrigatória'),
  email: z.string().email('E-mail inválido'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 caracteres'),
  subject: z.string().min(2, 'Assunto é obrigatório'),
  message: z.string().min(10, 'Mensagem deve ter pelo menos 10 caracteres'),
});

type ContactFormData = z.infer<typeof contactSchema>;

export default function Contato() {
  const [prepared, setPrepared] = useState(false);
  const [contactChannels, setContactChannels] = useState<
    PublicContactChannel[]
  >([]);
  const [contactChannelsError, setContactChannelsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void contactChannelsRepository
      .listPublic()
      .then((channels) => {
        if (!cancelled) setContactChannels(channels);
      })
      .catch(() => {
        if (!cancelled) setContactChannelsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (data: ContactFormData): Promise<void> => {
    // Este formulário NÃO possui backend autorizado: não há RPC/Edge Function
    // pública para mensagens de contato, e expor tabela interna via `anon`
    // quebraria o isolamento. Antes da correção, o envio gravava em
    // `localStorage` e a página dizia "Mensagem Enviada!" — confirmação falsa.
    //
    // Agora o botão cumpre o que promete ("Enviar e Abrir WhatsApp"): monta a
    // mensagem com os dados já validados/sanitizados e abre a conversa. A tela
    // seguinte diz "Mensagem preparada" — o envio só existe depois que o
    // visitante aperta "enviar" no aplicativo.
    const mensagem = [
      `Olá! Vim pelo site da ${COMPANY.tradingName} e quero falar sobre ${sanitizeText(data.subject)}.`,
      '',
      `Nome: ${sanitizeName(data.name)}`,
      `Empresa: ${sanitizeText(data.company)}`,
      `E-mail: ${sanitizeEmail(data.email)}`,
      `Telefone: ${sanitizePhone(data.phone)}`,
      `Assunto: ${sanitizeText(data.subject)}`,
      '',
      sanitizeTextarea(data.message),
    ].join('\n');

    window.open(
      getWhatsAppUrl(COMPANY.whatsapp, mensagem),
      '_blank',
      'noopener,noreferrer',
    );

    setPrepared(true);
    reset();
  };

  if (prepared) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <SubmissionPreparedNotice
            contexto="sua mensagem de contato"
            onRetry={() => setPrepared(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <SEO
        title={`Contato — ${COMPANY.name}`}
        description={`Entre em contato com a ${COMPANY.name}. Telefone, WhatsApp, e-mail e endereço.`}
        keywords={[
          'contato',
          'telefone',
          'whatsapp',
          'e-mail',
          'endereço',
          COMPANY.name,
          'RH',
          'terceirização',
          'facilities',
        ]}
        type="WebSite"
      />
      <Section>
        <Container>
          <div className="jse-public-hero jse-public-hero-band mb-12 text-center">
            <h1 className="text-foreground text-3xl font-bold sm:text-4xl">
              Contato
            </h1>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
              Entre em contato conosco. Estamos prontos para atendê-lo.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-5">
            <div className="space-y-6 lg:col-span-2">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="relative overflow-hidden rounded-2xl"
              >
                <SafeImage
                  src={IMAGES.hero.contato.src}
                  fallbackSrc={IMAGES.hero.contato.fallback}
                  alt={`Contato ${COMPANY.tradingName}`}
                  className="h-full w-full object-cover opacity-70"
                />
                <div className="from-background/80 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                className="card-base rounded-2xl p-6"
              >
                <h3 className="text-foreground mb-4 text-lg font-semibold">
                  Informações de Contato
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="text-primary mt-1 h-5 w-5 flex-shrink-0" />
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        Endereço
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {COMPANY.address.street}, {COMPANY.address.number} —{' '}
                        {COMPANY.address.neighborhood}, {COMPANY.address.city} —{' '}
                        {COMPANY.address.state}, {COMPANY.address.zip}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="text-primary h-5 w-5 flex-shrink-0" />
                    <a
                      href={`tel:${COMPANY.phone}`}
                      className="text-muted-foreground hover:text-primary text-sm transition-colors"
                    >
                      {COMPANY.phone}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="text-primary h-5 w-5 flex-shrink-0" />
                    <a
                      href={`mailto:${COMPANY.email}`}
                      className="text-muted-foreground hover:text-primary text-sm transition-colors"
                    >
                      {COMPANY.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="text-primary h-5 w-5 flex-shrink-0" />
                    <p className="text-muted-foreground text-sm">
                      {CONTACTS.businessHours.weekday}
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="bg-muted shadow-premium rounded-2xl p-6"
              >
                <h3 className="text-foreground mb-4 text-lg font-semibold">
                  Horário de Atendimento
                </h3>
                <div className="text-muted-foreground space-y-2 text-sm">
                  <p>Segunda a sexta: 08h às 18h</p>
                  <p>Sábados: Fechado</p>
                  <p>Domingos e feriados: Fechado</p>
                </div>
              </motion.div>

              {contactChannels.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="card-base rounded-2xl p-6"
                  aria-labelledby="official-contact-channels-title"
                >
                  <h3
                    id="official-contact-channels-title"
                    className="text-foreground mb-4 text-lg font-semibold"
                  >
                    Canais oficiais
                  </h3>
                  <ul className="space-y-3">
                    {contactChannels.map((channel) => (
                      <li
                        key={channel.address}
                        className="flex items-start gap-3"
                      >
                        <Mail
                          className="text-primary mt-0.5 h-4 w-4 flex-shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <a
                            href={`mailto:${channel.address}`}
                            className="text-foreground hover:text-primary text-sm font-medium break-all transition-colors"
                          >
                            {channel.address}
                          </a>
                          <p className="text-muted-foreground text-xs">
                            {channel.purpose}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
              {contactChannelsError && (
                <p className="text-muted-foreground text-xs" role="status">
                  O diretório de canais oficiais está temporariamente
                  indisponível.
                </p>
              )}
            </div>

            <div className="lg:col-span-3">
              <motion.form
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                onSubmit={handleSubmit(onSubmit)}
                className="card-base rounded-2xl p-8"
              >
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <Input
                      label="Seu Nome *"
                      placeholder="João Silva"
                      error={errors.name?.message}
                      {...register('name')}
                    />
                  </div>
                  <div>
                    <Input
                      label="Empresa *"
                      placeholder="ABC Empresas Ltda"
                      error={errors.company?.message}
                      {...register('company')}
                    />
                  </div>
                  <div>
                    <Input
                      label="E-mail *"
                      type="email"
                      placeholder="seu@email.com"
                      error={errors.email?.message}
                      {...register('email')}
                    />
                  </div>
                  <div>
                    <Input
                      label="Telefone *"
                      placeholder="(11) 99999-9999"
                      error={errors.phone?.message}
                      {...register('phone')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Assunto *"
                      placeholder="Assunto da mensagem"
                      error={errors.subject?.message}
                      {...register('subject')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Textarea
                      label="Mensagem *"
                      placeholder="Como podemos ajudá-lo?"
                      rows={5}
                      error={errors.message?.message}
                      {...register('message')}
                    />
                  </div>
                </div>

                <div className="mt-8">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    loading={isSubmitting}
                    disabled={isSubmitting}
                    leftIcon={<Phone className="h-5 w-5" />}
                  >
                    Enviar e Abrir WhatsApp
                  </Button>
                </div>
              </motion.form>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
