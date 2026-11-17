import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, Shield } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { COMPANY } from '@/config';

const SECTIONS = [
  { id: 'controlador', label: '1. Controlador de dados' },
  { id: 'dados', label: '2. Dados coletados' },
  { id: 'finalidades', label: '3. Finalidades do tratamento' },
  { id: 'seguranca', label: '4. Armazenamento e segurança' },
  { id: 'compartilhamento', label: '5. Compartilhamento de dados' },
  { id: 'cookies', label: '6. Cookies e tecnologias semelhantes' },
  { id: 'direitos', label: '7. Direitos do titular' },
  { id: 'retencao', label: '8. Retenção de dados' },
  { id: 'contato', label: '9. Canal de contato' },
  { id: 'alteracoes', label: '10. Alterações nesta política' },
] as const;

export default function Privacidade() {
  return (
    <div className="min-h-screen">
      <SEO
        title={`Política de Privacidade — ${COMPANY.name}`}
        description={`Política de privacidade e tratamento de dados pessoais da ${COMPANY.name}, com informações sobre coleta, uso e direitos do titular (LGPD).`}
        keywords={[
          'política de privacidade',
          'LGPD',
          'dados pessoais',
          'proteção de dados',
          COMPANY.name,
        ]}
        type="WebSite"
      />
      <Section className="pt-24 md:pt-32">
        <Container>
          <div className="mx-auto max-w-5xl">
            <motion.header
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-10"
            >
              <div className="bg-primary/10 text-primary mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
                <Shield className="h-4 w-4" aria-hidden="true" />
                Privacidade e proteção de dados
              </div>
              <h1 className="text-foreground text-3xl font-bold sm:text-4xl">
                Política de Privacidade
              </h1>
              <p className="text-muted-foreground mt-4 max-w-3xl">
                Informações sobre como a {COMPANY.name} trata dados pessoais em
                seus canais e formulários, em conformidade com a Lei nº
                13.709/2018 (LGPD).
              </p>
              <dl className="text-muted-foreground mt-4 space-y-1 text-sm">
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-foreground font-medium">Status:</dt>
                  <dd>Versão para publicação sujeita à validação jurídica.</dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-foreground font-medium">
                    Última revisão:
                  </dt>
                  <dd>A definir após aprovação jurídica.</dd>
                </div>
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-foreground font-medium">Controladora:</dt>
                  <dd>{COMPANY.name}</dd>
                </div>
              </dl>
            </motion.header>

            <div className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
              <nav
                aria-label="Índice da política de privacidade"
                className="lg:sticky lg:top-24"
              >
                <div className="border-border bg-surface-alt rounded-2xl border p-5">
                  <p className="text-foreground text-sm font-semibold">
                    Nesta página
                  </p>
                  <ol className="text-muted-foreground mt-3 space-y-2 text-sm">
                    {SECTIONS.map((s) => (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          className="hover:text-foreground focus-visible:text-foreground underline-offset-4 hover:underline"
                        >
                          {s.label}
                        </a>
                      </li>
                    ))}
                  </ol>
                  <div className="border-border mt-4 space-y-2 border-t pt-4 text-sm">
                    <Link
                      to="/termos"
                      className="text-primary block font-medium hover:underline"
                    >
                      Ver Termos de Uso
                    </Link>
                    <Link
                      to="/contato"
                      className="text-primary block font-medium hover:underline"
                    >
                      Falar com a J&amp;S
                    </Link>
                  </div>
                </div>
              </nav>

              <motion.article
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.05 }}
                className="text-muted-foreground min-w-0 space-y-8 text-sm leading-relaxed sm:text-base"
              >
                <section id="controlador" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    1. Controlador de dados
                  </h2>
                  <p className="mt-3">
                    A {COMPANY.name} é a controladora dos dados pessoais
                    tratados por meio deste site e dos canais associados, nos
                    termos da Lei nº 13.709/2018 (LGPD).
                  </p>
                </section>

                <section id="dados" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    2. Dados coletados
                  </h2>
                  <p className="mt-3">
                    Podemos coletar dados fornecidos diretamente por você nos
                    formulários e canais de contato do site, conforme o uso:
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    <li>
                      dados de identificação e contato (nome, e-mail, telefone,
                      cidade/estado e, quando aplicável, CPF ou dados da
                      empresa);
                    </li>
                    <li>
                      dados de candidatura (currículo, experiências, cursos,
                      área de interesse e disponibilidade);
                    </li>
                    <li>
                      documentos enviados para análise de perfil ou processo
                      seletivo;
                    </li>
                    <li>
                      informações enviadas em mensagens de contato, suporte ou
                      solicitações comerciais;
                    </li>
                    <li>
                      dados técnicos de navegação e registros de acesso, quando
                      necessários à operação e segurança.
                    </li>
                  </ul>
                </section>

                <section id="finalidades" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    3. Finalidades do tratamento
                  </h2>
                  <p className="mt-3">Os dados podem ser utilizados para:</p>
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    <li>
                      atender solicitações de contato, orçamento e suporte;
                    </li>
                    <li>
                      receber e analisar currículos, candidaturas e solicitações
                      relacionadas a vagas;
                    </li>
                    <li>
                      viabilizar comunicações relacionadas a processos
                      seletivos, serviços e solicitações feitas por você;
                    </li>
                    <li>
                      cumprir obrigações legais e regulatórias aplicáveis;
                    </li>
                    <li>
                      manter a segurança, integridade e melhoria dos canais
                      digitais.
                    </li>
                  </ul>
                </section>

                <section id="seguranca" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    4. Armazenamento e segurança
                  </h2>
                  <p className="mt-3">
                    Adotamos medidas administrativas, técnicas e organizacionais
                    compatíveis com a natureza dos dados para proteger
                    informações pessoais contra acessos não autorizados,
                    incidentes e usos indevidos.
                  </p>
                  <p className="mt-3">
                    Parte do tratamento pode envolver provedores de tecnologia
                    (hospedagem, armazenamento, automação ou comunicação), nos
                    limites necessários à finalidade informada e às obrigações
                    aplicáveis.
                  </p>
                </section>

                <section id="compartilhamento" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    5. Compartilhamento de dados
                  </h2>
                  <p className="mt-3">
                    A {COMPANY.name} não comercializa dados pessoais. O
                    compartilhamento, quando ocorrer, observará a finalidade do
                    tratamento, a base legal aplicável, obrigações legais ou o
                    consentimento, quando exigido.
                  </p>
                </section>

                <section id="cookies" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    6. Cookies e tecnologias semelhantes
                  </h2>
                  <p className="mt-3">
                    Podemos utilizar cookies e tecnologias semelhantes para
                    funcionamento, segurança e melhoria da experiência de
                    navegação. As preferências podem ser gerenciadas nas
                    configurações do navegador e, quando disponível, nos
                    controles do site.
                  </p>
                </section>

                <section id="direitos" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    7. Direitos do titular
                  </h2>
                  <p className="mt-3">
                    Nos termos da LGPD, você pode solicitar, quando aplicável:
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    <li>confirmação da existência de tratamento;</li>
                    <li>acesso aos dados;</li>
                    <li>
                      correção de dados incompletos, inexatos ou desatualizados;
                    </li>
                    <li>
                      anonimização, bloqueio ou eliminação, quando cabível;
                    </li>
                    <li>informação sobre compartilhamento e consentimento;</li>
                    <li>revogação de consentimento, quando aplicável.</li>
                  </ul>
                </section>

                <section id="retencao" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    8. Retenção de dados
                  </h2>
                  <p className="mt-3">
                    Os dados são mantidos pelo tempo necessário ao cumprimento
                    das finalidades informadas e das obrigações legais,
                    regulatórias ou contratuais aplicáveis, observadas as
                    políticas internas vigentes e aprovadas.
                  </p>
                </section>

                <section id="contato" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    9. Canal de contato
                  </h2>
                  <p className="mt-3">
                    Para dúvidas sobre privacidade ou para exercer direitos do
                    titular, utilize os canais oficiais da {COMPANY.name}:
                  </p>
                  <ul className="mt-3 space-y-2">
                    <li className="flex items-center gap-2">
                      <Mail
                        className="text-primary h-4 w-4"
                        aria-hidden="true"
                      />
                      <a
                        href={`mailto:${COMPANY.email}`}
                        className="text-primary font-medium hover:underline"
                      >
                        {COMPANY.email}
                      </a>
                    </li>
                    <li>
                      <Link
                        to="/contato"
                        className="text-primary font-medium hover:underline"
                      >
                        Página de contato
                      </Link>
                    </li>
                  </ul>
                </section>

                <section id="alteracoes" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    10. Alterações nesta política
                  </h2>
                  <p className="mt-3">
                    Esta política pode ser atualizada para refletir mudanças
                    legais, operacionais ou tecnológicas. A versão vigente será
                    apresentada nesta página, com a respectiva identificação de
                    revisão após validação.
                  </p>
                </section>

                <div className="border-border bg-surface-alt rounded-2xl border p-5">
                  <p className="text-muted-foreground text-xs sm:text-sm">
                    Aviso: este documento é um conteúdo técnico preparado para
                    publicação e está sujeito à validação jurídica da{' '}
                    {COMPANY.name}. Após aprovação legal, a versão oficial
                    deverá ser identificada com data de revisão aprovada.
                  </p>
                </div>
              </motion.article>
            </div>
          </div>
        </Container>
      </Section>
    </div>
  );
}
