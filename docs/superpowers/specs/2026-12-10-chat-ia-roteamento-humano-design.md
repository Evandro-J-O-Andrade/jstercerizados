# Design — Chat IA, roteamento e comunicação humana

**Data:** 2026-12-10
**Status:** aguardando aprovação do proprietário
**Escopo inicial:** site público e área autenticada do sistema

## Intenção

Evoluir os chats da J&S Empregos LTDA para três responsabilidades claras:

1. **IA/LLM:** responder dinamicamente sobre o site, serviços e funcionalidades do sistema usando conteúdo autorizado e real.
2. **Chatbot institucional:** fazer triagem, apresentar opções e encaminhar a pessoa para o destino correto.
3. **Chat humano interno:** permitir comunicação persistente entre usuários autorizados e equipe dentro do sistema, com experiência semelhante a uma rede social interna.

## Objetivos

- Manter uma entrada pública simples para dúvidas de candidatos e empresas.
- Separar visual e tecnicamente IA, triagem e atendimento humano.
- Reutilizar `ChatWidget`, `HumanChatWidget`, `sendChatRequest`, Edge Functions e Realtime existentes.
- Fazer a IA responder somente com contexto permitido, sem inventar vagas, salários, dados de candidatos ou regras do sistema.
- Respeitar tenant, RBAC, RLS, auditoria e autorização no backend.
- Preparar salas humanas individuais, em grupo e por setor, com histórico, presença, notificações e estado da conversa.

## Não objetivos da primeira entrega

- Não alterar o módulo público de Vagas, seus componentes, CSS, ativos, slugs ou rotas.
- Não alterar o footer ou a identidade `J&S Empregos LTDA`.
- Não criar uma rede social pública aberta.
- Não permitir que a IA leia automaticamente dados administrativos ou conversas humanas privadas.
- Não integrar WhatsApp, n8n, SMTP ou produção sem contratos e autorização específicos.
- Não criar tabelas ou migrations antes da reconciliação do schema real do Supabase.

## Abordagens consideradas

### A. Um widget com três modos explícitos

O visitante escolhe Bot, IA ou Humano no mesmo painel. É simples para descobrir, mas mistura escopos públicos e internos e aumenta o risco de confundir triagem com conversa persistente.

### B. Produtos separados com roteador central — escolhida

O site público oferece chatbot e IA dinâmica, com escalonamento para humano. A área autenticada possui o chat humano interno como produto próprio. Um contrato de roteamento comum decide o próximo destino, sem duplicar o shell ou os serviços.

Essa abordagem preserva melhor os limites de segurança e reutiliza o que já existe.

### C. IA participante das salas humanas

A IA entra em conversas internas para resumir, sugerir respostas ou buscar informações. É útil depois, mas exige escopos, auditoria, retenção e controles de exposição mais complexos.

## Arquitetura escolhida

```text
Site público
  ↓
Chatbot institucional / triagem
  ├─ dúvida conhecida → resposta determinística + link seguro
  ├─ pergunta aberta → IA/LLM contextual
  ├─ baixa confiança ou pedido explícito → handoff humano
  └─ ação de negócio → rota/formulário existente

Área autenticada
  ↓
Chat humano interno
  ├─ conversa direta
  ├─ grupo/setor
  ├─ presença e notificações
  ├─ histórico autorizado
  └─ auditoria e isolamento por tenant
```

## Fluxo da IA pública

1. O cliente envia a mensagem ao cliente existente `sendChatRequest`.
2. A Edge Function `chat` valida origem, payload, limite e contexto.
3. Um roteador classifica a intenção e decide entre resposta determinística, busca na base autorizada, LLM ou handoff.
4. A LLM recebe apenas o histórico necessário e uma base de conhecimento controlada.
5. A resposta volta em contrato único `{ ok, reply }`, com ações estruturadas quando houver links ou encaminhamento.
6. Falhas são recuperáveis e nunca prometem atendimento humano sem confirmação de encaminhamento.

## Base de conhecimento

