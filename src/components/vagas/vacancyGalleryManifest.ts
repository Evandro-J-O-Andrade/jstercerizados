/**
 * Galeria "Conheça o ambiente de trabalho" por categoria profissional.
 *
 * Fonte: `JSE_GALERIAS_INSIDER_STAGE_03_WEBP.zip` — `manifesto.json`, campo
 * `arquivos` (categoria, arquivo, alt_sugerido, largura, altura). Os alt abaixo
 * são os textos do próprio manifesto, não invenção deste módulo.
 *
 * Regras aplicadas:
 *  - todas as imagens são ilustrativas (`illustrative`), nunca registro de
 *    instalações ou colaboradores da contratante;
 *  - nenhuma imagem é reaproveitada entre profissões diferentes: cada
 *    categoria tem seu próprio conjunto;
 *  - quando a categoria não possui acervo, o resolvedor devolve vazio e a
 *    seção não é renderizada (lacuna explícita em vez de foto errada).
 *
 * Este módulo é só dado. A seleção é feita pelo resolvedor canônico
 * `resolveVacancyGallery` em `vacancyVisual.ts`.
 */

export interface VacancyGalleryImage {
  inventoryId?: `IMG-${number}`;
  src: string;
  alt: string;
  width: number;
  height: number;
}

const LAMINACAO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1479',
    src: '/images/vagas/auxiliar-de-laminacao/insider-01-processo-operador.webp',
    alt: 'Operador com proteção auditiva aplicando laminado de madeira em máquina industrial',
    width: 1500,
    height: 844,
  },
  {
    inventoryId: 'IMG-1480',
    src: '/images/vagas/auxiliar-de-laminacao/insider-02-alimentacao-da-laminadora.webp',
    alt: 'Profissional conduzindo lâmina de revestimento em equipamento de laminação',
    width: 1500,
    height: 844,
  },
  {
    inventoryId: 'IMG-1481',
    src: '/images/vagas/auxiliar-de-laminacao/insider-03-linha-de-laminacao.webp',
    alt: 'Trabalhador acompanhando processo de laminação em fábrica de móveis',
    width: 1500,
    height: 844,
  },
  {
    inventoryId: 'IMG-1482',
    src: '/images/vagas/auxiliar-de-laminacao/insider-04-cena-1.webp',
    alt: 'Operador conduzindo painel laminado entre cilindros metálicos',
    width: 836,
    height: 470,
  },
];

const MARCENARIA: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1495',
    src: '/images/vagas/producao-marcenaria/insider-01-linha-de-producao.webp',
    alt: 'Colaborador e área de operação em fábrica industrial',
    width: 1122,
    height: 724,
  },
  {
    inventoryId: 'IMG-1496',
    src: '/images/vagas/producao-marcenaria/insider-02-operador-de-producao.webp',
    alt: 'Profissional de produção em ambiente industrial',
    width: 965,
    height: 724,
  },
  {
    inventoryId: 'IMG-1497',
    src: '/images/vagas/producao-marcenaria/insider-03-operador-madeira.webp',
    alt: 'Trabalhador manipulando painel de madeira em linha de acabamento',
    width: 1500,
    height: 1000,
  },
  {
    inventoryId: 'IMG-1498',
    src: '/images/vagas/producao-marcenaria/insider-04-painel-de-mdf.webp',
    alt: 'Operador de marcenaria preparando painel para acabamento',
    width: 1500,
    height: 1000,
  },
];

const ADMINISTRATIVO_RH: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1474',
    src: '/images/vagas/administrativo-rh/insider-01-escritorio-organizado.webp',
    alt: 'Profissional administrativa trabalhando em computador em escritório',
    width: 1274,
    height: 822,
  },
  {
    inventoryId: 'IMG-1475',
    src: '/images/vagas/administrativo-rh/insider-02-selecao-de-candidatos.webp',
    alt: 'Entrevista profissional entre recrutadora e candidato em escritório',
    width: 1122,
    height: 724,
  },
  {
    inventoryId: 'IMG-1476',
    src: '/images/vagas/administrativo-rh/insider-03-recrutadora.webp',
    alt: 'Profissional de recrutamento durante entrevista de emprego',
    width: 965,
    height: 724,
  },
  {
    inventoryId: 'IMG-1477',
    src: '/images/vagas/administrativo-rh/insider-04-equipe-corporativa.webp',
    alt: 'Equipe de profissionais de diferentes áreas reunida em escritório',
    width: 1122,
    height: 724,
  },
];

