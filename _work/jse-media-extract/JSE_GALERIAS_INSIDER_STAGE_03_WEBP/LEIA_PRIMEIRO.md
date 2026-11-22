# J&S Empregos — Galerias Insider — Stage 03

Este ZIP contém **25 fotografias WebP individuais**, sem texto impresso, para galerias profissionais.

**Proveniência honesta:** 3 fotos novas de laminação, 4 cenas extraídas de uma nova composição fotográfica em quadrantes e 18 imagens normalizadas/reaproveitadas dos assets originais já gerados em estágios anteriores. Não são 24 cenas inéditas.

**Não afirma cobertura completa das 20 vagas:** o manifesto mapeia as 20 slugs; cinco profissões seguem sem acervo fotográfico específico (tecnologia, mecânica, elétrica e pintura). Não publicar foto incompatível só para completar uma galeria.

## Instruções para Kilo/Codex

1. Extrair ZIP fora de `public` e validar manifesto/hash/dimensões.
2. Conferir fotos existentes e evitar duplicação; manter o resolver `vacancyVisual.ts`.
3. Usar apenas imagens do campo `assets_sugeridos` após revisão visual; distribuir por card, hero e insider sem repetir foto indiscriminadamente.
4. Em `media_assets`, confirmar o vínculo e a aprovação antes de usá-lo; não escrever no Supabase remoto.
5. Renderizar alt no HTML (sugestões do manifesto) e legenda de imagem ilustrativa quando necessária.
6. Comparar com a referência visual do usuário para `/vagas/:slug`; manter formulário, sidebar e footer.
7. Sem push, deploy, SQL remoto ou alteração de RLS.

**Não incluir pôsteres, mockups, imagens com texto ou prévias de baixa resolução em páginas públicas.**
