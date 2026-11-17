# FECHAMENTO P0 — CINEMA OBRIGATÓRIO ANTES DE TUDO

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.
- Nenhuma alteração em RH, migrations, células, RBAC ou RLS.

## 5. Testes executados

```bash
npx vitest run src/__tests__/routing/cinema-gate.test.ts           # 6/6
npx vitest run src/__tests__/routing/cinema-first-paint.test.ts    # 8/8 (sessão concorrente)
npx vitest run src/__tests__/routing src/__tests__/cinematic \
  src/__tests__/public/smoke-public-routes.test.tsx \
  src/__tests__/seo                                              # 9 arquivos, 62/62
npx tsc --noEmit                                                   # 0 erros
npm run build                                                      # exit 0 — 63/63/63, seoIssues []
```

Cobertura dos contratos travados por teste: cinema em qualquer entrada (exceto `/auth/*`), não repetição após conclusão, decisão de montagem na primeira renderização, ausência de spinner antes do cinema, fundo/tempos/"Pular" do cinema aprovado preservados, deep link preservado (sem `navigate('/')`).

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.

# FECHAMENTO P0 — CINEMA OBRIGATÓRIO ANTES DE TUDO

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.
- Nenhuma alteração em RH, migrations, células, RBAC ou RLS.

## 4. Evidências de runtime (dist servido, Playwright/Chromium)

Arquivos: `.kilo/progresso/evidencias-cinema/` (`relatorio-runtime.json`, `relatorio-runtime-mandato.json` + PNG).

### 4.1 Cinema antes de tudo — amostragem por tempo (contexto novo, sem `sessionStorage`)

| Rota de entrada                              | 0 ms                                   | ~60 ms      | ~150 ms | ~400 ms                     | ~1,2 s  | ~6,8 s                    |
| -------------------------------------------- | -------------------------------------- | ----------- | ------- | --------------------------- | ------- | ------------------------- |
| `/vagas/auxiliar-de-producao-oportunidade-1` | overlay ausente (tela preta anti-FOUC) | ausente     | ausente | **overlay cobrindo a tela** | overlay | overlay (fim da animação) |
| `/entrar`                                    | ausente                                | **overlay** | overlay | overlay                     | overlay | liberado (`flag=1`)       |
| `/dashboard` (expira em `/login`)            | ausente                                | **overlay** | overlay | overlay                     | overlay | liberado (`flag=1`)       |

A janela inicial é **tela preta** (o CSS crítico do prerender esconde o conteúdo até o React montar), nunca conteúdo da página: o visitante não vê a vaga/login antes do cinema. O overlay entra junto com a primeira pintura do React (sem `useEffect` intermediário) e o spinner de rota lazy fica desligado nesse intervalo.

### 4.2 Comportamento por cenário

| Cenário                                           | Resultado medido                                                                                                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Deep link de vaga                                 | overlay entra, **URL preservada** (`/vagas/auxiliar-de-producao-oportunidade-1`), `body.overflow` volta de `hidden` para vazio, botão "Pular" visível, **0 erros** |
| Entrada por `/entrar`                             | overlay entra; ao terminar, o formulário de login aparece; `flag=1`                                                                                                |
| Entrada por `/dashboard`                          | overlay entra antes do redirecionamento para `/login`; sem bloqueio do fluxo                                                                                       |
| `/servicos/processo-de-rh` com imagens bloqueadas | entra e **sai sozinho** — não fica preso                                                                                                                           |
| `prefers-reduced-motion: reduce`                  | concluído antes de 1,5 s                                                                                                                                           |
| Recarregar a aba após concluir                    | não repete (`cinema: false`)                                                                                                                                       |
| Navegação interna vaga → Home                     | não repete                                                                                                                                                         |

### 4.3 Mobile (390×844, `isMobile` + touch)

| Medida              | Durante                                      | Depois  |
| ------------------- | -------------------------------------------- | ------- |
| Cinema              | `true`                                       | `false` |
| URL                 | `/vagas/auxiliar-de-producao-oportunidade-1` | idem    |
| Overflow horizontal | `0`                                          | `0`     |
| `body.overflow`     | `hidden`                                     | `""`    |
| Erros               | —                                            | 0       |

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.

# FECHAMENTO P0 — CINEMA OBRIGATÓRIO ANTES DE TUDO

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.
- Nenhuma alteração em RH, migrations, células, RBAC ou RLS.