const FACILITIES: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1486',
    src: '/images/vagas/limpeza-facilities/insider-01-limpeza-de-superficie.webp',
    alt: 'Profissional higienizando superfície em instalação comercial',
    width: 1122,
    height: 724,
  },
  {
    inventoryId: 'IMG-1487',
    src: '/images/vagas/limpeza-facilities/insider-02-equipamentos-de-higienizacao.webp',
    alt: 'Auxiliar de limpeza com equipamentos de proteção em ambiente corporativo',
    width: 965,
    height: 724,
  },
  {
    inventoryId: 'IMG-1488',
    src: '/images/vagas/limpeza-facilities/insider-03-limpeza-corporativa.webp',
    alt: 'Trabalhadora limpando bancada em ambiente de escritório',
    width: 1122,
    height: 724,
  },
];

const PORTARIA: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1492',
    src: '/images/vagas/portaria-seguranca/insider-01-portaria-entrada.webp',
    alt: 'Controlador de acesso em entrada de prédio corporativo',
    width: 1122,
    height: 724,
  },
  {
    inventoryId: 'IMG-1493',
    src: '/images/vagas/portaria-seguranca/insider-02-controle-de-acesso.webp',
    alt: 'Profissional de portaria em posto de controle de entrada',
    width: 965,
    height: 724,
  },
  {
    inventoryId: 'IMG-1494',
    src: '/images/vagas/portaria-seguranca/insider-03-vigilancia-na-portaria.webp',
    alt: 'Vigilante em uniforme próximo a catracas de acesso',
    width: 1122,
    height: 724,
  },
];

const LOGISTICA: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1489',
    src: '/images/vagas/operacional-logistica/insider-01-supervisao-de-estoque.webp',
    alt: 'Supervisor com tablet acompanhando operação em armazém',
    width: 1122,
    height: 724,
  },
  {
    inventoryId: 'IMG-1490',
    src: '/images/vagas/operacional-logistica/insider-02-equipe-operacional.webp',
    alt: 'Profissional de gestão operacional em ambiente de trabalho',
    width: 965,
    height: 724,
  },
  {
    inventoryId: 'IMG-1491',
    src: '/images/vagas/operacional-logistica/insider-03-gestao-de-armazem.webp',
    alt: 'Equipe de logística acompanhando tarefas em armazém',
    width: 1122,
    height: 724,
  },
];

/** Conjunto padrão por categoria inferida da vaga. */
export const VACANCY_GALLERY_BY_CATEGORY: Record<
  string,
  readonly VacancyGalleryImage[]
> = {
  rh: ADMINISTRATIVO_RH,
  administrativo: ADMINISTRATIVO_RH,
  atendimento: ADMINISTRATIVO_RH,
  facilities: FACILITIES,
  portaria: PORTARIA,
  logistica: LOGISTICA,
};

const PRODUCAO_1: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1500',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-1/insider-01-auxiliar-de-producao-oportunidade-1.webp',
    alt: 'Profissional preparando matéria-prima plástica próximo a máquina injetora',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1501',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-1/insider-02-auxiliar-de-producao-oportunidade-1.webp',
    alt: 'Operador ajustando molde de máquina injetora com ferramenta',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1502',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-1/insider-03-auxiliar-de-producao-oportunidade-1.webp',
    alt: 'Profissional medindo peça plástica com paquímetro em bancada',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1503',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-1/insider-04-auxiliar-de-producao-oportunidade-1.webp',
    alt: 'Profissional organizando posto de produção com prancheta em área de produção',
    width: 1000,
    height: 750,
  },
];

const PRODUCAO_2: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1504',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-2/insider-01-auxiliar-de-producao-oportunidade-2.webp',
    alt: 'Profissional com touca e jaleco inspecionando produto alimentício em bancada limpa',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1505',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-2/insider-02-auxiliar-de-producao-oportunidade-2.webp',
    alt: 'Operador com touca e jaleco manuseando bandeja com produtos assados próximo ao forno',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1506',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-2/insider-03-auxiliar-de-producao-oportunidade-2.webp',
    alt: 'Operador ajustando máquina industrial de envase com medidores',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1507',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-2/insider-04-auxiliar-de-producao-oportunidade-2.webp',
    alt: 'Profissional com touca e jaleco conferindo caixas de produtos com prancheta em armazém',
    width: 1000,
    height: 750,
  },
];

