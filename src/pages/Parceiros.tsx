import { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Shield, Handshake } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { PartnerSupplierCard } from '@/components/sections/PartnerSupplierCard';
import { ErrorState } from '@/components/fallback/ErrorState';
import { SubmissionPreparedNotice } from '@/components/forms/SubmissionPreparedNotice';
import { usePublicPartnersAsPartnerVisuals } from '@/hooks/usePublicPartners';
import {
  COMPANY,
  WHATSAPP_MESSAGES,
  getWhatsAppMessage,
  getWhatsAppUrl,
} from '@/config';

const partnerSchema = z.object({
  company: z.string().min(2, 'Nome da empresa é obrigatório'),
  cnpj: z.string().min(14, 'CNPJ deve ter pelo menos 14 caracteres'),
  responsible: z.string().min(2, 'Nome do responsável é obrigatório'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 caracteres'),
  email: z.string().email('E-mail inválido'),
  area: z.string().min(2, 'Área de atuação é obrigatória'),
  city: z.string().min(2, 'Cidade é obrigatória'),
  state: z.string().min(2, 'Estado é obrigatório'),
  documentation: z.string().min(2, 'Selecione a documentação'),
});

type PartnerFormData = z.infer<typeof partnerSchema>;

export default function Parceiros() {
  const [submitted, setSubmitted] = useState(false);
  const { partners, isLoading, error, refetch } =
    usePublicPartnersAsPartnerVisuals();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PartnerFormData>({
    resolver: zodResolver(partnerSchema),
  });

  const onSubmit = async (data: PartnerFormData): Promise<void> => {
    // Não existe endpoint público autorizado para persistir uma parceria.
    // O caminho operacional existente é uma conversa iniciada pelo visitante.
    // A mensagem é preparada, mas a interface não afirma que houve cadastro
    // nem recebimento antes do envio dentro do WhatsApp.
    const details = getWhatsAppMessage({
      Empresa: data.company,
      CNPJ: data.cnpj,
      Responsável: data.responsible,
      Telefone: data.phone,
      'E-mail': data.email,
      'Área de atuação': data.area,
      Localidade: `${data.city}/${data.state}`,
      Documentação: data.documentation,
    });
    window.open(
      getWhatsAppUrl(
        COMPANY.whatsapp,
        `${WHATSAPP_MESSAGES.partners}\n\n${details}`,
      ),
      '_blank',
      'noopener,noreferrer',
    );
    setSubmitted(true);
    reset();
  };

  if (submitted) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <SubmissionPreparedNotice
            contexto="sua solicitação de parceria"
            onRetry={() => setSubmitted(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <SEO
        title={`Parceiros — ${COMPANY.name}`}
        description={`Veja as empresas parceiras da ${COMPANY.name} e cadastre-se para fazer parte da nossa rede de alianças estratégicas.`}
        keywords={[
          'parceiros',
          COMPANY.name,
          'parceria',
          'negócios',
          'RH',
          'terceirização',
          'facilities',
        ]}
        type="Organization"
      />
      {/* Vitrine de parceiros (DB-first, sem catálogo de demonstração) */}
      <Section className="pt-20 md:pt-28">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="bg-primary/10 text-primary mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
            >
              <Handshake className="h-4 w-4" />
              <span>Parceiros</span>
            </motion.div>
            <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-5xl">
              Empresas que caminham com a gente
            </h1>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
              Conheça as empresas que mantêm relacionamento de parceria com a
              J&S Empregos e fazem parte da nossa rede estratégica.
            </p>
          </motion.div>

          {error && !isLoading ? (
            <div className="mt-10">
              <ErrorState onRetry={refetch} />
            </div>
          ) : (
            <>
              {isLoading && partners.length === 0 ? (
                <div className="text-muted-foreground mt-10 text-center text-sm">
                  Carregando parceiros...
                </div>
              ) : partners.length === 0 ? (
                <div className="mt-12 text-center">
                  <div className="card-base card-border-refined mx-auto max-w-2xl rounded-3xl p-10">
                    <Handshake className="text-primary mx-auto h-12 w-12" />
                    <h3 className="text-foreground mt-4 text-xl font-bold">
                      Nossa rede de parceiros está em formação
                    </h3>
                    <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm leading-relaxed">
                      A J&S Empregos LTDA ainda não publica alianças estratégicas
                      nesta vitrine. Empresas com parceria autorizada serão
                      listadas aqui quando divulgadas pela operação.
                    </p>
                    <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-xs leading-relaxed">
                      Empresas listadas em /empresas não são automaticamente
                      parceiras — cada parceria é um relacionamento específico,
                      com autorização de divulgação e status ativo.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="3xl:grid-cols-5 mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {partners.map((partner, index) => (
                      <PartnerSupplierCard
                        key={partner.id}
                        id={partner.id}
                        name={partner.name}
                        logo={partner.logo}
                        image={partner.image}
                        website={partner.website}
                        description={partner.description}
                        industry={partner.industry}
                        socials={partner.socials}
                        index={index}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
              >
                <div className="bg-primary/10 text-primary mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
                  <Shield className="h-4 w-4" />
                  Ser Parceiro
                </div>
                <h2 className="text-foreground text-3xl font-bold sm:text-4xl">
                  Cadastro de Parceiros
                </h2>
                <p className="text-muted-foreground mt-4">
                  Empresas interessadas em recrutamento, seleção e alianças
                  comerciais podem se cadastrar para avaliar oportunidades de
                  parceria.
                </p>
              </motion.div>
            </div>

            <div className="lg:col-span-3">
              <motion.form
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                onSubmit={handleSubmit(onSubmit)}
                className="card-base rounded-2xl p-8"
              >
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <Input
                      label="Empresa *"
                      placeholder="Nome da empresa"
                      error={errors.company?.message}
                      {...register('company')}
                    />
                  </div>
                  <div>
                    <Input
                      label="CNPJ *"
                      placeholder="00.000.000/0001-00"
                      error={errors.cnpj?.message}
                      {...register('cnpj')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Responsável *"
                      placeholder="Nome do responsável"
                      error={errors.responsible?.message}
                      {...register('responsible')}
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
                  <div>
                    <Input
                      label="E-mail *"
                      type="email"
                      placeholder="contato@empresa.com.br"
                      error={errors.email?.message}
                      {...register('email')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Área de Atuação *"
                      placeholder="Ex: Segurança, Portaria, Limpeza..."
                      error={errors.area?.message}
                      {...register('area')}
                    />
                  </div>
                  <div>
                    <Input
                      label="Cidade *"
                      placeholder="São Paulo"
                      error={errors.city?.message}
                      {...register('city')}
                    />
                  </div>
                  <div>
                    <Input
                      label="Estado *"
                      placeholder="SP"
                      error={errors.state?.message}
                      {...register('state')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      label="Documentação *"
                      error={errors.documentation?.message}
                      {...register('documentation')}
                    >
                      <option value="">Selecione</option>
                      <option value="contrato-social">Contrato Social</option>
                      <option value="certidoes">Certidões Negativas</option>
                      <option value="ambas">Contrato Social + Certidões</option>
                    </Select>
                    {errors.documentation && (
                      <p className="text-destructive mt-1 text-sm">
                        {errors.documentation.message}
                      </p>
                    )}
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
                    Enviar Cadastro e Abrir WhatsApp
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
