# J&S Empregos LTDA — SaaS First Site

![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6)
![Vite](https://img.shields.io/badge/Vite-7-646cff)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-12-0055ff)

Plataforma web moderna desenvolvida para a **J&S Empregos LTDA**, empresa de assessoria em Recursos Humanos, recrutamento, mão de obra temporária e efetiva, terceirização e facilities.

O projeto foi concebido como um **SaaS first site** — a presença digital é o produto principal, funcionando como vitrine, funil de vendas e painel administrativo em um único ambiente.

---

## Sobre o Projeto

**J&S Empregos LTDA** é uma empresa com 15 anos de experiência no mercado de RH e terceirização, atendendo mais de 200 empresas com 500 profissionais em 50 cidades.

O site-first SaaS foi desenvolvido para:

- Fortalecer a presença digital da empresa
- Captar novos clientes e candidatos
- Centralizar solicitações comerciais
- Receber currículos e gerenciar vagas
- Automatizar atendimentos via WhatsApp e E-mail
- Preparar a empresa para atendimento com Inteligência Artificial

---

## Funcionalidades

### Site Público

- Abertura cinematográfica com animação estilo MGM
- Páginas institucionais (Home, Sobre, Serviços, Contato)
- Listagem de vagas com busca e filtros
- Área do candidato (currículo, processo seletivo)
- Área do cliente (portal, solicitações)
- FAQ e suporte
- Blog (futuro)
- Integração WhatsApp

### Dashboard Administrativo

- Gestão de empresas e clientes
- Gestão de vagas e candidatos
- Gestão de parceiros e fornecedores
- Gestão de currículos
- Gestão de processos seletivos
- Gestão de blog e FAQ
- Gestão de usuários e permissões
- Configurações do sistema

### Recursos de Acessibilidade

- Ajuste de tamanho de texto
- Alto contraste
- Redução de animações
- Modo foco
- Leitura de página (TTS)
- Navegação por teclado

---

## Tecnologias

### Frontend

- **React 19** — Biblioteca JavaScript para interfaces
- **TypeScript** — Tipagem estática
- **Vite** — Build tool ultrarrápida
- **Tailwind CSS v4** — Framework CSS utility-first
- **React Router DOM v7** — Roteamento
- **React Hook Form + Zod** — Formulários e validação
- **Framer Motion** — Animações suaves
- **GSAP** — Animações avançadas
- **Lenis** — Scroll suave
- **Lucide React** — Ícones
- **React Helmet Async** — SEO
- **Class Variance Authority** — Variações de componentes
- **Tailwind Merge + Clsx** — Merge de classes CSS

### Futuras Integrações

- **Supabase** — Backend e autenticação
- **n8n** — Automação de workflows
- **WhatsApp Business API** — Integração oficial
- **SMTP** — Envio de e-mails
- **Google Maps** — Mapa de localização
- **Google Analytics** — Métricas de acesso

---

## Estrutura do Projeto

```
src/
├── components/
│   ├── common/          # Componentes reutilizáveis (Container, Section)
│   ├── layout/          # Layout principal (Navbar, Footer, BottomNavigation)
│   ├── sections/        # Seções de página (Hero, ServiceCard, CinematicShowcase)
│   └── ui/              # Componentes base (Button, Input, SafeImage, SEO)
├── config/              # Configurações globais (company, navigation, seo, images)
├── contexts/            # Contexts (Theme, Auth)
├── hooks/               # Hooks customizados
├── pages/               # Páginas da aplicação
├── services/            # Mock services + integrações futuras
├── styles/              # CSS global e tokens
├── content/             # Conteúdo estático (assets, homeHero)
└── types/               # TypeScript types
```

---

## Documentação

Documentação detalhada do projeto disponível na pasta [`docs/`](./docs/):

- [`00-VISAO-GERAL.md`](./docs/00-VISAO-GERAL.md) — Documento mestre de arquitetura e regras
- [`DOCUMENTACAO-CODIGO.md`](./docs/DOCUMENTACAO-CODIGO.md) — Documentação de código e componentes
- [`ROLLBACK.md`](./docs/ROLLBACK.md) — Guia de rollback para emergências

---

## Comandos Disponíveis

```bash
# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Preview do build
npm run preview

# Linting
npm run lint

# Formatação
npm run format

# Typecheck
npm run typecheck
```

---

## Status

### Checkpoint de retomada Chat/Inbox - 21/12/2026

- `/dashboard/inbox` usa o contrato canônico de `chat_rooms`, `chat_participants` e `chat_messages`.
- `/dashboard/suporte/chat` foi alinhado ao mesmo `ConnectInboxPage`, evitando o repositório legado com colunas inexistentes no banco real.
- O Inbox agora atualiza a fila pelo repository, sem recarregar a aplicação, e mantém proteção contra respostas assíncronas fora de ordem.
- O canal Realtime privado do Inbox observa `chat_rooms` e `chat_participants`; o canal privado da conversa continua observando `chat_messages`.
- A consulta remota confirmou que `chat_handoffs` não aceita INSERT direto e não há RPC de handoff publicada; por isso nenhuma ação de transferência falsa foi exposta.
- A experiência permanece fail-closed enquanto as Edge Functions canônicas não estiverem deployadas no Supabase; nenhum deploy foi executado nesta etapa.
- A célula Admin Tenant identifica explicitamente quando os RPCs da migration de administradores ainda não existem no Supabase, sem fallback de escrita direta.
- O catálogo de cursos usa a RPC pública `list_public_courses()`, dá precedência a registros publicados sobre conceitos de mesmo slug e mantém conceitos não publicados fora da oferta real.
- F1 AppSec: as views regionais públicas agora usam `security_invoker=true`, policy de municípios publicados do tenant `js-empregos` e grants somente nas colunas projetadas; as projeções continuam com 20 municípios e 18 coberturas.
- F1 AppSec também moveu 222 policies internas que dependiam de `is_tenant_member(auth.uid())` de `public` para `authenticated` e retirou execução anônima dos helpers internos. O Advisor ainda reporta avisos classificados para revisão posterior; não representa certificação de segurança.

**Sprint 0 — Fundação e Estruturação do Projeto**

---

## Empresa

**J&S Empregos LTDA**  
CNPJ: 63.251.959/0001-10

**Áreas de atuação:**

- Recrutamento e Seleção
- Mão de Obra Temporária e Efetiva
- Terceirização de Serviços
- Assessoria em RH
- Limpeza e Conservação
- Segurança Patrimonial
- Portaria e Controle de Acesso
- Jardinagem e Paisagismo
- Zeladoria e Facilities

**Contato:**

- Telefone: (11) 96838-0592
- E-mail: comercial@jsempregos.com.br
- WhatsApp: https://wa.me/5511968380592
- Endereço: Rodovia João Afonso de Souza Castellano, 411, Sala 04, Poá/SP

**Redes sociais:**

- [Instagram](https://www.instagram.com/jstercerizados/)
- [Facebook](https://facebook.com/jsempregos)
- [LinkedIn](https://linkedin.com/company/jsempregos)
- [YouTube](https://youtube.com/@jsempregos)
- [TikTok](https://tiktok.com/@jsempregos)

---

## Desenvolvimento

**New Wave Sistemas Digital Solutions**  
Desenvolvimento e manutenção do projeto.

**Repositório:** https://github.com/Evandro-J-O-Andrade/jstercerizados

---

## Licença

MIT — Copyright © 2026 J&S Empregos LTDA

## F7/F8 — Acervo editorial e Agent Readiness local

- O acervo editorial premium foi integrado por slug em `public/images/editorial-premium/`, sem sobrescrever mídias históricas.
- Blog, Cursos e Jornal usam papéis separados de mídia: `banner` no hero, `capa` para social/OG, `card` nas grades e `inside/galeria` nos detalhes.
- A entidade institucional completa é preservada no prerender com Organization/LocalBusiness/EmploymentAgency, contato público, endereço e perfis declarados no projeto.
- `llms.txt`, `index.md`, Content-Signal e WebMCP read-only permanecem no pipeline existente. MCP Server Card e HTTP 404 real dependem da infraestrutura publicada e continuam pendentes de evidência.
- Evidência local desta fatia: 27 arquivos de testes editoriais/SEO, 121 testes passando no gate focalizado, typecheck e build aprovados, 85 URLs únicas sem erros SEO.
- A publicação dos 21 artigos e cursos no Supabase continua pendente de sessão CMS autenticada; o acervo local não é prova de publicação remota.
- O diretório público de contato mantém 19 canais e exclui dois remetentes internos; a migration corretiva `20261222113711_tenant_contact_channels_utf8_correction.sql` removeu oito ocorrências de mojibake no tenant `js-empregos`.
