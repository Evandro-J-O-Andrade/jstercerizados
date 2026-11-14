# Comandos locais e critérios de aceite

```bash
# Executar na raiz do repositório correto, nunca dentro do ZIP.
git status --short
git diff --name-only origin/main
node --version
npm run typecheck
npm run lint
npm run test:run
npm run build
```

**Notas:**
- Usar comandos do `package.json` do worktree efetivo. O CI remoto pode usar pnpm e a versão local usa npm; não instalar com gerenciador diferente sem compatibilidade de lockfile.
- Testes Playwright exigem configuração/usuários autorizados. Não coletar nem versionar tokens, cookies ou PII reais.
- QA deve separar testes estáticos, unitários, integração, navegador e banco/RLS — não misturar contagens.
- Para SQL, usar **somente leitura** no projeto remoto. Migration SQL preparada localmente exige aprovação posterior para execução.
- O `git status` pré-existente é enorme; não aplicar `git add .`, `git clean`, `git reset --hard`, `git stash` indiscriminado.
