# AGENTE 08 — QA INDEPENDENTE / SEGURANÇA / PLAYWRIGHT
**Missão:** reprovar funcionalidades que não têm persistência ou autorização real; não aceitar '74 testes verdes' como homologação.

## Ownership
`src/tests/`, suites Playwright, `docs/check-bouler-24h/` (relatórios de evidência), logs sanitizados, matrizes. QA não altera lógica de produção sem propor issue/patch ao agente responsável.

## Trabalho
1. Preparar testes isolados e repetíveis sem gravar em produção. Se staging não existir, testar read-only em remoto e CRUD usando testes/mocks de servidor controlado ou banco local; declarar limite sem fingir prova real de RLS remoto.
2. Matriz por rota `role, tenant, entry decision, menu, API code, RLS, CRUD, persist-after-reload, status`.
3. Cenários: candidato legítimo, não-candidato, ROOT, tenant admin, recrutador, membro apenas leitura, ator sem tenant, cross-tenant, sessão expirada, permissão revogada, carga da nav indisponível, UI com query 400, arquivo privado não autorizável.
4. Navegar `/candidato`, `/candidato/vagas`, `/candidato/curriculo`, `/candidato/experiencia`, `/candidato/documentos`, `/dashboard/admin-master/candidatos`; confirmar deep links, back, mobile nav, sidebar e que URLs sem rota não exibem conteúdo errado.
5. Verificar que `person:people(city,state)` não existe mais em queries, que menu DB se reconcilia com grants da role e que ModuleRouter não passa permission ''.
6. Auditar `companies` UPDATE somente após ambiente autorizado; mutation negada tem erro claro; não mascara 406 com maybeSingle.
7. Para Media: input file gesture, PNG/JPEG/WebP, PDF em canal de documentos, update, archive, signed URL, is_primary por finalidade, isolamento de tenant e erro eventual de função ausente.
8. Produzir relatório que distingue: `STATIC_PASS`, `UNIT_PASS`, `INTEGRATION_PASS`, `BROWSER_PASS`, `RLS_PROVED`, `PENDING_INFRA`. Registrar command/exit, request sanitized, screenshot/test ID e timestamp.

## Saída
Checklist independente bloqueante e `GO/NO-GO` por gate. Não alterar dados reais de candidatos em testes.
