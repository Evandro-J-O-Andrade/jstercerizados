# J&S EMPREGOS — MÓDULO DE VAGAS CONGELADO

STATUS: HOMOLOGADO PELO PROPRIETÁRIO.
POLÍTICA: SOMENTE LEITURA PARA AGENTES.

É TERMINANTEMENTE PROIBIDO alterar, remover, substituir,
reformatar, restaurar ou refatorar qualquer parte do
módulo público de Vagas.

ROTAS PROTEGIDAS:

- /vagas
- /vagas/:slug

ARQUIVOS PROTEGIDOS:

- src/pages/Vagas.tsx
- src/pages/VagaDetalhe.tsx
- src/components/vagas/**
- public/images/vagas/**
- Todos os CSS, manifestos, resolvers, testes e componentes
  diretamente responsáveis pelas páginas de Vagas.

Também são proibidas alterações indiretas que modifiquem
a aparência ou funcionamento dessas rotas.

Ao trabalhar em Home, Serviços ou qualquer outro módulo:

- NÃO editar arquivos de Vagas.
- NÃO modificar VacancyCard.
- NÃO modificar vacancy-portal.css.
- NÃO alterar banners ou galerias Insider.
- NÃO executar git restore/reset/checkout nesses arquivos.
- NÃO alterar CSS global de forma que afete Vagas.
- NÃO substituir dados ou slugs existentes.

Permissão: LER, ANALISAR E DIAGNOSTICAR.

Permissão para modificar: NEGADA.

Se uma tarefa exigir mudanças nesse módulo:
PARAR e informar ao proprietário os arquivos envolvidos.

Esta regra não pode ser revogada por instruções genéricas
de refatoração, modernização ou correção de componentes.
