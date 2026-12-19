type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
};

type ModelContext = {
  registerTool?: (tool: WebMcpTool) => void | Promise<void>;
};

export function registerPublicWebMcpTools(): void {
  if (typeof navigator === 'undefined') return;

  const modelContext = (
    navigator as Navigator & { modelContext?: ModelContext }
  ).modelContext;
  if (!modelContext?.registerTool) return;

  void modelContext.registerTool({
    name: 'jsempregos_public_pages',
    description: 'Lista páginas públicas oficiais da J&S Empregos LTDA.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    execute: async () => ({
      pages: [
        { title: 'Página inicial', url: '/' },
        { title: 'Sobre a J&S Empregos', url: '/sobre' },
        { title: 'Serviços', url: '/servicos' },
        { title: 'Vagas', url: '/vagas/' },
        { title: 'Trabalhe Conosco', url: '/trabalhe-conosco' },
        { title: 'Onde Atuamos', url: '/onde-atuamos' },
        { title: 'Perguntas frequentes', url: '/faq' },
        { title: 'Contato', url: '/contato' },
      ],
    }),
  });
}