const PRODUCAO_3: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1508',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-3/insider-01-auxiliar-de-producao-oportunidade-3.webp',
    alt: 'Profissional separando parafusos e peças metálicas em caixas organizadoras coloridas',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1509',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-3/insider-02-auxiliar-de-producao-oportunidade-3.webp',
    alt: 'Operador montando componente industrial com chave de fenda em bancada',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1510',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-3/insider-03-auxiliar-de-producao-oportunidade-3.webp',
    alt: 'Profissional inspecionando peça metálica com atenção em bancada com ferramentas de medição',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1511',
    src: '/images/vagas/auxiliar-de-producao-oportunidade-3/insider-04-auxiliar-de-producao-oportunidade-3.webp',
    alt: 'Profissional colocando produto acabado em caixa de papelão em mesa de embalagem',
    width: 1000,
    height: 750,
  },
];

const DESENVOLVEDOR_REACT: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1512',
    src: '/images/vagas/desenvolvedor-react/insider-01-desenvolvedor-react.webp',
    alt: 'Desenvolvedor trabalhando em interface em laptop em escritório de tecnologia',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1513',
    src: '/images/vagas/desenvolvedor-react/insider-02-desenvolvedor-react.webp',
    alt: 'Dois desenvolvedores revisando código juntos em monitor',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1514',
    src: '/images/vagas/desenvolvedor-react/insider-03-desenvolvedor-react.webp',
    alt: 'Desenvolvedor e designer revisando protótipo em tablet em escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1515',
    src: '/images/vagas/desenvolvedor-react/insider-04-desenvolvedor-react.webp',
    alt: 'Desenvolvedor testando aplicação em smartphone ao lado de laptop',
    width: 1000,
    height: 750,
  },
];

const PINTOR: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1516',
    src: '/images/vagas/pintor/insider-01-pintor.webp',
    alt: 'Close das mãos pintando detalhe de moldura com pincel fino e tinta branca cremosa',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1517',
    src: '/images/vagas/pintor/insider-02-pintor.webp',
    alt: 'Pintora em escada pintando parede externa terracota ao pôr do sol com céu rosa',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1518',
    src: '/images/vagas/pintor/insider-03-pintor.webp',
    alt: 'Dois pintores rindo enquanto misturam tinta colorida em balde em loja de tintas clara',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1519',
    src: '/images/vagas/pintor/insider-04-pintor.webp',
    alt: 'Pintor mais velho com barba grisalha usando pistola spray em parede de galpão com névoa dourada',
    width: 1000,
    height: 750,
  },
];

const ANALISTA_SISTEMAS_SR: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1520',
    src: '/images/vagas/analista-de-sistemas-sr/insider-01-analista-de-sistemas-sr.webp',
    alt: 'Dois profissionais de tecnologia conversando em reunião com laptop em escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1521',
    src: '/images/vagas/analista-de-sistemas-sr/insider-02-analista-de-sistemas-sr.webp',
    alt: 'Dois desenvolvedores revisando código juntos em monitor em escritório de tecnologia',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1522',
    src: '/images/vagas/analista-de-sistemas-sr/insider-03-analista-de-sistemas-sr.webp',
    alt: 'Profissional observando painéis de monitoramento com gráficos em três monitores em sala de tecnologia',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1523',
    src: '/images/vagas/analista-de-sistemas-sr/insider-04-analista-de-sistemas-sr.webp',
    alt: 'Profissional escrevendo documentação técnica em caderno ao lado de laptop em escritório',
    width: 1000,
    height: 750,
  },
];

