type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
};

type ModelContext = {
  registerTool?: (tool: WebMcpTool) => void | Promise<void>;
};

const registeredContexts = new WeakSet<object>();

export function registerPublicWebMcpTools(): void {
  if (typeof navigator === 'undefined' || typeof document === 'undefined')
    return;

  const documentContext = (
    document as Document & { modelContext?: ModelContext }
  ).modelContext;
  const navigatorContext = (
    navigator as Navigator & { modelContext?: ModelContext }
  ).modelContext;
  const modelContext = documentContext || navigatorContext;
  if (!modelContext?.registerTool) return;
  if (registeredContexts.has(modelContext)) return;
  registeredContexts.add(modelContext);

  void Promise.resolve(
    modelContext.registerTool({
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
    }),
  ).catch(() => {
    // WebMCP is optional browser capability; a failed registration must not
    // break the public application or expose a fake fallback tool.
  });
}
