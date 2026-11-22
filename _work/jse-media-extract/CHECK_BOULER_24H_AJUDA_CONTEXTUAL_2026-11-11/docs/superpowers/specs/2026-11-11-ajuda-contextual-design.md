# CHECK BOULER 24H — Central de Ajuda Contextual (Especificação)

**Estado:** desenho funcional aprovado em conversa; implementação local e banco ainda não executados.  
**Data:** 2026-11-11. **Projeto:** J&S Empregos / `jstercerizados`.  
**Objetivo:** orientar usuários em cada célula, página, CRUD, formulário, campo e ação, sem redirecioná-los ao FAQ público nem perder o trabalho não salvo.

## Decisão e alternativas consideradas

1. **Somente mini-landing:** permite conteúdo extenso e vídeo, mas troca de rota pode desmontar um formulário com alterações não salvas.
2. **Somente drawer lateral:** excelente para consulta imediata, mas inadequado para cursos e tutoriais longos.
3. **Híbrido — aprovado:** ajuda lateral como interação padrão, mais página de tutorial interna ou AVA para aprofundamento. No mobile, drawer responsivo em tela cheia **sem navegar para outra rota**. O botão de ajuda pertence ao contexto atual e não à área pública de FAQ.

O modelo híbrido atende usuários de RH, Recrutamento, Empresas, Serviços, Operações, Financeiro, Admin Master, Candidato e demais células, sem duplicar um FAQ inteiro por módulo.

## Estado efetivo observado no `main` publicado (`bc505959`)

- `src/shell/AdminHeader.tsx`: botão `Bell` com `aria-label="Notificações"` e sem `onClick` no código inspecionado. **Preservar sua semântica**; adicionar trigger próprio `CircleHelp`, nunca reutilizar o sino.
- `src/components/layout/FloatingHelpWidgets.tsx`: acessibilidade, chat IA e chat humano do **site público**. Retorna `null` nas rotas internas; os testes confirmam a separação. Não duplicar nem mover esses widgets para o dashboard.
- `src/modules/ava/pages/AvaTutorialPage.tsx` e `src/modules/ava/routes/AvaRoutes.tsx`: tutorial por slug, etapas, FAQ e vídeo; devem ser a origem canônica do treinamento prolongado, preservando `ava.read`.
- `src/shell/AdminShell.tsx`, `src/shell/AdminModuleLayout.tsx`, `src/components/modules/ModulePage.tsx` e `src/shared/crud/ModulePage.tsx`: pontos de inspeção para integração de contexto sem criar outro shell ou outro CRUD.
- Existem 26 células canônicas. A ajuda é um **recurso transversal**, não uma 27ª célula. A gestão editorial pode ser ofertada por uma rota filha de `configuracoes-saas`/AVA após auditoria de ownership, permissões e rotas reais.
- O repositório do Windows possui alterações concorrentes não commitadas; este workspace temporário não contém o checkout. Nenhum código do projeto foi editado por esta especificação.

## Experiência do usuário

### Nível 1 — `Tem dúvidas?` / drawer

- No dashboard, botão de `CircleHelp` no header, mais ajuda pontual em formulários/campos de alto atrito; **não** sobrepor ou substituir notificações.
- O drawer inicia no tópico mais específico que corresponde à página/formulário/campo/ação atual; mostra título, finalidade, como preencher, exemplos, requisitos, pré-requisitos, solução de erros, próximo passo e fonte/versão da instrução.
- Permite trocar seções dentro do painel, expandir etapas e abrir tutorial completo. Conteúdo não publicado ou não autorizado não é exibido.
- **A rota e o componente do formulário continuam montados.** Fechar/abrir ajuda, clicar fora, pressionar Escape ou mudar o foco não apaga nem submete campos.
- Desktop: painel à direita, aproximadamente 360–440px, sem criar nova sidebar fixa. Mobile: sheet/full-screen overlay com título e botão Fechar; formulário continua preservado por baixo.
- Acessibilidade: `aria-label`, foco inicial e restaurado ao fechar, teclado, rolagem contida, `prefers-reduced-motion`, contraste dark/light e ícones Lucide.

### Nível 2 — tutorial completo / AVA

- Abre artigo interno autorizado (`/dashboard/ajuda/:slug` se rota confirmada) ou um tutorial canônico AVA (`/dashboard/ava/:slug`), com sumário, etapas, mídia permitida e CTA "Voltar ao trabalho".
- **Não presumir que `navigate(-1)` preserva o rascunho.** Até existir persistência de rascunhos verificada por domínio, abrir página longa em nova aba/janela, mantendo o formulário de origem montado na aba original. Se for obrigatório navegar na mesma aba, oferecer salvamento de rascunho seguro e confirmação de alterações pendentes antes de desmontar a tela.
- Rota de retorno é interna e allowlisted; nunca confiar em `returnTo` arbitrário da query (open redirect). URL/contexto não contêm CPF, telefone, dados sensíveis nem valores do formulário.

## Contrato de resolução de contexto (TS, proposta a validar)

```ts
export type HelpTarget = {
  cellId: string;         // id do CellRegistry, não label visível
  routePattern: string;   // rota canônica registrada, sem dados pessoais
  viewKey?: string;       // ex. list, detail, create, edit
  formKey?: string;       // id estável de formulário
  fieldKey?: string;      // chave estável da definição de campo
  actionKey?: string;     // save, upload, approve, match, publish...
};

export type HelpSessionContext = HelpTarget & {
  tenantId: string | null;
  locale: 'pt-BR' | string;
  roleKeys: string[];
  permissionKeys: string[];
};

export interface HelpEntry {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyBlocks: readonly HelpBlock[]; // whitelist/Zod, sem HTML executável
  tutorialSlug?: string;
  updatedAt: string;
  version: number;
}
```

