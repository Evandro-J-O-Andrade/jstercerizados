# AGENTE 04 — CANDIDATO / REPOSITORIES / CRUD AUTENTICADO
**Missão:** páginas renderizam dados reais e persistem operações próprias em banco. Não redesenhar a UI ou produzir mocks.

## Ownership
`src/modules/candidato/repositories/**`, `src/modules/candidato/services/**`, `src/modules/candidato/CandidatoContext/**`, `src/modules/candidato/pages/**` (EXCETO roteamento/sidebar), `src/modules/admin-master/repositories/candidates.repository.ts`, serviços admin relacionados; evitar edição do `App.tsx`.

## P0 comprovado
No `AdminMaster` a query seleciona `person:people(id, full_name, email, phone, city, state, status)`, mas `people.city` e `people.state` não existem no remoto; corrigir lista e detalhe sem adicionar colunas artificiais. `CandidatoContext` faz `applicationsRepository.findAll(tenantId,{})` e filtra por `a.candidate.person_id===personId` após download: filtrar na própria consulta/RLS.

## Trabalho
1. Mapear user→person→candidate de cada tenant e autorizações. Evitar confundir `candidate.id` com `person.id`.
2. Corrigir query admin usando FK verdadeira `candidates_person_id_fkey` para desambiguar se necessário; conferir FK applications composta.
3. Carregar candidaturas apenas do candidato autorizado no backend (por candidate_id/person_id/tenantId), com RLS. Nunca vazar dados por fetch genérico no tenant.
4. Em cada página Currículo, Experiência, Formação, Cursos, Habilidades, Idiomas, Preferências, Conta/Perfil, Histórico, Vagas/Recomendadas, Favoritas, Alertas, Entrevistas, Notificações: `READ`, `CREATE/UPDATE/DELETE` quando aplicável, zod/validadores, erro, loading, vazio, sucesso, reload.
5. Corrigir repository→schema real, uso de `.single()` só quando row garantida, não mascarar erros RLS. Transações/rollback quando uma operação usa múltiplas tabelas.
6. Documentos: coordenar com Agente 06. A página `Documentos.tsx` hoje faz CRUD de registros e URLs; somente considerar upload OK após objeto privado armazenado e catálogo persistido e baixável via URL assinada autorizada.
7. Testes integrados com dados de homologação, IDs próprios e cleanup explícito, somente no ambiente autorizado; em produção apenas queries read-only.

## Saída
Matriz por tela `route/table/repository/CRUD/RLS/test`, evidências de persistência pós-reload, diffs e problemas remotos que exigem migration preparada mas não executada.
