import { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Shield, Truck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { PartnerSupplierCard } from '@/components/sections/PartnerSupplierCard';
import { ErrorState } from '@/components/fallback/ErrorState';
import { SubmissionUnavailableNotice } from '@/components/forms/SubmissionUnavailableNotice';
import { usePublicSuppliersAsSupplierVisuals } from '@/hooks/usePublicSuppliers';
import { COMPANY } from '@/config';

const supplierSchema = z.object({
  company: z.string().min(2, 'Nome da empresa é obrigatório'),
  cnpj: z.string().min(14, 'CNPJ deve ter pelo menos 14 caracteres'),
  products: z.string().min(2, 'Produtos são obrigatórios'),
  representative: z.string().min(2, 'Nome do representante é obrigatório'),
  phone: z.string().min(10, 'Telefone deve ter pelo menos 10 caracteres'),
  email: z.string().email('E-mail inválido'),
});

type SupplierFormData = z.infer<typeof supplierSchema>;

export default function Fornecedores() {
  const [submitted, setSubmitted] = useState(false);
  const { suppliers, isLoading, error, refetch } =
    usePublicSuppliersAsSupplierVisuals();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormData>({
    resolver: zodResolver(supplierSchema),
  });

  const onSubmit = async (data: SupplierFormData): Promise<void> => {
    // Sem backend autorizado para leads de fornecedores: a versão anterior gravava
    // em `localStorage` (mockSubmitSupplier) e exibia "Cadastro Enviado!". Agora o
    // visitante recebe um estado explícito de não envio, com WhatsApp/e-mail reais.
    // `data` segue tipado e sanitizável para quando o endpoint for contratado.
    void data;
    setSubmitted(true);
    reset();
  };

  if (submitted) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <SubmissionUnavailableNotice
            contexto="Seu cadastro de fornecedor"
            onRetry={() => setSubmitted(false)}
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <SEO
        title={`Fornecedores — ${COMPANY.name}`}
        description={`Conheça os fornecedores da ${COMPANY.name} e cadastre sua empresa para participar do nosso processo de seleção.`}
        keywords={[
          'fornecedores',
          COMPANY.name,
          'cadastro',
          'parceria',
          'fornecimento',
          'RH',
          'terceirização',
          'facilities',
        ]}
        type="Organization"
      />
      {/* Vitrine de fornecedores (DB-first + MOCK fallback) */}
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
              <Truck className="h-4 w-4" />
              <span>Fornecedores</span>
            </motion.div>
            <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-5xl">
              Fornecedores que sustentam nossa operação
            </h1>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
              Conheça as empresas que mantêm relacionamento de fornecimento com
              a J&S Empregos e contribuem para a qualidade dos nossos serviços.
            </p>
          </motion.div>

          {error && !isLoading ? (
            <div className="mt-10">
              <ErrorState onRetry={refetch} />
            </div>
          ) : (
            <>
              {isLoading && suppliers.length === 0 ? (
                <div className="text-muted-foreground mt-10 text-center text-sm">
                  Carregando fornecedores...
                </div>
              ) : suppliers.length === 0 ? (
                <div className="text-muted-foreground mt-10 text-center text-sm">
                  Nenhum fornecedor público disponível no momento.
                </div>
              ) : (
                <>
                  <div className="3xl:grid-cols-5 mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {suppliers.map((supplier, index) => (
                      <PartnerSupplierCard
                        key={supplier.id}
                        id={supplier.id}
                        name={supplier.name}
                        logo={supplier.logo}
                        image={supplier.image}
                        website={supplier.website}
                        description={supplier.description}
                        industry={supplier.industry}
                        socials={supplier.socials}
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
                  Cadastro de Fornecedores
                </div>
                <h2 className="text-foreground text-3xl font-bold sm:text-4xl">
                  Seja um Fornecedor
                </h2>
                <p className="text-muted-foreground mt-4">
                  Cadastre sua empresa para participar do nosso processo de
                  seleção de fornecedores.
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
                      label="Produtos / Serviços *"
                      placeholder="Ex: Equipamentos de segurança, produtos de limpeza..."
                      error={errors.products?.message}
                      {...register('products')}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Input
                      label="Representante *"
                      placeholder="Nome do representante comercial"
                      error={errors.representative?.message}
                      {...register('representative')}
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
                      placeholder="contato@fornecedor.com.br"
                      error={errors.email?.message}
                      {...register('email')}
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
                    {isSubmitting ? 'Validando...' : 'Continuar cadastro'}
                  </Button>
                  <p className="text-muted-foreground mt-3 text-xs">
                    O envio online de cadastro de fornecedor ainda não está
                    disponível. Ao continuar, mostraremos os canais oficiais
                    para contato.
                  </p>
                </div>
              </motion.form>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
