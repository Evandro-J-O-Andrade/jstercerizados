# CHECK BOULER 24H — Pacote de execução multiagente para Kilo Code

**Projeto:** J&S Empregos / JSTercerizados — `Evandro-J-O-Andrade/jstercerizados`.
**Data:** 13/11/2026.
**Estado:** instruções e referência para implementar no ambiente local do usuário; **este pacote não é código já aplicado no repositório**.

## Como usar
1. Descompactar o ZIP numa pasta temporária acessível ao Kilo (não copiar automaticamente seus conteúdos como código para `src/`).
2. Abrir o repositório local do J&S no Kilo Code; colar `00-MESTRE-ORQUESTRADOR.md` como tarefa do coordenador.
3. Os 8 briefings `agentes/AGENTE-*.md` têm recortes e critérios de aceite independentes.
4. Para cada agente, usar um **perfil realmente reconhecido** na instalação Kilo, conferindo o catálogo `.kilo/agents` e ferramentas `task`/Agent Manager; arquivos Markdown não comprovam agentes em execução.
5. Conferir o estado do worktree antes e depois, sem `git reset`, `git clean`, `git add .`, commit, push ou deploy.
6. Preservar os três documentos em `referencias/` como fonte dos contratos originais.

## Escopo autorizado
- Código, testes e relatórios **locais**, sem writes remotos.
- Supabase remoto somente leitura para diagnosticar e comparar schema, policies e dados não sensíveis.
- Migrations podem ser **preparadas** e revisadas, mas nunca aplicadas sem autorização separada.
- **NÃO**: commit, push, PR automático, deploy, DNS, migrações remotas, RLS remoto, upload ao Storage remoto ou exposição de dados privados.

## Gates prioritários
**G0:** baseline e ownership; **G1:** entrada Candidato; **G2:** sidebar/rotas candidato; **G3:** CRUD/autorização candidato; **G4:** Empresas 406; **G5:** documentos/media; **G6:** portaria em demais células; **G7:** QA integrador autenticado.

**Política de evidenciação:** build verde, `vitest` ou 74 testes **não** equivalem a homologação CRUD. Cada operação exige evidência de request autorizado, persistência após reload, RLS/negação e teste de navegador quando disponível.