const AUXILIAR_LAMINACAO_POA_2026_11: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1524',
    src: '/images/vagas/auxiliar-de-laminacao-poa-2026-11/insider-01-auxiliar-de-laminacao-poa-2026-11.webp',
    alt: 'Operador alimentando painéis MDF na laminadora industrial',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1525',
    src: '/images/vagas/auxiliar-de-laminacao-poa-2026-11/insider-02-auxiliar-de-laminacao-poa-2026-11.webp',
    alt: 'Cilindros da laminadora em operação com painéis de madeira',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1526',
    src: '/images/vagas/auxiliar-de-laminacao-poa-2026-11/insider-03-auxiliar-de-laminacao-poa-2026-11.webp',
    alt: 'Preparação do revestimento de madeira no processo de laminação',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1527',
    src: '/images/vagas/auxiliar-de-laminacao-poa-2026-11/insider-04-auxiliar-de-laminacao-poa-2026-11.webp',
    alt: 'Inspeção do acabamento laminado na linha de produção',
    width: 1000,
    height: 750,
  },
];

const ELETRICISTA_INSTALACAO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1528',
    src: '/images/vagas/eletricista-de-instalacao/insider-01-eletricista-de-instalacao.webp',
    alt: 'Close das mãos com luvas amarelas organizando fios coloridos em painel elétrico com faíscas',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1529',
    src: '/images/vagas/eletricista-de-instalacao/insider-02-eletricista-de-instalacao.webp',
    alt: 'Eletricista instalando painel solar em telhado com vista de bairro e céu azul',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1530',
    src: '/images/vagas/eletricista-de-instalacao/insider-03-eletricista-de-instalacao.webp',
    alt: 'Dois eletricistas discutindo planta em obra com luz dourada de fim de tarde',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1531',
    src: '/images/vagas/eletricista-de-instalacao/insider-04-eletricista-de-instalacao.webp',
    alt: 'Eletricista testando circuito com multímetro em parede de casa moderna com luz azulada',
    width: 1000,
    height: 750,
  },
];

const LIDER_PRODUCAO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1532',
    src: '/images/vagas/lider-de-producao/insider-01-lider-de-producao.webp',
    alt: 'Líder de produção em reunião de alinhamento com equipe operacional',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1533',
    src: '/images/vagas/lider-de-producao/insider-02-lider-de-producao.webp',
    alt: 'Líder acompanhando desempenho e melhorias na linha de produção',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1534',
    src: '/images/vagas/lider-de-producao/insider-03-lider-de-producao.webp',
    alt: 'Líder de produção em gestão de escalas e feedback com equipe',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1535',
    src: '/images/vagas/lider-de-producao/insider-04-lider-de-producao.webp',
    alt: 'Líder em comunicação entre áreas e acompanhamento de produção',
    width: 1000,
    height: 750,
  },
];

const MECANICO_INDUSTRIAL: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1536',
    src: '/images/vagas/mecanico-industrial/insider-01-mecanico-industrial.webp',
    alt: 'Mecânico inspecionando máquina industrial com prancheta em fábrica',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1537',
    src: '/images/vagas/mecanico-industrial/insider-02-mecanico-industrial.webp',
    alt: 'Mecânico reparando motor de máquina com ferramentas em bancada',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1538',
    src: '/images/vagas/mecanico-industrial/insider-03-mecanico-industrial.webp',
    alt: 'Mecânico lubrificando rolamento de máquina industrial com EPI e luvas',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1539',
    src: '/images/vagas/mecanico-industrial/insider-04-mecanico-industrial.webp',
    alt: 'Mecânico conferindo checklist em prancheta ao lado de painel de ferramentas',
    width: 1000,
    height: 750,
  },
];

const AUXILIAR_LIMPEZA: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1540',
    src: '/images/vagas/auxiliar-de-limpeza/insider-01-auxiliar-de-limpeza.webp',
    alt: 'Profissional limpando janela de vidro com rodo em escritório com luz natural',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1541',
    src: '/images/vagas/auxiliar-de-limpeza/insider-02-auxiliar-de-limpeza.webp',
    alt: 'Profissional operando lavadora de piso em shopping com piso brilhante refletindo luzes',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1542',
    src: '/images/vagas/auxiliar-de-limpeza/insider-03-auxiliar-de-limpeza.webp',
    alt: 'Profissional limpando janela alta de prédio com vista da cidade ao pôr do sol',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1543',
    src: '/images/vagas/auxiliar-de-limpeza/insider-04-auxiliar-de-limpeza.webp',
    alt: 'Duas profissionais rindo enquanto dobram toalhas brancas em lavanderia de hotel clara',
    width: 1000,
    height: 750,
  },
];

