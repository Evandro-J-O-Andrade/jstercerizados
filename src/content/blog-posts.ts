export type BlogArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'list'; items: string[] };

export interface BlogArticle {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  updatedDate?: string;
  readTime: string;
  category: string;
  authorName: string;
  keywords: string[];
  blocks: BlogArticleBlock[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: 'como-fazer-um-curriculo-que-se-destaque',
    title: 'Como fazer um currículo que se destaca dos demais',
    excerpt:
      'Um currículo bem estruturado pode ser a diferença entre ser chamado para entrevista ou ter seu perfil arquivado. Veja práticas que realmente funcionam.',
    date: '2026-08-10',
    updatedDate: '2026-11-13',
    readTime: '9 min',
    category: 'Carreira',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'currículo profissional',
      'como fazer currículo',
      'dicas para currículo',
      'carreira',
      'candidatura a emprego',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'O currículo é o primeiro contato entre o profissional e a empresa. Em poucos segundos, o recrutador precisa entender quem é a pessoa, quais competências ela comprova e por que vale a pena investir tempo em uma conversa.',
      },
      {
        type: 'paragraph',
        text: 'Um bom currículo não é uma autobiografia completa. Ele seleciona as informações mais relevantes para a oportunidade e as apresenta de forma organizada, verdadeira e fácil de conferir. O objetivo é facilitar a decisão de avançar para a entrevista.',
      },
      {
        type: 'heading',
        text: '1. Organize os dados essenciais',
      },
      {
        type: 'paragraph',
        text: 'Inclua nome, telefone com DDD, e-mail profissional, cidade e estado. Se a vaga exigir, acrescente LinkedIn ou portfólio. Evite documentos pessoais, foto e informações sensíveis quando não houver necessidade.',
      },
      {
        type: 'paragraph',
        text: 'Revise o e-mail e os números de contato. Um endereço informal pode prejudicar a impressão inicial, enquanto um telefone antigo impede o retorno do recrutador. Confirme também se o nome do arquivo PDF é adequado.',
      },
      {
        type: 'heading',
        text: '2. Comece com um resumo objetivo',
      },
      {
        type: 'paragraph',
        text: 'Faça de duas a quatro linhas sobre sua área de atuação, experiência principal, competências relevantes e resultado que consegue entregar. Adapte o resumo ao anúncio e substitua expressões genéricas por informações específicas.',
      },
      {
        type: 'paragraph',
        text: 'Em vez de escrever apenas “busco novas oportunidades”, mostre o vínculo entre histórico e vaga. Por exemplo: profissional de atendimento com experiência em rotinas administrativas, resolução de demandas e organização de processos.',
      },
      {
        type: 'heading',
        text: '3. Descreva experiências com contexto e resultado',
      },
      {
        type: 'paragraph',
        text: 'Para cada experiência, informe empresa, cargo, período, principais atividades e conquistas. Comece frases com verbos de ação e evite copiar integralmente a descrição da vaga. Use números quando forem verdadeiros e verificáveis.',
      },
      {
        type: 'paragraph',
        text: 'Exemplos úteis incluem número de pessoas atendidas, volume de processos, redução de erros, cumprimento de prazos e participação em projetos. Se não houver indicador formal, descreva o resultado qualitativo sem exagerar.',
      },
      {
        type: 'list',
        items: [
          'Organize as experiências da mais recente para a mais antiga.',
          'Priorize realizações compatíveis com as responsabilidades da vaga.',
          'Destaque ferramentas, sistemas, idiomas e certificações realmente dominados.',
          'Evite parágrafos longos, jargões desnecessários e informações repetidas.',
        ],
      },
      {
        type: 'heading',
        text: '4. Mostre formação e qualificações com clareza',
      },
      {
        type: 'paragraph',
        text: 'Informe cursos, formação acadêmica, treinamentos e certificações relevantes, com instituição e período quando disponível. Não invente conclusão nem conhecimento que não possa demonstrar em entrevista ou teste prático.',
      },
      {
        type: 'paragraph',
        text: 'Competências devem refletir aquilo que você sabe aplicar. Em vez de listar dezenas de palavras genéricas, selecione as habilidades que aparecem na experiência e que têm relação direta com as entregas da oportunidade.',
      },
      {
        type: 'heading',
        text: '5. Adapte o currículo sem mentir',
      },
      {
        type: 'paragraph',
        text: 'Ajuste resumo, competências e ordem das experiências conforme os requisitos da vaga. Essa adaptação economiza tempo do recrutador e demonstra leitura atenta do anúncio, mas não deve alterar cargos, datas, formação ou resultados.',
      },
      {
        type: 'paragraph',
        text: 'Antes de enviar, verifique ortografia, datas, telefone e coerência entre as seções. Prefira PDF, mantenha o layout legível e faça uma leitura final em voz alta. Um currículo claro, consistente e honesto aumenta a chance de uma avaliação justa.',
      },
    ],
  },
  {
    slug: 'como-se-preparar-para-entrevista',
    title: 'Como se preparar para uma entrevista de emprego',
    excerpt:
      'Pesquisa sobre a empresa, exemplo prático com método STAR e perguntas estratégicas: um roteiro direto para reduzir ansiedade e aumentar suas chances.',
    date: '2026-08-08',
    updatedDate: '2026-11-13',
    readTime: '10 min',
    category: 'Entrevista',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'entrevista de emprego',
      'como se preparar para entrevista',
      'método STAR',
      'processo seletivo',
      'recrutamento',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'A entrevista avalia competências técnicas, comportamento, comunicação e adequação ao contexto da equipe. A preparação não serve para decorar respostas, mas para organizar exemplos e chegar à conversa com clareza sobre a própria experiência.',
      },
      {
        type: 'paragraph',
        text: 'Antes da conversa, revise o currículo, o anúncio da vaga e as informações públicas da empresa. Identifique os requisitos mais importantes e prepare evidências concretas para cada um deles. Essa relação evita respostas genéricas.',
      },
      {
        type: 'heading',
        text: 'Pesquise a empresa e a vaga',
      },
      {
        type: 'paragraph',
        text: 'Veja o site institucional, as redes oficiais, os serviços e os canais de atendimento da organização. Entenda o que a empresa faz, quais públicos atende e quais competências a vaga parece priorizar.',
      },
      {
        type: 'paragraph',
        text: 'Não transforme a pesquisa em suposições sobre resultados internos. Pergunte o que não estiver confirmado e use as informações públicas apenas como ponto de partida para entender o contexto do negócio.',
      },
      {
        type: 'heading',
        text: 'Prepare exemplos com o método STAR',
      },
      {
        type: 'paragraph',
        text: 'Para perguntas comportamentais, organize o exemplo em situação, tarefa, ação e resultado. Essa estrutura ajuda a contar uma história objetiva e evita respostas longas e desconexas.',
      },
      {
        type: 'list',
        items: [
          'Situação: explique brevemente o contexto do projeto ou problema.',
          'Tarefa: diga qual era a sua responsabilidade.',
          'Ação: descreva o que você fez concretamente, incluindo decisões e colaboração.',
          'Resultado: apresente o efeito da ação e, quando possível, um indicador.',
        ],
      },
      {
        type: 'paragraph',
        text: 'Escolha exemplos que demonstrem resolução de problemas, trabalho em equipe, responsabilidade e aprendizado. Quando o resultado não foi positivo, explique o que você identificou e como aplicaria esse aprendizado em outra situação.',
      },
      {
        type: 'heading',
        text: 'Fale com clareza sobre pontos de atenção',
      },
      {
        type: 'paragraph',
        text: 'Se houver intervalo de carreira, transição de área ou pouca experiência em um requisito, explique o contexto sem justificar demais. Mostre o que você fez para se preparar e como pretende aprender com apoio e supervisão.',
      },
      {
        type: 'paragraph',
        text: 'Evite críticas a empregadores anteriores e respostas baseadas em informações não verificadas. O entrevistador precisa conhecer sua forma de pensar, mas também observar respeito e maturidade profissional.',
      },
      {
        type: 'heading',
        text: 'Faça perguntas estratégicas',
      },
      {
        type: 'paragraph',
        text: 'Pergunte sobre as prioridades da área nos primeiros meses, indicadores de sucesso, rotina da equipe e próximos passos do processo. Essas perguntas demonstram interesse e ajudam a avaliar se a oportunidade faz sentido para você.',
      },
      {
        type: 'paragraph',
        text: 'Confirme horário, local ou link da reunião, documentos solicitados e necessidade de teste. Em entrevistas remotas, teste internet, áudio, câmera e ambiente. Se não souber responder algo, explique o raciocínio com honestidade em vez de inventar um resultado.',
      },
      {
        type: 'paragraph',
        text: 'Depois da entrevista, registre os pontos que gostaria de revisar e envie o retorno combinado pelo canal indicado. A preparação continua mesmo após a conversa, porque cada processo oferece informações para melhorar a próxima candidatura.',
      },
    ],
  },
  {
    slug: 'recrutamento-e-selecao-como-funciona',
    title: 'Recrutamento e Seleção: como funciona na prática',
    excerpt:
      'Entenda cada etapa do processo seletivo, desde a abertura da vaga até a escolha do candidato, e como se comportar em cada fase.',
    date: '2026-08-05',
    updatedDate: '2026-11-13',
    readTime: '11 min',
    category: 'RH',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'recrutamento e seleção',
      'processo seletivo',
      'como funciona recrutamento',
      'triagem de currículos',
      'contratação',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Recrutamento é o conjunto de ações para atrair pessoas compatíveis com uma necessidade da empresa. Seleção é a etapa de avaliar essas candidaturas e escolher quem avança. Um processo bem estruturado reduz erros de contratação e melhora a experiência de todos os participantes.',
      },
      {
        type: 'paragraph',
        text: 'O processo deve ser desenhado a partir das entregas da função, não apenas do título do cargo. Quanto mais claros estiverem os critérios, menor a chance de avançar candidatos incompatíveis ou estender etapas sem necessidade.',
      },
      {
        type: 'heading',
        text: 'Abertura e alinhamento da vaga',
      },
      {
        type: 'paragraph',
        text: 'A empresa define atividades, competências obrigatórias, diferenciais desejáveis, modelo de trabalho, localidade, faixa salarial e etapas. Gestor e recrutador precisam compartilhar a mesma compreensão do problema que a contratação deve resolver.',
      },
      {
        type: 'paragraph',
        text: 'É recomendável separar requisitos eliminatórios de preferências. Isso evita excluir bons profissionais por critérios que não são realmente essenciais e facilita a comparação objetiva entre candidatos.',
      },
      {
        type: 'heading',
        text: 'Divulgação e triagem',
      },
      {
        type: 'paragraph',
        text: 'O recrutamento pode combinar banco de talentos, indicações, plataformas de emprego e busca ativa. A fonte escolhida deve considerar o público da vaga e os canais em que a empresa tem autorização para tratar os dados recebidos.',
      },
      {
        type: 'paragraph',
        text: 'Na triagem, o recrutador compara as informações do currículo com os requisitos e busca evidências de experiência, formação e disponibilidade. Dados pessoais devem ser usados somente para fins compatíveis com a seleção e mantidos com acesso restrito.',
      },
      {
        type: 'heading',
        text: 'Entrevistas e validação',
      },
      {
        type: 'paragraph',
        text: 'As entrevistas aprofundam experiências, competências comportamentais e expectativas. Elas podem incluir responsáveis pela área, recursos humanos e outros participantes, desde que cada pessoa tenha um objetivo definido para a conversa.',
      },
      {
        type: 'paragraph',
        text: 'Quando houver teste ou estudo de caso, o critério deve ser previamente conhecido e relacionado à vaga. O objetivo não é criar etapas por criar: cada fase precisa ajudar a tomar uma decisão com menos incerteza.',
      },
      {
        type: 'heading',
        text: 'Decisão, admissão e retorno',
      },
      {
        type: 'paragraph',
        text: 'A decisão deve comparar os candidatos com os critérios definidos, não apenas com a impressão da última conversa. Registros objetivos ajudam a justificar a escolha e a manter maior consistência entre processos semelhantes.',
      },
      {
        type: 'paragraph',
        text: 'Depois da escolha, a empresa verifica documentação e condições de contratação conforme seu procedimento. Candidatos não selecionados devem receber retorno adequado, preservando a reputação da marca empregadora.',
      },
      {
        type: 'paragraph',
        text: 'Ao final, vale revisar origem das candidaturas, tempo de cada etapa, taxa de avanço e motivos de desistência. Esses dados ajudam a melhorar anúncios, critérios e comunicação sem expor informações pessoais indevidamente.',
      },
    ],
  },
  {
    slug: 'mao-de-obra-temporaria-ou-efetiva',
    title: 'Mão de obra temporária ou efetiva: qual escolher?',
    excerpt:
      'Cada modelo tem impacto direto sobre custos, flexibilidade e gestão. Saiba quando cada opção faz sentido para sua operação.',
    date: '2026-08-02',
    updatedDate: '2026-11-13',
    readTime: '10 min',
    category: 'Empresas',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'mão de obra temporária',
      'mão de obra efetiva',
      'contratação temporária',
      'gestão de pessoas',
      'terceirização',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'A escolha entre mão de obra temporária e efetiva deve considerar a duração da necessidade, a criticidade da função, o volume de trabalho, o orçamento e os riscos de conformidade. Não existe modelo melhor para todas as situações.',
      },
      {
        type: 'paragraph',
        text: 'Antes de comparar preço, a empresa precisa descrever as atividades e o resultado esperado. Uma decisão tomada apenas pela urgência pode gerar supervisão excessiva, retrabalho ou contratação inadequada para a rotina.',
      },
      {
        type: 'heading',
        text: 'Quando a mão de obra temporária faz sentido',
      },
      {
        type: 'paragraph',
        text: 'O modelo temporário é adequado para demandas sazonais, substituições, projetos com prazo definido e aumentos pontuais de operação. Ele oferece flexibilidade, mas precisa de planejamento de supervisão, integração e acompanhamento de produtividade.',
      },
      {
        type: 'paragraph',
        text: 'O prazo e os critérios legais devem ser validados com apoio especializado. A operação também precisa definir quem orienta as atividades diárias, como registrar presença e o que fazer diante de ausência ou necessidade de substituição.',
      },
      {
        type: 'heading',
        text: 'Quando priorizar a contratação efetiva',
      },
      {
        type: 'paragraph',
        text: 'Funções estratégicas, rotinas contínuas e atividades que exigem conhecimento profundo do negócio tendem a se beneficiar da continuidade. A contratação efetiva pode favorecer retenção e acúmulo de conhecimento.',
      },
      {
        type: 'paragraph',
        text: 'Esse modelo também exige processos consistentes de seleção, integração, avaliação e desenvolvimento. Contratar por urgência sem definir o trabalho esperado costuma transferir o problema para a supervisão.',
      },
      {
        type: 'list',
        items: [
          'Defina as atividades e entregas antes de escolher o modelo de contratação.',
          'Compare custo total, incluindo recrutamento, supervisão, treinamento e substituições.',
          'Valide a classificação jurídica e trabalhista da contratação com apoio especializado.',
          'Estabeleça indicadores de qualidade, assiduidade, segurança e produtividade.',
        ],
      },
      {
        type: 'heading',
        text: 'Compare custo, risco e capacidade de gestão',
      },
      {
        type: 'paragraph',
        text: 'O custo aparente por hora não representa todo o impacto da operação. É necessário considerar tempo de contratação, produtividade, erros, absenteísmo, equipamentos, treinamento, liderança e substituições.',
      },
      {
        type: 'paragraph',
        text: 'Uma operação temporária bem estruturada pode ser rápida e previsível; uma efetiva mal planejada pode gerar baixa continuidade. O comparativo deve ser feito com indicadores e premissas conhecidas pela empresa.',
      },
      {
        type: 'heading',
        text: 'Revise periodicamente',
      },
      {
        type: 'paragraph',
        text: 'A necessidade da operação muda. Reveja volume, sazonalidade, competências críticas e desempenho ao final de cada ciclo, ajustando o modelo com base em evidências e mantendo conformidade com as regras aplicáveis.',
      },
    ],
  },
  {
    slug: 'como-reduzir-tempo-de-contratacao',
    title: 'Como empresas podem reduzir o tempo de contratação',
    excerpt:
      'Processos seletivos longos geram custos e riscos. Veja como estruturar etapas, usar filtros claros e acelerar decisões sem perder qualidade.',
    date: '2026-07-30',
    updatedDate: '2026-11-13',
    readTime: '10 min',
    category: 'Empresas',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'tempo de contratação',
      'processo seletivo ágil',
      'recrutamento e seleção',
      'contratação de pessoal',
      'indicadores de RH',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'Um processo seletivo lento pode aumentar o custo por contratação, reduzir a disponibilidade de candidatos e prolongar a sobrecarga da equipe. A solução não é pular etapas importantes, mas eliminar retrabalho e reduzir esperas desnecessárias.',
      },
      {
        type: 'paragraph',
        text: 'A primeira medida é reconhecer onde o tempo é consumido. Registre quando a vaga é aberta, publicada, triada, entrevistada e aprovada. Sem essas datas, a empresa tende a discutir percepções em vez de identificar o gargalo real.',
      },
      {
        type: 'heading',
        text: 'Comece pela clareza do pedido',
      },
      {
        type: 'paragraph',
        text: 'Toda vaga deve ter descrição com entregas, requisitos essenciais, diferenciais, localidade, modelo de trabalho e alçada de decisão. Gestor e recrutador precisam compartilhar a mesma definição do problema.',
      },
      {
        type: 'paragraph',
        text: 'Essa etapa evita aprovações tardias, mudança de critérios e entrevistas repetidas. Quando a empresa muda a compreensão da vaga no meio do processo, candidatos já avaliados podem ficar fora do novo escopo.',
      },
      {
        type: 'heading',
        text: 'Defina filtros objetivos',
      },
      {
        type: 'paragraph',
        text: 'Separe requisitos eliminatórios de competências desejáveis. Use perguntas objetivas para confirmar disponibilidade, localidade, experiência mínima e documentos básicos antes de avançar para avaliações mais longas.',
      },
      {
        type: 'paragraph',
        text: 'Os filtros devem ser explicados ao candidato e aplicados de forma consistente. Evite requisitos desnecessariamente amplos e não confunda anos de experiência com capacidade real de executar a função.',
      },
      {
        type: 'heading',
        text: 'Antecipe agenda e responsáveis',
      },
      {
        type: 'paragraph',
        text: 'Mapeie quem participa de cada etapa e reserve janelas recorrentes para entrevistas. Defina substitutos para períodos de ausência e mantenha os responsáveis informados sobre o estágio de cada candidatura.',
      },
      {
        type: 'paragraph',
        text: 'A comunicação deve concentrar-se em canais oficiais, com respostas dentro dos prazos acordados. Modelos claros de retorno reduzem perguntas repetidas e evitam que candidatos desistam por falta de informação.',
      },
      {
        type: 'heading',
        text: 'Elimine etapas sem propósito',
      },
      {
        type: 'paragraph',
        text: 'Cada etapa precisa ajudar na decisão. Reuniões repetidas, testes genéricos e aprovações que não acrescentam informação aumentam o tempo sem melhorar a qualidade. A revisão deve preservar validações obrigatórias e avaliação técnica pertinente.',
      },
      {
        type: 'heading',
        text: 'Meça o processo',
      },
      {
        type: 'paragraph',
        text: 'Acompanhe tempo total, tempo por etapa, taxa de avanço, origem dos candidatos, motivo de recusa e qualidade da contratação após a admissão. Esses dados mostram onde há espera excessiva sem sacrificar a avaliação técnica.',
      },
      {
        type: 'paragraph',
        text: 'Compare períodos semelhantes e segmentos de vaga antes de concluir se houve melhora. Um processo mais curto só é positivo quando mantém critérios justos, conformidade e capacidade de entrega.',
      },
    ],
  },
  {
    slug: 'tendencias-de-rh-2026',
    title: 'Tendências de RH que estão moldando 2026',
    excerpt:
      'Inteligência artificial no recrutamento, avaliações baseadas em competências, flexibilidade e transparência: os temas que vão definir o mercado.',
    date: '2026-07-28',
    updatedDate: '2026-11-13',
    readTime: '12 min',
    category: 'Tendências',
    authorName: 'J&S Empregos LTDA',
    keywords: [
      'tendências de RH 2026',
      'inteligência artificial no RH',
      'gestão de pessoas',
      'recrutamento e seleção',
      'competências profissionais',
    ],
    blocks: [
      {
        type: 'paragraph',
        text: 'O RH de 2026 precisa equilibrar eficiência operacional com decisões humanas e responsáveis. Tecnologia ajuda a reduzir tarefas repetitivas, mas não substitui o julgamento sobre contexto, potencial, segurança e adequação cultural.',
      },
      {
        type: 'paragraph',
        text: 'As tendências só geram valor quando respondem a um problema real da operação. Antes de adotar uma ferramenta, a empresa deve saber qual decisão deseja melhorar e quais dados serão usados para avaliar o resultado.',
      },
      {
        type: 'heading',
        text: 'Inteligência artificial com governança',
      },
      {
        type: 'paragraph',
        text: 'Ferramentas de triagem, redação de anúncios e organização de entrevistas podem acelerar o trabalho. A empresa deve revisar dados de entrada, evitar decisões automatizadas sem critério e manter pessoas responsáveis pelas escolhas finais.',
      },
      {
        type: 'paragraph',
        text: 'Também é necessário registrar o uso de informações pessoais, limitar acessos e verificar se a ferramenta realmente cumpre a finalidade declarada. Saídas automáticas precisam ser conferidas para evitar erros e vieses.',
      },
      {
        type: 'heading',
        text: 'Avaliação por competências',
      },
      {
        type: 'paragraph',
        text: 'As organizações estão deixando de avaliar apenas tempo de experiência e passaram a observar competências, entregas e comportamento em situações reais. Isso favorece candidatos com trajetórias não lineares, mas exige critérios bem definidos.',
      },
      {
        type: 'paragraph',
        text: 'A avaliação deve combinar evidências do currículo, entrevista e, quando aplicável, exercício relacionado à função. O exercício precisa ser objetivo, acessível e proporcional ao nível da oportunidade.',
      },
      {
        type: 'heading',
        text: 'Flexibilidade com acordo explícito',
      },
      {
        type: 'paragraph',
        text: 'Modelos híbridos, horários mais flexíveis e comunicação clara sobre salário e benefícios continuam relevantes. Para funcionar, a flexibilidade precisa de acordos explícitos, metas observáveis e respeito aos limites da operação.',
      },
      {
        type: 'paragraph',
        text: 'A empresa também deve considerar segurança da informação, disponibilidade da equipe e necessidades presenciais. Flexibilidade não significa ausência de combinação; significa um modelo compreendido por todos.',
      },
      {
        type: 'heading',
        text: 'Experiência do candidato e do colaborador',
      },
      {
        type: 'paragraph',
        text: 'Processos claros, feedback e integração consistente fortalecem a confiança desde a candidatura. A experiência não termina na contratação: acompanhar o primeiro mês e oferecer suporte ao desenvolvimento reduz evasão e melhora a performance.',
      },
      {
        type: 'paragraph',
        text: 'O acompanhamento deve registrar dúvidas, dificuldades e resultados acordados. Essa rotina cria uma ponte entre recrutamento, liderança e operação, evitando que a pessoa seja abandonada após a admissão.',
      },
      {
        type: 'paragraph',
        text: 'Em resumo, as tendências mais úteis são aquelas que aumentam clareza, consistência e capacidade de aprender com os próprios processos. Elas devem ser implantadas por etapas, com responsáveis definidos e revisão periódica.',
      },
    ],
  },
];