A primeira versão deve usar dados reais já disponíveis no projeto: conteúdo institucional, serviços, FAQ e metadados públicos. Vagas devem continuar sendo consultadas pelo caminho canônico já homologado, sem copiar dados nem alterar o módulo congelado. Dados administrativos e de candidatos ficam fora da IA pública por padrão.

## Chat humano interno

O chat humano será separado do fluxo público de IA e usará as estruturas existentes como ponto de partida. Antes de implementar, será feita a reconciliação entre:

```text
Interface → hook/context → repository/service → Edge/RPC → Supabase → RLS
```

O contrato final deverá suportar sala, participantes, mensagens, status, presença e notificações. O acesso será sempre validado no backend/banco; `localStorage` ou identificadores fornecidos pelo navegador não serão considerados prova de autorização.

## Conflitos documentais e estado atual

| Documento/arquivo                                     | Contexto                | Conflito                                                            | Decisão                                                        |
| ----------------------------------------------------- | ----------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- |
| `docs/SITE-JS-TERCEIRIZADOS/06-CHAT-E-ATENDIMENTO.md` | Especificação histórica | Descreve `visitor_id`, `subject` e um schema simplificado           | Usar como intenção funcional, não como schema de criação       |
| `levantamento_estrutural_chat.md`                     | Auditoria estrutural    | Registra divergência entre contratos do código e schema real        | Fazer reconciliação antes de migrations                        |
| `supabase/functions/chat/index.ts`                    | Estado local            | Já chama OpenRouter/Gemini e mantém segredo no servidor             | Reutilizar, endurecer contrato e adicionar roteamento/contexto |
| `src/components/ui/ChatWidget.tsx`                    | Estado local            | Mistura fluxo guiado e chamada de IA                                | Separar apresentação, roteamento e transporte gradualmente     |
| `HumanChatWidget` + `create-chat-room`                | Estado local            | Há criação de sala, mas o contrato ainda usa workaround de `status` | Não expandir antes de confirmar tabelas, RLS e fluxo real      |

## Segurança obrigatória

- Nenhuma chave de LLM no bundle ou em `VITE_*`.
- Validação de origem, autenticação quando aplicável, rate limit e limites de tamanho.
- Prompt fixo no servidor; conteúdo do usuário não pode sobrescrever regras do sistema.
- Redação de segredos e PII em logs.
- RLS e autorização por tenant/participante para salas e mensagens.
- Negação por padrão para dados administrativos, candidatos e conversas privadas.
- Evidência positiva e negativa para acesso público, acesso cruzado entre tenants e escalonamento.

## Fases propostas

1. **Reconciliação:** confirmar schema, RLS, rotas e contratos existentes; não escrever banco.
2. **Roteador:** extrair o roteamento do `ChatWidget` e formalizar os destinos Bot, IA, Humano e ação.
3. **IA contextual:** conectar fontes autorizadas e respostas estruturadas, com testes de alucinação e fallback.
4. **Chat interno:** corrigir e consolidar sala, participantes, mensagens, presença, notificações e histórico.
5. **Validação:** typecheck, lint, testes focados, testes de autorização e evidências de não regressão.
6. **Extensões posteriores:** IA assistiva em salas humanas, somente com permissões e auditoria aprovadas.

## Critérios de aceite

- Uma dúvida pública conhecida é respondida pelo conteúdo autorizado.
- Uma pergunta aberta chega à IA sem expor segredo ou dado administrativo.
- Baixa confiança encaminha para atendimento humano com confirmação real.
- O usuário não consegue ler ou escrever em sala de outro tenant/participante.
- O histórico humano persiste e é atualizado em tempo real para participantes autorizados.
- Falhas não exibem sucesso falso nem perdem a possibilidade de retry.
- O módulo de Vagas, footer e identidade permanecem inalterados.

## Decisões pendentes para a implementação

- Quais perfis podem criar conversas internas diretas, grupos e canais por setor?
- O chat interno deve começar apenas para usuários autenticados ou também incluir convidados com uma sala limitada?
- Quais fontes administrativas, se houver, poderão ser consultadas pela IA e para quais perfis?
