# J&S Empregos LTDA — links de Serviços da Home e microinterações de Vagas

## Intenção

Corrigir exclusivamente o destino do card “Limpeza” na Home e melhorar o feedback visual dos CTAs públicos de Vagas, preservando conteúdo, imagens, layout, rotas, lógica de candidatura, banco e demais módulos.

## Decisões confirmadas

- O card “Limpeza” representa o serviço publicado `faxina-diarista`.
- Controlador de Acesso, Portaria, Zeladoria e Jardinagem mantêm os slugs canônicos já confirmados no Supabase.
- A Home continua estática: não será adicionada uma consulta Supabase em runtime apenas para resolver cinco slugs estáveis.
- A microinteração de Vagas será implementada somente no CSS específico já existente, sem nova dependência nem mudança de markup.
- A correção da Home será mantida separada no manifesto da Release A.
- A melhoria dos CTAs de Vagas pertence apenas à `main` de desenvolvimento e não integra automaticamente a Release A.

## Abordagens consideradas

1. **Patches mínimos em Home e CSS de Vagas — escolhida.** Menor superfície de risco e preservação dos contratos atuais.
2. Consulta runtime de `public_services_v1` na Home — rejeitada porque adicionaria loading, fallback e dependência de rede a uma seção editorial estática.
3. Novo componente React de CTA — rejeitada porque exigiria alterar markup e mais arquivos protegidos sem necessidade.

## Arquivos autorizados

### Home

- `src/pages/Home.tsx`: alterar apenas o slug do card “Limpeza”.
- `e2e/home-service-links.spec.ts`: ajustar e completar os testes dos cinco cards.

### Vagas

- `src/components/vagas/vacancy-portal.css`: adicionar estados visuais localizados aos CTAs existentes.
- Um teste novo e específico de contrato CSS, caso necessário, sem alterar testes congelados existentes.

Nenhum outro arquivo de Vagas fica autorizado por esta especificação.

## Comportamento dos CTAs

- Estado normal dourado institucional.
- Hover com preenchimento marrom institucional em transição suave de 250–400 ms.
- Texto com contraste acessível no hover.
- Elevação discreta de 2 px e sombra moderada.
- Estado ativo com escala sutil.
- `focus-visible` claramente perceptível.
- Feedback aplicável a toque sem depender exclusivamente de hover.
- `prefers-reduced-motion` remove deslocamento, escala e transição animada.
- Aplicação localizada a `.jse-vp__button--primary` e `.jse-vp__card-apply`, sem alterar botões globais.

## Testes e critérios de aceite

- TDD: testes devem falhar pela ausência do novo contrato antes do código de produção.
- Os cinco cards da Home devem abrir as rotas canônicas e responder sem 404.
- Limpeza deve navegar para `/servicos/faxina-diarista`.
- Os outros quatro destinos devem permanecer inalterados.
- Os CTAs devem preservar `href`, handlers e nomes acessíveis.
- TypeScript, ESLint focado, testes de navegação e build devem ser executados.
- Validação em navegador deve cobrir mouse, teclado, estado ativo, viewport móvel e reduced motion.
- Footer, Navbar, imagens, textos, layouts, Supabase e demais arquivos protegidos devem permanecer inalterados.

## Governança

Não executar commit, push, deploy, migration ou alteração remota. Interromper se houver nova modificação concorrente nos arquivos autorizados ou qualquer mudança fora do escopo.