/**
 * Formata 'YYYY-MM-DD' sem passar por `new Date()`, que interpretaria a data em
 * UTC e poderia exibir o dia anterior em fusos negativos (ex.: America/Sao_Paulo).
 */
export function formatIsoDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  if (!match) return '';
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

/** Estima o tempo de leitura a partir do texto bruto de um artigo. */
export function estimateReadTime(text?: string | null): string {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (!words) return '3 min';
  return `${Math.max(1, Math.round(words / 200))} min`;
}

/** Concatena o texto puro dos blocos editoriais (para leitura/estimativas). */
export function blogArticlePlainText(article: BlogArticle): string {
  return article.blocks
    .map((block) =>
      block.type === 'list' ? (block.items || []).join(' ') : block.text || '',
    )
    .join(' ')
    .trim();
}

export function getBlogArticleBySlug(
  slug: string | undefined,
): BlogArticle | null {
  if (!slug) return null;
  return BLOG_ARTICLES.find((article) => article.slug === slug) ?? null;
}

export function getAdjacentBlogArticles(slug: string): {
  previous: BlogArticle | null;
  next: BlogArticle | null;
} {
  const index = BLOG_ARTICLES.findIndex((article) => article.slug === slug);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: index > 0 ? BLOG_ARTICLES[index - 1] : null,
    next:
      index < BLOG_ARTICLES.length - 1 ? BLOG_ARTICLES[index + 1] : null,
  };
}