## 2. Regra canônica vigente (decisão do proprietário)

**O cinema é a primeira coisa da sessão, antes de qualquer conteúdo, em qualquer entrada.**

1. Exibido na **primeira entrada da sessão**, qualquer que seja a URL: Home, deep link de vaga/serviço/blog, página institucional, `/entrar`, `/login`, `/cadastro`, `/dashboard` ou área administrativa.
2. É um **overlay**: a página pedida continua montada por baixo e aparece quando a animação termina (ou é pulada), **na mesma URL** — o cinema nunca redireciona para `/`.
3. Não repete em navegação interna nem em recarga da mesma aba (marca `sessionStorage`).
4. Uma **nova sessão** (nova aba/janela) volta a apresentar a abertura.
5. **Única exceção:** `/auth/*` (callback técnico de OAuth). A entrada por esse caminho encerra a introdução da sessão, para o cinema não aparecer depois numa navegação interna.
6. `prefers-reduced-motion`, botão "Pular", bloqueio de scroll com restauração e liberação por timeout permanecem como estavam.
7. A decisão de montar o overlay é tomada **na primeira renderização** (não em `useEffect`), e o fallback de loading das rotas lazy fica desligado enquanto o cinema está no ar — foi o que eliminou o spinner aparecendo antes da abertura.

## 3. Arquivos alterados

| Arquivo                                            | Mudança                                                                                                                                                                                          | Autor                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| `src/components/sections/cinema-gate.ts`           | regra generalizada: `isCinemaEntryPath()` (tudo, exceto `/auth/*`), `shouldShowCinema({pathname, introComplete})` sem depender de "React já montou"; `shouldSkipIntroOnEntry` = entrada excluída | esta sessão                      |
| `src/contexts/IntroContext.tsx`                    | persistência da conclusão em `sessionStorage` (`jse:cinema-intro:v1`) com fallback seguro                                                                                                        | esta sessão                      |
| `src/App.tsx`                                      | overlay decidido na primeira renderização (`useState(true)`), `suppressRouteLoading` desligando o spinner lazy durante o cinema, comentário/contrato atualizados                                 | esta sessão + sessão concorrente |
| `src/components/sections/CinematicShowcase.tsx`    | removido o placeholder pulsante (`animate-pulse` sobre `bg-surface-alt`) que era o "loading por cima do cinema"; agora só o fundo preto aprovado                                                 | sessão concorrente (preservado)  |
| `src/__tests__/routing/cinema-gate.test.ts`        | 6 casos do contrato vigente (todas as entradas, exceto `/auth/*`)                                                                                                                                | esta sessão                      |
| `src/__tests__/routing/cinema-first-paint.test.ts` | regressão de primeira pintura e do gate de deep link                                                                                                                                             | sessão concorrente (preservado)  |

**Não houve** criação de segundo cinema, novo componente de overlay, alteração de `main.tsx`, do bootstrap SEO, do prerender, do `.htaccess`, do `loading-contract` ou de rotas.

> Concorrência registrada: outra sessão editou `App.tsx` e `CinematicShowcase.tsx` durante esta intervenção. As duas mudanças foram **preservadas e integradas** (a decisão de montagem na primeira renderização já existia; esta sessão generalizou o gate e eliminou a dependência de `interactive` no contrato do gate).

- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.

# FECHAMENTO P0 — CINEMA OBRIGATÓRIO ANTES DE TUDO

**Escopo:** exclusivamente cinema/boot. **Nenhum** arquivo de RH, migrations, células, RBAC, RLS ou SEO foi tocado.
**Escopo:** exclusivamente cinema/boot público. **Nenhum** arquivo de RH, migrations, células, RBAC, RLS ou SEO foi tocado.
**Build:** `npm run build` → exit 0 · `tsc --noEmit` → 0 erros · testes de cinema/rota/SEO 62/62.
**Build:** `npm run build` → exit 0 · `tsc --noEmit` → 0 erros · suíte 1122 passed (1 flaky conhecido, 3 protótipos fora de `src/`).

---

## 1. Causa-raiz

O cinema não estava quebrado nem removido. Ele estava **desligado por decisão de produto** registrada no próprio código:

`src/components/sections/cinema-gate.ts` (versão anterior):