Ordem de resolução: `fieldKey` > `actionKey` > `formKey` > `routePattern/viewKey` > `cellId` > orientação geral. Em cada especificidade, preferir publicação válida do tenant e idioma; caso contrário, conteúdo global autorizado. **Escopo de tenant, papel e permissão é aplicado no servidor/RLS e revalidado no cliente.** Um fallback jamais transforma conteúdo privado em público.

Chaves de campos devem vir da configuração tipada dos formulários; não inferir contexto por `placeholder`, texto de botão, posição no DOM ou traduções visíveis.

## Modelo de conteúdo Database-Driven (proposta, NÃO aplicar SQL)

Antes de criar objetos, reconciliar `page_templates`, AVA, `media_assets`, CMS futuro, permissões e schema remoto em leitura autorizada. Entidades candidatas:

- `help_entries`: tenant opcional (global/override), slug, título, resumo, idioma, estado `draft/published/archived`, versão publicada, autoria, datas e blocos validados.
- `help_bindings`: vínculos estáveis por célula, rota, formulário, campo ou ação; prioridade, perfil/permission gate e relação com entrada.
- `help_entry_versions`: revisão, publicação, histórico e rollback de conteúdo.
- `help_feedback` (fase posterior): utilidade da ajuda, sem dados pessoais nem capturas automáticas dos formulários.
- `media_assets` existente para imagens e anexos; `AVA` existente para tutorial/vídeo por slug/ID, conforme contratos realmente disponíveis.

As tabelas exatas, colunas, FKs, índices, funções, RLS, grants e migrações exigem confronto com o banco efetivo e aprovação específica. Conteúdo do DB é **dados**, não React arbitrário nem JavaScript. O renderer usa blocos/componentes registrados e props validadas por Zod.

## Segurança e governança

- Multi-tenant real, permissões por recurso/ação, RLS fail-closed. ROOT não torna publicável orientação privada.
- Painéis só mostram ajuda cuja operação subjacente seja acessível ao usuário; não expor instruções internas de Admin Master para candidato.
- Abertura da ajuda jamais executa operação de negócio, salva formulário ou promove status.
- Nenhum dado sensível de formulário em URL, log, métricas ou `localStorage` comum. Rascunhos persistidos exigem contrato/RLS próprio.
- Sem caminhos globais hardcoded para clientes: ajuda segue contexto efetivo do `CellRegistry`, `DispatcherMaster`, tenant e rota.
- Mídia pública via URLs canônicas; privada via acesso autorizado e URL assinada pelo fluxo Bunker, sem expor keys/paths sensíveis.
- Conteúdo editorial versionado com autor, publicação, revisão e trilha de auditoria; sem HTML remoto executável.
- Não alterar layout do site público, `FloatingHelpWidgets` público, sidebar única, sino de notificações, regra das 26 células, Supabase remoto ou migrations sem aprovação.

## Estados e casos de falha

1. Carregando instrução (L1 discreto no drawer).
2. Orientação encontrada e publicada.
3. Nenhuma instrução publicada: mensagem honesta "Ainda não há orientação para esta ação" + ligação à central AVA se autorizado; não inventar passos.
4. Fonte temporariamente indisponível: erro amigável com retry; formulário continua utilizável.
5. Sem permissão: não abrir conteúdo restrito nem expor parte do título.
6. Contexto muda com painel aberto: atualizar ajuda, sem interferir no formulário.
7. Saída do tutorial: voltar com segurança à rota autorizada; preservar rascunho por aba original ou salvamento comprovado.

## Critérios de aceite

- Abertura/fechamento da ajuda preserva 100% dos valores não salvos de um formulário React Hook Form controlado.
- Ajuda por campo funciona por chave estável, incluindo upload de documento, match de candidato, criação de empresa e pedido de orçamento.
- Transição entre células/tenants não mostra conteúdo anterior de outro contexto; usuário sem permissão não vê instruções de gestão.
- Painel desktop/mobile, dark/light, foco/teclado/Escape, leitores de tela e teste sem dados.
- Link de tutorial AVA respeita `ava.read`, slug válido, `not found` honesto e retorno protegido.
- Header mantém notificação existente separada da ajuda, sem duplicar layout nem `FloatingHelpWidgets` público.
- Testes de resolução, UI, rota, form-state, auth/tenant e render de erro; `tsc`, ESLint e build validados no worktree real.
- Sem falso CTA, sem mock de banco, sem commit/push/deploy/migration remota antes de autorização explícita.

## Fases de entrega

**Fase A (local e verificável):** contexto tipado, resolver por rota/célula/field, drawer universal, botão no AdminHeader, ligação segura ao AVA, exemplos de ajuda para fluxos confirmados, testes.

**Fase B (após reconciliação DB aprovada):** repository e migração versionada de conteúdo/vínculo/versão, RLS, editor de ajuda no módulo proprietário, publicação e override por tenant.

**Fase C:** instrumentação de utilidade, recomendações de artigos, integração com assistente IA aprovada separadamente. Não misturar chatbot público e ajuda interna neste MVP.
