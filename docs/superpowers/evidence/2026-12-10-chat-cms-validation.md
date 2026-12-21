# Validação dirigida de chat e publicação — 2026-12-10

## Escopo

Validação local da árvore existente. Nenhuma alteração foi feita em produção, no banco remoto, em secrets ou no módulo congelado de Vagas.

## Evidências executadas

| Verificação                                                          |                                                                                                                                                             Resultado | Classificação                                    |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------: | ------------------------------------------------ |
| Chat guiado, chat humano, normalizador, schema e contrato de handoff |                                                                                                                           5 arquivos de teste aprovados; 55/55 testes | REAL — nível de componente/contrato              |
| TypeScript                                                           |                                                                                                                             `npm.cmd run typecheck` saiu com código 0 | REAL — compilação estática                       |
| CTA de cadastro sem IA                                               |                     Login, cadastro, vagas, retorno ao menu e atendimento humano estão definidos no fluxo determinístico; o teste confirmou um único botão de retorno | REAL — falta percurso browser completo           |
| Sala humana atribuída                                                |                                                                                        Sala ativa com agente atribuído exibe `Em atendimento`, não `Atendente online` | REAL — sem prova de presença online              |
| Persistência de mensagem com falha                                   |                                                                                                 O lock de envio é liberado e o texto é restaurado para nova tentativa | REAL — teste de integração remota ainda pendente |
| Atendimento → operador → ticket                                      | O caminho atual cria `chat_rooms`/`chat_messages` e encaminha `handoff` ao n8n; não há vínculo comprovado com `support_tickets` nem protocolo retornado pelo servidor | PARCIAL / NO-GO para homologação final           |
| CMS → artefatos servidos                                             |              O CMS chama `/api/seo-generate` ao publicar; `seo:validate` encontrou 79 erros, incluindo HTML prerenderizado ausente em `dist` e somente 1 HTML servido | PARCIAL / NO-GO para publicação comprovada       |

## Comandos e resultados

```text
npx.cmd vitest run src/components/ui/ChatWidget.test.tsx src/components/ui/HumanChatWidget.test.tsx src/lib/chat-response-normalizer.test.ts src/lib/chat-schema.test.ts src/lib/handoff-contract.test.ts --pool=threads --maxWorkers=1 --reporter=dot
exit code: 0 — 5 arquivos, 55 testes aprovados

npm.cmd run typecheck
exit code: 0

npm.cmd run seo:validate
exit code: 1 — 79 erros; coverage: sitemapUnique=67, prerenderTotal=67, distHtml=1
```

## Lacunas comprovadas

### Publicação automática

O endpoint local em `server.js` executa o gerador e o gerador escreve em `public/`. O proxy de `/api` está configurado no Vite para desenvolvimento. Não foi encontrada evidência de que a chamada atual reconstrua ou atualize o `dist` efetivamente servido por uma implantação estática. Portanto, uma resposta HTTP bem-sucedida não é suficiente para aprovar a publicação.

Além disso, a geração não comprova, por si só, a autorização do tenant no endpoint. O conjunto público precisa continuar sendo resolvido pelo backend/repositório existente antes de qualquer desenho de produção.

### Atendimento humano e ticket

O caminho ativo foi identificado: frontend → `sendToN8n` → `handoff` (API local ou Edge Function) → `N8N_WEBHOOK_URL`. Isso confirma que n8n é dependência do handoff atual, mas não é requisito do OAuth.

O código local ainda não comprova que esse caminho cria um `support_ticket`, devolve o protocolo persistido e faz o painel localizar o mesmo registro. Sem ambiente isolado, contas com perfis distintos e persistência autorizada para teste, o percurso visitante → fila → operador → resposta → ticket permanece não homologado.

### OAuth

Não foi encontrada chamada de n8n no caminho de autenticação Google/Supabase. O teste end-to-end continua não executado por depender de configuração/conta OAuth válida; isso deve ser reportado separadamente do handoff.

## Próximo gate

Para fechar a homologação sem alterar a arquitetura congelada, é necessário um ambiente de teste autorizado com:

1. Supabase não produtivo ou dados de teste explicitamente permitidos;
2. contas de visitante e operador com perfis distintos;
3. execução do backend/Edge e do destino de handoff configurados;
4. um mecanismo de publicação que reconstrua ou substitua os arquivos realmente servidos em `dist`.

Sem esses recursos, o estado correto é `PENDENTE`, não aprovado.