const AJUDANTE_GERAL: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1544',
    src: '/images/vagas/ajudante-geral/insider-01-ajudante-geral.webp',
    alt: 'Close das mãos usando parafusadeira para montar móvel de madeira clara com serragem dourada',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1545',
    src: '/images/vagas/ajudante-geral/insider-02-ajudante-geral.webp',
    alt: 'Ajudante geral em jardim de condomínio podando plantas com tesoura sob sol forte',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1546',
    src: '/images/vagas/ajudante-geral/insider-03-ajudante-geral.webp',
    alt: 'Dois ajudantes carregando sofá juntos em apartamento com luz dourada de fim de tarde',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1547',
    src: '/images/vagas/ajudante-geral/insider-04-ajudante-geral.webp',
    alt: 'Ajudante geral organizando ferramentas em parede de oficina ao entardecer com luz azulada',
    width: 1000,
    height: 750,
  },
];

const AUXILIAR_EXPEDICAO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1548',
    src: '/images/vagas/auxiliar-de-expedicao/insider-01-auxiliar-de-expedicao.webp',
    alt: 'Profissional escaneando caixa com leitor de código de barras em armazém',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1549',
    src: '/images/vagas/auxiliar-de-expedicao/insider-02-auxiliar-de-expedicao.webp',
    alt: 'Operador separando produtos em caixas organizadoras em mesa de expedição',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1550',
    src: '/images/vagas/auxiliar-de-expedicao/insider-03-auxiliar-de-expedicao.webp',
    alt: 'Profissional preparando palete com caixas em armazém com transpaleteira',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1551',
    src: '/images/vagas/auxiliar-de-expedicao/insider-04-auxiliar-de-expedicao.webp',
    alt: 'Operador preparando carga com caixa em doca de expedição',
    width: 1000,
    height: 750,
  },
];

const ASSISTENTE_COMPRAS: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1552',
    src: '/images/vagas/assistente-de-compras/insider-01-assistente-de-compras.webp',
    alt: 'Profissional comparando propostas de fornecedores em mesa com documentos em branco',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1553',
    src: '/images/vagas/assistente-de-compras/insider-02-assistente-de-compras.webp',
    alt: 'Profissional conferindo pedido em sistema em monitor em escritório com prateleiras de materiais',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1554',
    src: '/images/vagas/assistente-de-compras/insider-03-assistente-de-compras.webp',
    alt: 'Profissional de compras reunida com fornecedor em sala de reunião com documentos',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1555',
    src: '/images/vagas/assistente-de-compras/insider-04-assistente-de-compras.webp',
    alt: 'Profissional controlando estoque em laptop em escritório com plantas',
    width: 1000,
    height: 750,
  },
];

const AUXILIAR_ADMINISTRATIVO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1556',
    src: '/images/vagas/auxiliar-administrativo/insider-01-auxiliar-administrativo.webp',
    alt: 'Auxiliar administrativo em rotina de escritório com documentos e computador',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1557',
    src: '/images/vagas/auxiliar-administrativo/insider-02-auxiliar-administrativo.webp',
    alt: 'Profissional administrativo em atendimento e organização de arquivos',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1558',
    src: '/images/vagas/auxiliar-administrativo/insider-03-auxiliar-administrativo.webp',
    alt: 'Auxiliar administrativo em planejamento de atividades em escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1559',
    src: '/images/vagas/auxiliar-administrativo/insider-04-auxiliar-administrativo.webp',
    alt: 'Auxiliar administrativo em conferência de relatórios e planilhas',
    width: 1000,
    height: 750,
  },
];

const ASSISTENTE_ADMINISTRATIVO_REMOTO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1560',
    src: '/images/vagas/assistente-administrativo-remoto/insider-01-assistente-administrativo-remoto.webp',
    alt: 'Profissional organizando pastas e documentos em mesa de home office',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1561',
    src: '/images/vagas/assistente-administrativo-remoto/insider-02-assistente-administrativo-remoto.webp',
    alt: 'Profissional com fone de ouvido em videochamada em laptop em home office',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1562',
    src: '/images/vagas/assistente-administrativo-remoto/insider-03-assistente-administrativo-remoto.webp',
    alt: 'Profissional planejando atividades escrevendo em caderno em home office',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1563',
    src: '/images/vagas/assistente-administrativo-remoto/insider-04-assistente-administrativo-remoto.webp',
    alt: 'Profissional conferindo relatórios com gráficos em mesa de home office',
    width: 1000,
    height: 750,
  },
];

