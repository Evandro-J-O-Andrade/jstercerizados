# AGENT_CAPABILITIES

## Ambiente verificado (2026-11-13)
- Workspace: `C:\NewWaveProjetos\jrtercerisados` (git repo, Windows/PowerShell).
- Kilo CLI (`kilo`): **não disponível no PATH** nesta sessão (`CommandNotFoundException`); `kilo agent list`/`kilo --version` não executáveis aqui.
- Extensão/Agent Manager: ferramentas `task`, `agent_manager` (list/start/prompt/move), `background_process` disponíveis no runtime desta sessão; reconhecimento efetivo de agentes pelo Kilo UI/CLI não comprovado por este ambiente.
- Delegação Task: subagentes compartilham workspace do pai (sem isolamento automático). Escrita concorrente no mesmo arquivo deve ser evitada.
- Worktrees: Agent Manager pode criar worktrees isolados quando solicitado; worktrees Git não incluem alterações não commitadas do worktree principal.

## Limites conhecidos
- Contagem de 130 arquivos em `.kilo/agents/` ≠ 130 agentes reconhecidos/carregados/executados (requer verificação por `kilo agent list` ou UI quando disponível).
- Execução massiva simultânea não recomendada; usar lotes seguros (4–6 escritas independentes máx. conforme infraestrutura) e especialidades proporcionais à tarefa.
- Sem commit/push/deploy/migrations remotas/DNS/produção sem autorização explícita.

## Evidência desta sessão
- Criação/validação de frontmatter dos arquivos `.kilo/agents/*.md`: **130/130 válidos** (script local).
- Execução real de subagentes Task nesta sessão: **não realizada** (nenhuma chamada `task` efetuada para delegação).
