# HERO-01 — Contrato dos banners públicos

Data: 2026-11-20  
Referência: faixa principal de `/empresas`, do badge aos CTAs.  
Escopo: portal público da J&S Empregos LTDA.

## Medições da referência antes da integração

| viewport | altura visual de `/empresas` |
| ---: | ---: |
| 390 px | 404–407 px |
| 768 px | 312 px |
| 1366 px | 264 px |
| 1920 px | 264 px |

As pequenas diferenças no mobile decorrem do carregamento da fonte e da animação de entrada. Os tokens adotam o piso estável de 404 px.

## Contrato canônico

Fonte única: `src/styles/public-hero-contract.css`.

```css
--public-hero-height-mobile: 404px;
--public-hero-height-tablet: 312px;
--public-hero-height-desktop: 264px;
```

O contrato usa `min-block-size`, não `height`. Assim, páginas com título longo, zoom de 200% ou conteúdo maior podem crescer sem cortar texto. `--public-hero-local-min` preserva experiências deliberadamente maiores, como Home e detalhes cinematográficos de Serviços.

## Superfícies integradas

- Home (`HeroSplit`) — mantém mínimo cinematográfico de 760 px.
- `/empresas` — referência, agora consumidora do próprio contrato.
- `/vagas`.
- `/vagas/:slug`.
- `/blog` e `/empresas/conteudos` — apenas o banner `hero`; banners editoriais secundários não recebem o piso.
- `/servicos`.
- `/servicos/:slug` — mantém mínimo de viewport.
- `/cursos`.
- `/noticias`.
- `/sobre`.
- `/contato`.

Cursos e Notícias tinham texto absolutamente posicionado sobre imagens de 220 px. No mobile, o H1 começava fora da área visível, embora o documento não acusasse overflow. O texto passou para o fluxo do hero e a fotografia permanece como camada de fundo com `object-fit: cover` e posição focal preservada.

## Medições depois da integração

Alturas em CSS px. Valores acima do piso são expansões legítimas por conteúdo.

| rota | 390 | 768 | 1366 | 1920 |
| --- | ---: | ---: | ---: | ---: |
| `/empresas` | 472 | 312 | 264 | 264 |
| `/vagas` | 568 | 392 | 393 | 444 |
| `/vagas/:slug` | 520 | 486 | 450 | 466 |
| `/blog` | 404 | 312 | 343 | 464 |
| `/servicos` | 404 | 312 | 264 | 264 |
| `/cursos` | 404 | 312 | 316 | 316 |
| `/noticias` | 404 | 312 | 338 | 338 |

## Validação

- Playwright Chromium: 57/57 cenários.
- Viewports: 390, 768, 1366 e 1920 px.
- Reflow equivalente a zoom de 200%: 195 CSS px.
- Temas: 40 combinações independentes de light/dark em 390 e 1366 px, sem altura abaixo do piso e sem overflow global.
- TypeScript: exit 0.
- ESLint direcionado: exit 0.
- Build Vite: exit 0; permanecem apenas avisos preexistentes de chunks/imports mistos.

O E2E mede os retângulos de títulos, descrições e ações dentro do hero. Isso evita falso positivo causado pelo `overflow-x-hidden` do shell. A Home permite overflow interno apenas das camadas decorativas do carrossel; seu conteúdo interativo continua validado.

## Evidências visuais

Capturas pós-alteração estão em `artifacts/hero01/after/`, com exemplos light/dark e mobile/desktop para Empresas, Vagas, detalhe de vaga e Cursos.

## Exceções documentadas

- Home: composição cinematográfica aprovada; não foi reduzida ao piso de Empresas.
- Serviço interno: experiência de viewport completo; consome o contrato, mas preserva `100dvh` como mínimo local.
- Páginas sem banner principal (fluxos de autenticação, documentos legais e estados de erro) não recebem espaço artificial.
- Navbar, footer, rotas, SEO, dados, Auth e Supabase não foram alterados.
