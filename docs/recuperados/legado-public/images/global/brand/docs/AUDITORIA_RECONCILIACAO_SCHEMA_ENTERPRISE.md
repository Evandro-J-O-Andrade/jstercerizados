# Auditoria de Reconciliação — Schema Enterprise

## Migrations existentes

20 migrations em supabase/migrations/ (20261009000001 a 20261027000000).

## Tabelas verificadas no remoto (via secret key)

- tenants: EXISTS
- people: EXISTS
- roles: EXISTS
- permissions: EXISTS
- role_permissions: EXISTS
- tenant_memberships: EXISTS
- remocao: EXISTS
- remocao_paciente: EXISTS
- remocao_unidade: EXISTS
- remocao_dashboard: EXISTS
- paciente: MISSING (migration 20261027000000 não aplicada)
- cid10: MISSING (migration 20261026000000 não aplicada)
- cbo_ocupacoes: MISSING
- sigtap_procedimentos: MISSING

## Matriz de reconciliação (resumo)

| Área          | Proposta Enterprise                        | Atual                                     | Classificação                       |
| ------------- | ------------------------------------------ | ----------------------------------------- | ----------------------------------- |
| Pacientes     | patients (nome social, mãe, CNS, endereço) | paciente (enxuto)                         | PARCIAL — adicionar campos úteis    |
| CID-10        | cid10                                      | cid10 (migration pendente)                | AUSENTE no remoto                   |
| CBO           | cbo                                        | cbo_ocupacoes (migration pendente)        | AUSENTE no remoto                   |
| SIGTAP        | sigtap (competência)                       | sigtap_procedimentos (migration pendente) | AUSENTE no remoto                   |
| Organizações  | organizations                              | tenants                                   | INCOMPATÍVEL — usar tenants         |
| Unidades      | unidades                                   | remocao_unidade                           | INCOMPATÍVEL — usar remocao_unidade |
| Profissionais | profissionais                              | people + tenant_memberships               | INCOMPATÍVEL — mapear para people   |
| Remoções      | remocoes                                   | remocao                                   | INCOMPATÍVEL — adaptar campos       |
| RLS           | permissivas (OR)                           | RLS por tenant                            | INCOMPATÍVEL — reutilizar helpers   |

## Problemas do SQL enterprise

1. RLS permissiva combinada com política motorista (OR anula restrição).
2. Ausência de políticas para GPS, anexos, checklists, evoluções, histórico.
3. Views pressupõem campos (s.nome, s.valor_total) que podem não existir.
4. Coluna gerada `idade` depende de age() (não imutável).
5. Gerador de código redundante (DEFAULT já gera).
6. Seed com CNPJ fictício.
7. Estados operacionais incompatíveis com enums atuais.

## Segurança

- admin_master: escopo global (verificar root_privileges).
- admin_gestao: tenant/unidade (verificar role_permissions).
- Suporte: permissões explícitas.
- Gestores: limitados à unidade.
- RLS efetiva no banco.

## Pendências remotas

- Aplicar migration 20261026000000 (catalogos).
- Aplicar migration 20261027000000 (paciente) — corrigida (índice único parcial).
- Verificar histórico de migrations aplicadas.

## Validação local

- Type-check: PASS
- Lint: PASS (warnings pré-existentes)
- Build: PASS (28s)

## Complemento � SIGTAP, CID-10 e faturamento

### SIGTAP e compet�ncia

- Chave composta (codigo, competencia) j� prevista na migration 20261026000000.
- Preservar hist�rico de compet�ncias mensais.
- Campos: valores SH/SA/SP/total, nomes, grupos, subgrupos, forma de organiza��o, CIDs permitidos, CBOs permitidos, sexo, faixas et�rias.
- N�o remover/substituir dados sem estrat�gia expl�cita de migra��o.

### CID-10

- Campos: categoria, subcategoria, descricao, capitulo.
- Estrat�gia de importa��o e atualiza��o do cat�logo oficial.
- Diferenciar dados oficiais importados de exemplos manuais.

### Dados de exemplo

- N�o tratar procedimentos/valores num�ricos do SQL como cat�logo oficial validado.
- N�o introduzir como seed de produ��o.
- Registrar quais dados precisam ser conferidos com fonte oficial e compet�ncia aplic�vel.

### Views de faturamento

- SQL usa remocoes, projeto usa remocao. Adaptar sem criar tabela paralela.
- Verificar FK do paciente, campo de procedimento e rela��o com compet�ncia SIGTAP.
- N�o adotar automaticamente f�rmula valor_total + km_total * 1.2 (hip�tese, n�o regra oficial).
- Diferenciar valor de refer�ncia do procedimento, estimativa interna e valor efetivamente faturado.
- N�o declarar view correta antes de validar colunas e tipos contra schema real.

### Seguran�a

- Definir como consultas respeitar�o tenant, unidade e permiss�es.
- Avaliar RLS e exposi��o de dados pessoais em views.
- N�o conceder acesso p�blico nem introduzir permiss�es amplas.

### Busca e desempenho

- Avaliar �ndices de busca textual em portugu�s e �ndices de c�digo.
- Confirmar extens�o e configura��o necess�rias antes de criar �ndices.
- Evitar �ndices duplicados e objetos redundantes.
