import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { COMPANY } from '@/config';

const SECTIONS = [
  { id: 'aceitacao', label: '1. Aceitação dos termos' },
  { id: 'servicos', label: '2. Descrição dos serviços' },
  { id: 'cadastro', label: '3. Cadastro e responsabilidades' },
  { id: 'conduta', label: '4. Uso do site e conduta' },
  { id: 'propriedade', label: '5. Propriedade intelectual' },
  { id: 'privacidade', label: '6. Privacidade e proteção de dados' },
  { id: 'responsabilidade', label: '7. Limitação de responsabilidade' },
  { id: 'modificacoes', label: '8. Modificações dos termos' },
  { id: 'legislacao', label: '9. Legislação aplicável' },
] as const;

export default function Termos() {
  return (
    <div className="min-h-screen">
      <SEO
        title={`Termos de Uso — ${COMPANY.name}`}
        description={`Termos de uso do site e dos canais digitais da ${COMPANY.name}.`}
        keywords={['termos de uso', 'termos', 'condições de uso', COMPANY.name]}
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
                <FileText className="h-4 w-4" aria-hidden="true" />
                Condições de uso
              </div>
              <h1 className="text-foreground text-3xl font-bold sm:text-4xl">
                Termos de Uso
              </h1>
              <p className="text-muted-foreground mt-4 max-w-3xl">
                Condições gerais para utilização do site e dos canais digitais
                da {COMPANY.name}.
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
              </dl>
            </motion.header>

            <div className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
              <nav
                aria-label="Índice dos termos de uso"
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
                      to="/privacidade"
                      className="text-primary block font-medium hover:underline"
                    >
                      Ver Política de Privacidade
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
                <section id="aceitacao" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    1. Aceitação dos termos
                  </h2>
                  <p className="mt-3">
                    Ao acessar e utilizar este site, você declara ciência destes
                    Termos de Uso e da Política de Privacidade. Se não concordar
                    com as condições aplicáveis, recomenda-se não utilizar o
                    site.
                  </p>
                </section>

                <section id="servicos" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    2. Descrição dos serviços
                  </h2>
                  <p className="mt-3">
                    A {COMPANY.name} atua em soluções de Recursos Humanos e
                    serviços relacionados, conforme informações apresentadas em
                    seus canais institucionais. O site funciona como canal de
                    apresentação, contato, captação de informações e divulgação
                    de conteúdos e oportunidades.
                  </p>
                  <p className="mt-3">
                    O envio de informações, currículos ou solicitações por meio
                    do site não garante contratação, publicação automática de
                    vagas, aprovação de cadastro ou prestação de serviço, que
                    dependem de análise, condições específicas e
                    disponibilidade.
                  </p>
                </section>

                <section id="cadastro" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    3. Cadastro e responsabilidades do usuário
                  </h2>
                  <p className="mt-3">
                    Quando houver cadastro ou envio de dados, você se compromete
                    a fornecer informações verdadeiras, atualizadas e completas,
                    bem como a mantê-las corretas enquanto utilizar os canais.
                  </p>
                  <p className="mt-3">
                    Você é responsável pela guarda de suas credenciais e pelas
                    atividades realizadas em sua conta ou sessão, quando
                    aplicável.
                  </p>
                </section>

                <section id="conduta" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    4. Uso do site e conduta
                  </h2>
                  <p className="mt-3">
                    É vedado utilizar o site de forma ilícita ou que prejudique
                    sua operação e segurança, incluindo:
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    <li>
                      fornecer informações falsas, enganosas ou incompletas;
                    </li>
                    <li>
                      praticar atos fraudulentos, ilegais ou que violem direitos
                      de terceiros;
                    </li>
                    <li>
                      tentar acessar áreas, sistemas ou dados sem autorização;
                    </li>
                    <li>
                      interferir no funcionamento do site por meios abusivos ou
                      automatizados não autorizados.
                    </li>
                  </ul>
                </section>

                <section id="propriedade" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    5. Propriedade intelectual
                  </h2>
                  <p className="mt-3">
                    Conteúdos, marcas, logotipos, layouts e códigos do site
                    pertencem à {COMPANY.name} ou a seus licenciadores e são
                    protegidos pela legislação aplicável. É vedada a reprodução
                    ou uso não autorizado, salvo nos limites permitidos em lei.
                  </p>
                </section>

                <section id="privacidade" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    6. Privacidade e proteção de dados
                  </h2>
                  <p className="mt-3">
                    O tratamento de dados pessoais é regido pela{' '}
                    <Link
                      to="/privacidade"
                      className="text-primary font-medium hover:underline"
                    >
                      Política de Privacidade
                    </Link>{' '}
                    e pela legislação aplicável.
                  </p>
                </section>

                <section id="responsabilidade" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    7. Limitação de responsabilidade
                  </h2>
                  <p className="mt-3">
                    A {COMPANY.name} busca manter o site disponível e
                    atualizado, mas não garante funcionamento ininterrupto ou
                    isento de falhas, podendo haver indisponibilidades por
                    fatores técnicos ou externos.
                  </p>
                  <p className="mt-3">
                    Links para sites de terceiros são fornecidos para
                    conveniência e não implicam endosso ou responsabilidade pelo
                    conteúdo, políticas ou práticas desses ambientes.
                  </p>
                </section>

                <section id="modificacoes" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    8. Modificações dos termos
                  </h2>
                  <p className="mt-3">
                    Estes termos podem ser atualizados para refletir mudanças
                    legais, operacionais ou tecnológicas. A versão vigente será
                    apresentada nesta página, com identificação de revisão após
                    validação.
                  </p>
                </section>

                <section id="legislacao" className="scroll-mt-28">
                  <h2 className="text-foreground text-xl font-semibold">
                    9. Legislação aplicável
                  </h2>
                  <p className="mt-3">
                    Estes termos são regidos pelas leis brasileiras. Eventuais
                    controvérsias deverão observar o foro aplicável conforme a
                    legislação vigente e a relação entre as partes, sem prejuízo
                    de disposições legais de ordem pública.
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
