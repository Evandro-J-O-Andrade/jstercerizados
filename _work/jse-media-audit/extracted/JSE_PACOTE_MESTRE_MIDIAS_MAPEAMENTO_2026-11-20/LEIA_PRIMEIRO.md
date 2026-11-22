# J&S Empregos — Pacote mestre de mídia e mapeamento

## Escopo verificado
- Stage 01: 20 WebP — 14 cenas originais e 6 derivados, todos ilustrativos; candidatos a revisão editorial, não homologação automática.
- Stage 02: 20 WebP — 5 derivados de uma foto original de administrativo, candidatos a revisão; 15 previews ampliadas de recortes de ~154px, BLOQUEADAS PARA PUBLICAÇÃO.
- Total: 40 arquivos WebP, não 40 fotografias originais distintas.
- As imagens de referência/infográficos são referências de interface, NÃO devem ser copiadas como banners ou cards.
- Validar se imagens incluem texto/artefatos visuais e revisão de qualidade antes de publicar.
- Não promover nenhuma preview bloqueada. Não forçar a mesma foto para cargos incompatíveis.

## Inventário
- `INVENTARIO_40_ASSETS.csv` — hash SHA-256, localização, função, classificação de publicação e sugestão de ALT.
- `assets/stage_01/`, `assets/stage_02/` — imagens organizadas, já extraídas para facilitar a conferência.
- `originais/` — os dois ZIPs originais, com documentação e manifestos.
- `referencias/` — arquivos de imagem aprovados como REFERÊNCIA VISUAL, não como assets públicos.
- `PROMPT_MASTER_PARA_CODEX_KILO.md` — tarefa de mapeamento e implementação com gates.

## Estado remoto
Último levantamento anterior da conversa: Supabase 20 vagas status published e media_assets com 26 registros (25 company, 1 job). O executor deve fazer leitura própria, conciliar com working tree e commits locais; não assumir que banco e código remoto tenham o mesmo estado.

## Segurança e publicação
Não fazer push, deploy, migrations remotas, RLS/grants remotos ou uploads de storage remoto. Evitar incluir arquivos de mídia privados ou vinculados a empresa sem autorização na saída pública.