```ts
export function shouldShowCinema({ pathname, introComplete, interactive }) {
  if (introComplete || !interactive) return false;
  return isHomePath(pathname); // ← só a Home
}
export function shouldSkipIntroOnEntry(pathname) {
  return !isHomePath(pathname); // ← deep link encerrava a intro
}
```

E em `App.tsx`, um efeito marcava `setIntroComplete(true)` na primeira renderização quando a entrada não era a Home. Como `introComplete` já nascia `true`, **qualquer** deep link (`/vagas/:slug`, `/servicos/:slug`, `/blog/:slug`) chegava direto ao conteúdo — foi exatamente o que a medição anterior registrou (`overlayCinema: null` em 200/1200/3000 ms).

Fator agravante: `IntroContext` só guardava estado **em memória**. Um F5 após a abertura repetia a animação — o oposto do contrato "não reiniciar em atualizações da mesma aba".

## 2. Regra canônica restaurada

1. Na **primeira entrada da sessão em qualquer URL pública**, o cinema original é exibido.
2. Ao terminar (ou ao pular), o visitante permanece **exatamente na URL pedida** — o cinema nunca redireciona para `/`.
3. Não repete em navegação interna nem em recarga da mesma aba (marca em `sessionStorage`).
4. Uma **nova sessão** (nova aba/janela) volta a apresentar a abertura.
5. Não aparece em áreas privadas nem em fluxos de autenticação (`/dashboard`, `/auth`, `/entrar`, `/login`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`, `/onboarding`, `/selecionar-tenant`, `/minha-conta`).
6. Entrada por área privada **encerra a introdução da sessão** (não haverá cinema depois numa navegação interna).
7. `prefers-reduced-motion`, botão "Pular", bloqueio de scroll com restauração e liberação por timeout permanecem como estavam.

Nada visual foi redesenhado: `CinematicShowcase`, `cinematic-timing` e os assets continuam idênticos.

## 3. Arquivos alterados (4)

| Arquivo                                     | Mudança                                                                                                                                                             | Linhas                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `src/components/sections/cinema-gate.ts`    | `isPublicEntryPath()` + lista de prefixos sem cinema; `shouldShowCinema` passa a aceitar qualquer entrada pública; `shouldSkipIntroOnEntry` = "entrada não pública" | +79/−31                    |
| `src/contexts/IntroContext.tsx`             | persistência da conclusão da intro em `sessionStorage` (`jse:cinema-intro:v1`), com fallback seguro quando o storage está bloqueado                                 | +42/−9                     |
| `src/App.tsx`                               | comentário/contrato atualizados; lógica de dispensa restrita a áreas privadas; nenhuma mudança de estrutura de rotas                                                | +6/−6 (no bloco do cinema) |
| `src/__tests__/routing/cinema-gate.test.ts` | suíte reescrita para o contrato vigente (9 casos, incluindo deep links e exclusões)                                                                                 | +88/−44                    |

**Não houve** criação de segundo cinema, novo componente de overlay, alteração de `main.tsx`, do bootstrap SEO, do prerender, do `.htaccess`, do `loading-contract` ou de rotas.

## 4. Evidências de runtime (dist servido, Playwright/Chromium)

Arquivos: `.kilo/progresso/evidencias-cinema/` (`relatorio-runtime.json` + 4 PNG).

| Cenário                                                            | Resultado medido                                                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Deep link `/vagas/auxiliar-de-producao-oportunidade-1`             | `cinema: true` em 400 ms → `false` em 7,4 s; **URL preservada**; `body.overflow` volta de `hidden` para vazio; botão "Pular" visível; **0 erros de runtime** |
| `/servicos/processo-de-rh` com imagens bloqueadas (falha de asset) | cinema entra e **sai sozinho** — a entrada não fica presa                                                                                                    |
| `prefers-reduced-motion: reduce`                                   | cinema visível em 300 ms, concluído antes de 1,5 s                                                                                                           |
| Recarregar a aba após concluir                                     | `cinema: false` (não repete)                                                                                                                                 |
| Navegação interna vaga → Home                                      | `cinema: false`                                                                                                                                              |
| Entrada por `/entrar`                                              | `cinema: false`                                                                                                                                              |
| Entrada por `/`                                                    | `cinema: true` (comportamento preservado)                                                                                                                    |

### Mobile (390×844, `isMobile` + touch)

| Medida              | Durante                                      | Depois  |
| ------------------- | -------------------------------------------- | ------- |
| Cinema              | `true`                                       | `false` |
| URL                 | `/vagas/auxiliar-de-producao-oportunidade-1` | idem    |
| Overflow horizontal | `0`                                          | `0`     |
| `body.overflow`     | `hidden`                                     | `""`    |
| Erros               | —                                            | 0       |

Não há overflow horizontal nem tela preta permanente em nenhum dos pontos medidos.

## 5. Testes executados

```bash
npx vitest run src/__tests__/routing/cinema-gate.test.ts          # 9/9
npx vitest run src/__tests__/routing src/__tests__/cinematic \
  src/__tests__/public/smoke-public-routes.test.tsx \
  src/__tests__/seo/anti-fouc-prerender.test.ts                   # 7 arquivos, 55/55
npx tsc --noEmit                                                   # 0 erros
npm run build                                                      # exit 0 — 63/63/63, seoIssues []
npx vitest run                                                     # 1122 passed | 1 flaky | 4 skipped
```

Flaky conhecido (não é regressão, arquivo não tocado): `src/modules/ava/__tests__/AvaContext.tenant.test.tsx` — passa isolado (4/4).

## 6. SEO preservado (verificado em servidor estático sem fallback SPA)

`vite preview` reescreve tudo para o index da raiz, então a validação de conteúdo sem JS foi feita com um servidor estático que serve os arquivos reais de `dist` (404 real para rota inexistente).

| Verificação                                                 | Resultado                                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `/vagas/auxiliar-de-producao-oportunidade-1` sem JavaScript | 200, **byte-idêntico** ao HTML pré-renderizado em `dist` (`Compare-Object` = 0 diferenças) |
| `<title>`                                                   | `Auxiliar de Produção em Arujá — Vaga de Emprego                                           | J&S Empregos LTDA` |
| Canonical                                                   | `https://jsempregos.com.br/vagas/auxiliar-de-producao-oportunidade-1`                      |
| JSON-LD                                                     | `@type: JobPosting` presente                                                               |
| H1                                                          | `Auxiliar de Produção`                                                                     |
| Bootstrap anti-FOUC                                         | presente (`data-prerender-bootstrap`)                                                      |
| Caracteres inválidos                                        | `U+FFFD` = 0                                                                               |
| `/vagas/nao-existe`                                         | **404** (não 200 genérico)                                                                 |
| `/`, `/vagas`, `/servicos/processo-de-rh`, `/blog`          | 200                                                                                        |

Com JavaScript ativo, o DOM após a hidratação continua com o conteúdo da página por baixo do overlay: o cinema é uma camada visual (`position: fixed`, `z-index: 100`), não uma substituição do conteúdo indexável. O container da aplicação recebe `inert`/`aria-hidden` **apenas enquanto** o overlay está montado, e ambos são removidos ao final (medido: `body.overflow` restaurado, overlay desmontado).

## 7. Riscos remanescentes

| Risco                                                                                                             | Severidade | Observação                                                                                 |
| ----------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| Visitante recorrente na mesma aba não vê a abertura novamente                                                     | baixo      | é o contrato pedido ("uma vez por sessão"); nova aba/janela reapresenta                    |
| Crawler que renderiza JS pode ver o conteúdo com `aria-hidden` durante os ~6 s de cinema                          | baixo      | o HTML inicial (pré-renderizado) tem o conteúdo completo e é o que o Google busca primeiro |
| Deep link em conexão lenta: o cinema usa timers fixos (ENTER 2200 + HOLD 2500 + EXIT 1200 ms), não espera o asset | baixo      | já validado com imagens bloqueadas — a entrada não fica presa                              |
| `sessionStorage` indisponível (modo privado restritivo)                                                           | baixo      | fallback em memória: a abertura pode repetir naquela aba                                   |

## 8. O que NÃO foi feito (ainda bloqueado)

- Nenhuma publicação: produção continua sem o `dist` atualizado (o sitemap de produção segue com o inventário antigo).
- Nenhum commit/push — as alterações estão apenas na worktree.
- Nenhuma alteração em RH, migrations, células, RBAC ou RLS.
- O achado SEO-01 (dois `h1` após hidratação, marca em primeiro lugar) permanece aberto e **fora** desta intervenção.