const CONSULTOR_VENDAS_HIBRIDO: readonly VacancyGalleryImage[] = [
  {
    inventoryId: 'IMG-1564',
    src: '/images/vagas/consultor-de-vendas-hibrido/insider-01-consultor-de-vendas-hibrido.webp',
    alt: 'Profissional anotando pontos de reunião de vendas em caderno em mesa de escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1565',
    src: '/images/vagas/consultor-de-vendas-hibrido/insider-02-consultor-de-vendas-hibrido.webp',
    alt: 'Consultora demonstrando solução em laptop para cliente em escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1566',
    src: '/images/vagas/consultor-de-vendas-hibrido/insider-03-consultor-de-vendas-hibrido.webp',
    alt: 'Profissional analisando gráficos de vendas em laptop em escritório',
    width: 1000,
    height: 750,
  },
  {
    inventoryId: 'IMG-1567',
    src: '/images/vagas/consultor-de-vendas-hibrido/insider-04-consultor-de-vendas-hibrido.webp',
    alt: 'Consultora com fone de ouvido em atendimento remoto em escritório',
    width: 1000,
    height: 750,
  },
];

/**
 * Conjuntos por família de cargo, avaliados antes da categoria para separar
 * laminação de marcenaria/produção — ambas caem em `industria`, mas são
 * profissões distintas e não podem compartilhar as mesmas quatro fotos.
 * As entradas por slug exato vêm primeiro para que cada oportunidade de
 * produção tenha seu próprio acervo, sem colidir com o padrão genérico.
 */
