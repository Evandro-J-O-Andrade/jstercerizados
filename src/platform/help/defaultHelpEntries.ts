import type { HelpEntryBinding } from './contracts';

/**
 * Mapa editorial local de ajuda (Fase A — sem banco).
 * Conteúdo documentado, compatível com operações comprovadas no código.
 * Não é mock de banco nem fonte de verdade publicada; serve até a Fase B.
 */
export const defaultHelpEntries: HelpEntryBinding[] = [
  {
    entry: {
      id: 'help-empresas-cadastro-pagina',
      slug: 'empresas-cadastro-pagina',
      title: 'Cadastro de Empresa',
      summary: 'Orienta o preenchimento do cadastro de empresa cliente.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Para que serve',
          content:
            'Use esta página para cadastrar empresas clientes, parceiros e fornecedores da J&S Empregos LTDA.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'list',
          title: 'Campos principais',
          content: 'Razão social, CNPJ, unidade, segmento e responsável.',
          order: 2,
        },
        {
          id: 'b3',
          kind: 'nextStep',
          title: 'Após salvar',
          content:
            'A empresa fica disponível para vinculação em contratos e ordens de serviço.',
          order: 3,
        },
      ],
      updatedAt: '2024-01-01T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'empresas',
      routePattern: '/dashboard/empresas',
      viewKey: 'list',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['empresas.read'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-empresas-cnpj-campo',
      slug: 'empresas-cnpj-campo',
      title: 'Campo CNPJ',
      summary: 'Informe o CNPJ da empresa com 14 dígitos numéricos.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Formato',
          content:
            'Digite apenas números, sem máscara. Exemplo: 00000000000100.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'requirement',
          title: 'Obrigatório',
          content: 'Campo de preenchimento obrigatório para cadastro.',
          order: 2,
        },
      ],
      updatedAt: '2024-01-01T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'empresas',
      routePattern: '/dashboard/empresas',
      formKey: 'cadastro-empresa',
      fieldKey: 'cnpj',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['empresas.read'],
    published: true,
    priority: 10,
  },
  {
    entry: {
      id: 'help-recrutamento-match-pagina',
      slug: 'recrutamento-match-pagina',
      title: 'Match Candidato × Vaga',
      summary: 'Como associar um candidato a uma vaga aberta.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Finalidade',
          content:
            'Use esta tela para fazer o match entre um candidato cadastrado e uma vaga disponível.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'nextStep',
          title: 'Após salvar',
          content:
            'O match gera um agendamento de entrevista para o recrutador.',
          order: 2,
        },
      ],
      updatedAt: '2024-01-01T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'recrutamento',
      routePattern: '/dashboard/recrutamento',
      viewKey: 'list',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['recrutamento.read'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-operacoes-os-pagina',
      slug: 'operacoes-os-pagina',
      title: 'Ordem de Serviço',
      summary: 'Como criar e acompanhar ordens de serviço.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Finalidade',
          content:
            'Use esta tela para criar ordens de serviço e checklists de execução.',
          order: 1,
        },
      ],
      updatedAt: '2024-01-01T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'operacoes',
      routePattern: '/dashboard/operacoes',
      viewKey: 'list',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['operacoes.read'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-integracoes-dashboard',
      slug: 'integracoes-dashboard',
      title: 'Painel de Integrações',
      summary:
        'Entende os indicadores de conexões, eventos, webhooks e sincronizações.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Para que serve',
          content:
            'Reúne os indicadores operacionais das integrações do tenant, todos derivados do Supabase.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'list',
          title: 'Indicadores',
          content:
            'Conexões por status, eventos por status, webhooks não processados, erros não resolvidos e eventos de domínio pendentes.',
          order: 2,
        },
        {
          id: 'b3',
          kind: 'source',
          title: 'Fonte dos dados',
          content:
            'integration_connections, integration_events, integration_webhooks, integration_sync_runs, integration_errors e domain_events.',
          order: 3,
        },
      ],
      updatedAt: '2026-11-13T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'integracoes',
      routePattern: '/dashboard/integracoes',
      viewKey: 'dashboard',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['integrations.manage'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-integracoes-credenciais',
      slug: 'integracoes-credenciais',
      title: 'Credenciais de integração',
      summary: 'Por que segredos nunca aparecem na tela de conexões.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'requirement',
          title: 'Regra de segurança',
          content:
            'Ciphertext e key_uri ficam em integration_credentials, acessível apenas por service_role (policy deny_all para authenticated).',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'troubleshoot',
          title: 'Não consegue ver a credencial?',
          content:
            'É o comportamento esperado: a rotação e a leitura de segredos são operações exclusivas do servidor.',
          order: 2,
        },
      ],
      updatedAt: '2026-11-13T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'integracoes',
      routePattern: '/dashboard/integracoes/conexoes',
      viewKey: 'connections',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['integrations.manage'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-integracoes-email',
      slug: 'integracoes-email',
      title: 'E-mail — estrutura pendente',
      summary: 'Explica por que a área de e-mail ainda não lista registros.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'Situação',
          content:
            'As tabelas email_templates e email_messages não possuem migration no projeto; nenhum dado é exibido para não simular envios.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'nextStep',
          title: 'Como habilitar',
          content:
            'Criar migration versionada com tenant_id, FKs, constraints e RLS; implementar envio com service_role e idempotência; configurar o provedor no servidor.',
          order: 2,
        },
      ],
      updatedAt: '2026-11-13T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'integracoes',
      routePattern: '/dashboard/integracoes/email',
      viewKey: 'email',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: ['integrations.manage'],
    published: true,
    priority: 2,
  },
  {
    entry: {
      id: 'help-media-importar-artigos-cms',
      slug: 'media-importar-artigos-cms',
      title: 'Importar artigos aprovados para o CMS',
      summary:
        'Importa apenas os seis artigos originais do catálogo versionado.',
      bodyBlocks: [
        {
          id: 'b1',
          kind: 'text',
          title: 'O que será importado',
          content:
            'O catálogo de origem contém seis artigos aprovados. A importação preserva blocos, imagens, ALT, galeria, autoria editorial, datas, palavras-chave, categoria e slug no envelope editorial do CMS.',
          order: 1,
        },
        {
          id: 'b2',
          kind: 'requirement',
          title: 'Permissões e conflitos',
          content:
            'A operação usa a sessão autenticada atual e as políticas RLS do banco. Requer permissão para criar categorias, criar artigos e publicar. Se um slug já existir com conteúdo diferente, ele não será sobrescrito.',
          order: 2,
        },
        {
          id: 'b3',
          kind: 'troubleshoot',
          title: 'Após a importação',
          content:
            'A confirmação do CMS não comprova rebuild SEO. O worker precisa confirmar uma execução real antes de declarar sitemaps, CSV ou HTML prerender atualizados.',
          order: 3,
        },
      ],
      updatedAt: '2026-12-18T00:00:00Z',
      version: 1,
    },
    target: {
      cellId: 'media',
      routePattern: '/dashboard/media',
      actionKey: 'import-blog-catalog',
    },
    scope: 'global',
    locale: 'pt-BR',
    requiredPermissionKeys: [],
    published: true,
    priority: 20,
  },
];
