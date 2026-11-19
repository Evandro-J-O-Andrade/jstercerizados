# Portal de Vagas e Candidatura Real — Design

## Intenção

Consolidar o portal premium de vagas já existente e substituir o fluxo que apenas prepara uma conversa no WhatsApp por uma candidatura autenticada, persistida e rastreável no Supabase.

## Estado confirmado

- `/vagas` já possui composição editorial, busca, filtros, categorias, cards, estados assíncronos e conteúdo de carreira.
- `/vagas/:slug` já possui mini landing, imagens por vaga/categoria, SEO `JobPosting`, empresa autorizada, vagas relacionadas e compartilhamento.
- `JobApplicationForm` não cria registro em `applications`; ele apenas abre o WhatsApp e apresenta um estado honesto de mensagem preparada.
- O Supabase real possui `applications` e políticas de candidatura própria para usuário autenticado e membro do tenant.
- O bucket histórico `curriculos` não existe. O bucket privado existente é `private-documents`, mas o contrato de Storage e as policies para currículo ainda não estão reconciliados.
- `candidate_documents` e `consents` no banco real divergem do serviço legado `src/services/candidates.ts`.

## Abordagens consideradas

### 1. Manter WhatsApp como única candidatura

Rejeitada como fluxo único. Não produz protocolo, não persiste `applications` e não permite acompanhamento no portal. Permanece como alternativa explícita e não persistente para visitantes sem conta.

### 2. Permitir candidatura anônima diretamente pelo navegador

Rejeitada. A RLS exige identidade, membership e titularidade; ampliar acesso anônimo ou usar `service_role` no frontend violaria o modelo de segurança.

### 3. Candidatura autenticada usando a infraestrutura canônica

Escolhida. O visitante entra ou cria a conta, retorna à vaga, o sistema resolve `person`, tenant e candidato, verifica duplicidade e cria `applications`. O WhatsApp fica como ação opcional posterior, nunca como prova de candidatura.

## Fluxo escolhido

1. A vaga pública é carregada por ID/slug real e precisa continuar publicável.
2. Usuário não autenticado recebe CTA para entrar ou criar conta e um formulário alternativo com dados mínimos para preparar uma conversa no WhatsApp de Seleção. Esse caminho não gera protocolo nem registro em `applications`.
3. Usuário autenticado precisa ter pessoa, tenant explícito e cadastro de candidato pertencente à sessão.
4. O sistema verifica candidatura existente para `candidate_id + job_id + tenant_id`.
5. O registro é criado em `applications` com `person_id`, `source = site` e texto de apresentação opcional.
6. O sucesso só aparece após o Supabase devolver o registro persistido.
7. O protocolo usa o ID real da candidatura sem expor IDs em URLs públicas ou mensagens sociais.
8. O WhatsApp de Seleção J&S permanece como alternativa para visitantes. A mensagem inclui nome, e-mail, telefone, cidade/UF, preferência contratual, experiência, apresentação e URL canônica da vaga.
9. O currículo do visitante é anexado manualmente dentro do WhatsApp; `wa.me` não transporta arquivos e a página não simula upload.

## Upload e consentimento

Upload novo não integra esta fatia. A interface deve explicar que o currículo do perfil será usado e encaminhar o usuário para completar o perfil quando necessário. O gate posterior precisa reconciliar `private-documents`, policies, `candidate_documents`, MIME/assinatura, rollback e `consents` antes de oferecer anexos.

## Portal visual

Não reconstruir `Vagas.tsx` ou `VagaDetalhe.tsx`. Preservar a direção editorial existente, dark/light, responsividade, imagem específica da vaga, categoria, fallback institucional e referência autorizada da empresa. Dependências visuais não versionadas precisam ser reconciliadas em commit próprio.

## Segurança e não objetivos

- Não alterar Auth, RLS, migrations, Storage remoto ou DispatcherMaster.
- Não criar candidatura anônima no banco; o formulário visitante apenas prepara a conversa no WhatsApp.
- Não criar bucket, tabela ou policy nesta fatia.
- Não apresentar upload funcional ou sucesso simulado.
- Não alterar o footer nem o nome J&S Empregos LTDA.

## Critérios de aceite

- Visitante não autenticado pode autenticar ou preencher apresentação mínima e continuar no WhatsApp sem falso protocolo.
- Candidato autenticado cria uma candidatura real uma única vez.
- Duplicidade não gera segundo registro.
- Falha de Supabase não apresenta sucesso.
- Usuário sem contexto/candidato recebe orientação humana e acionável.
- Portal visual atual permanece sem regressão.
- TypeScript, ESLint, Vitest e build passam.