export const VACANCY_GALLERY_BY_SLUG: readonly {
  slugPattern: RegExp;
  images: readonly VacancyGalleryImage[];
}[] = [
  { slugPattern: /^auxiliar-de-producao-oportunidade-1$/, images: PRODUCAO_1 },
  { slugPattern: /^auxiliar-de-producao-oportunidade-2$/, images: PRODUCAO_2 },
  { slugPattern: /^auxiliar-de-producao-oportunidade-3$/, images: PRODUCAO_3 },
  { slugPattern: /^desenvolvedor-react$/, images: DESENVOLVEDOR_REACT },
  { slugPattern: /^pintor(-i)?$/, images: PINTOR },
  { slugPattern: /^analista-de-sistemas-sr$/, images: ANALISTA_SISTEMAS_SR },
  {
    slugPattern: /^auxiliar-de-laminacao-poa-2026-11$/,
    images: AUXILIAR_LAMINACAO_POA_2026_11,
  },
  {
    slugPattern: /^eletricista-de-instalacao$/,
    images: ELETRICISTA_INSTALACAO,
  },
  { slugPattern: /^lider-de-producao$/, images: LIDER_PRODUCAO },
  { slugPattern: /^mecanico-industrial$/, images: MECANICO_INDUSTRIAL },
  { slugPattern: /^auxiliar-de-limpeza$/, images: AUXILIAR_LIMPEZA },
  { slugPattern: /^ajudante-geral$/, images: AJUDANTE_GERAL },
  { slugPattern: /^auxiliar-de-expedicao$/, images: AUXILIAR_EXPEDICAO },
  { slugPattern: /^assistente-de-compras$/, images: ASSISTENTE_COMPRAS },
  { slugPattern: /^auxiliar-administrativo$/, images: AUXILIAR_ADMINISTRATIVO },
  {
    slugPattern: /^assistente-administrativo-remoto$/,
    images: ASSISTENTE_ADMINISTRATIVO_REMOTO,
  },
  {
    slugPattern: /^consultor-de-vendas-hibrido$/,
    images: CONSULTOR_VENDAS_HIBRIDO,
  },
  {
    slugPattern: /^copeira$/,
    images: [
      {
        inventoryId: 'IMG-1568',
        src: '/images/vagas/copeira/insider-01-copeira.webp',
        alt: 'Copeira organizando xícaras e bandejas em copa de escritório',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^supervisor-facilities$/,
    images: [
      {
        inventoryId: 'IMG-1569',
        src: '/images/vagas/supervisor-facilities/insider-01-supervisor-facilities.webp',
        alt: 'Supervisor de facilities em reunião de alinhamento com equipe operacional',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^motorista$/,
    images: [
      {
        inventoryId: 'IMG-1570',
        src: '/images/vagas/motorista/insider-01-motorista.webp',
        alt: 'Motorista conferindo rota e documentos em painel de caminhão',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^portaria$/,
    images: [
      {
        inventoryId: 'IMG-1571',
        src: '/images/vagas/portaria/insider-01-portaria.webp',
        alt: 'Controlador de acesso monitorando catracas em entrada de edifício',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^recepcionista$/,
    images: [
      {
        inventoryId: 'IMG-1572',
        src: '/images/vagas/recepcionista/insider-01-recepcionista.webp',
        alt: 'Recepcionista organizando agenda e recebendo ligações em escritório',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^encanador$/,
    images: [
      {
        inventoryId: 'IMG-1573',
        src: '/images/vagas/encanador/insider-01-encanador.webp',
        alt: 'Encanador apertando conexão de tubo com chave grifo em instalação',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^jardinagem$/,
    images: [
      {
        inventoryId: 'IMG-1574',
        src: '/images/vagas/jardinagem/insider-01-jardinagem.webp',
        alt: 'Jardineiro regando plantas ornamentais em jardim de prédio comercial',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^auxiliar-de-producao$/,
    images: [
      {
        inventoryId: 'IMG-1575',
        src: '/images/vagas/auxiliar-de-producao/insider-01-auxiliar-de-producao.webp',
        alt: 'Operador preparando matéria-prima próximo a máquina injetora',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^auxiliar-de-rh$/,
    images: [
      {
        inventoryId: 'IMG-1576',
        src: '/images/vagas/auxiliar-de-rh/insider-01-auxiliar-de-rh.webp',
        alt: 'Auxiliar de RH organizando currículos em mesa de escritório',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^assistente-de-rh$/,
    images: [
      {
        inventoryId: 'IMG-1577',
        src: '/images/vagas/assistente-de-rh/insider-01-assistente-de-rh.webp',
        alt: 'Assistente de RH conduzindo entrevista de admissão em sala de reunião',
        width: 1000,
        height: 750,
      },
    ],
  },
  {
    slugPattern: /^analista-de-rh$/,
    images: [
      {
        inventoryId: 'IMG-1580',
        src: '/images/vagas/analista-de-rh/insider-01-analista-de-rh.webp',
        alt: 'Profissional de RH em entrevista com candidata em mesa com caderno e laptop',
        width: 1000,
        height: 750,
      },
      {
        inventoryId: 'IMG-1581',
        src: '/images/vagas/analista-de-rh/insider-02-analista-de-rh.webp',
        alt: 'Profissional de RH analisando currículos impressos em mesa com laptop',
        width: 1000,
        height: 750,
      },
      {
        inventoryId: 'IMG-1582',
        src: '/images/vagas/analista-de-rh/insider-03-analista-de-rh.webp',
        alt: 'Profissional de RH recebendo novo colaborador com tablet em escritório',
        width: 1000,
        height: 750,
      },
      {
        inventoryId: 'IMG-1583',
        src: '/images/vagas/analista-de-rh/insider-04-analista-de-rh.webp',
        alt: 'Equipe de RH em reunião de planejamento estratégico',
        width: 1000,
        height: 750,
      },
    ],
  },
  { slugPattern: /^zeladoria$/, images: [] },
  { slugPattern: /^facilities$/, images: [] },
  { slugPattern: /^limpeza$/, images: [] },
  { slugPattern: /^controle-de-acesso$/, images: [] },
  { slugPattern: /^mao-de-obra-efetiva$/, images: [] },
  { slugPattern: /^assessoria-rh$/, images: [] },
  { slugPattern: /^recrutamento-selecao$/, images: [] },
  { slugPattern: /^processo-de-rh$/, images: [] },
  { slugPattern: /laminacao|laminador/, images: LAMINACAO },
  { slugPattern: /marcenaria|marceneir|producao/, images: MARCENARIA },
];
