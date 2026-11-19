# Acervo recuperado do diretório público

Estes arquivos estavam dentro de `public/images/global/brand/docs/` e
`public/images/home/cards/` — ou seja, **seriam publicados pelo Hostinger junto
com o site**. Não são ativos do site: são tabelas de referência (CBO, SUS),
auditorias técnicas, planilhas e material de marca.

## Regra aplicada

- Nada voltou para `public/`. O conteúdo interno vive aqui, fora do bundle.
- Arquivos pequenos (< 512 KB) foram copiados para
  `docs/recuperados/legado-public/` preservando o caminho original.
- Arquivos grandes ficam recuperáveis pelo histórico Git (o commit que os
  removeu não é confirmado nesta tarefa):

  ```powershell
  git show HEAD:public/images/global/brand/docs/<arquivo> > docs/recuperados/<arquivo>
  ```

## Resumo

| Situação                                         | Arquivos |
| ------------------------------------------------ | -------- |
| Total classificado                               | 129      |
| Copiado para `docs/recuperados/`                 | 110      |
| Mantido apenas no histórico Git (binário grande) | 19       |

| Tipo                         | Arquivos |
| ---------------------------- | -------- |
| Tabela / dados de referência | 84       |
| Documentação técnica         | 20       |
| Documento PDF                | 10       |
| Base de dados                | 9        |
| Página estática              | 2        |
| Imagem de referência         | 1        |
| Planilha                     | 1        |
| Metadado                     | 1        |
| Outro                        | 1        |

## Arquivos mantidos no histórico (não copiados)

| Arquivo                                                                                | KB      | Tipo                         |
| -------------------------------------------------------------------------------------- | ------- | ---------------------------- |
| `cbo2002-perfilocupacional.csv`                                                        | 17233.2 | Base de dados                |
| `tb_descricao.txt`                                                                     | 17072.6 | Tabela / dados de referência |
| `livro-1-portal-cbo.pdf`                                                               | 10773.9 | Documento PDF                |
| `cbo2002_liv2.pdf`                                                                     | 6304.6  | Documento PDF                |
| `rl_procedimento_ocupacao.txt`                                                         | 4575.6  | Tabela / dados de referência |
| `cbo2002_liv3.pdf`                                                                     | 4073.9  | Documento PDF                |
| `sigtap_digital.pdf`                                                                   | 2848.4  | Documento PDF                |
| `tb_tuss.txt`                                                                          | 2601.5  | Tabela / dados de referência |
| `rl_procedimento_cid.txt`                                                              | 1845.1  | Tabela / dados de referência |
| `tb_procedimento.txt`                                                                  | 1663.3  | Tabela / dados de referência |
| `tb_cid.txt`                                                                           | 1572.1  | Tabela / dados de referência |
| `ortopedia_no_sigtap_uso_de_opm_dr_sergio_okane_fundacao_faculdade_de_medicina_sp.pdf` | 1274.8  | Documento PDF                |
| `tb_sia_sih.txt`                                                                       | 974.2   | Tabela / dados de referência |
| `Dashboard-Gestao-Remocao-Experiencia.html`                                            | 634.7   | Página estática              |
| `cbo2002_lista.pdf`                                                                    | 582.6   | Documento PDF                |
| `tabelasus2025-1.pdf`                                                                  | 553.5   | Documento PDF                |
| `Anel de carregamento neon em transpar\303\252ncia.png`                                | 0       | Imagem de referência         |
| `rl_procedimento_tuss.txt`                                                             | 0       | Tabela / dados de referência |
| `public/images/home/cards/Portfo\314\201lio JS 22.pdf_20260130_185734_0000.pdf`        | 0       | Documento PDF                |

## Inventário completo

| Arquivo original                                                                                                       | KB      | Tipo                         | Destino       |
| ---------------------------------------------------------------------------------------------------------------------- | ------- | ---------------------------- | ------------- |
| `public/images/global/brand/docs/14162037-tabela-sigtap-das-pics-pepic-rs.pdf`                                         | 91.5    | Documento PDF                | copiado       |
| `public/images/global/brand/docs/ANEXO-II-TABELA-PROCEDIMENTOS_SUS-1.pdf`                                              | 491.4   | Documento PDF                | copiado       |
| `public/images/global/brand/docs/AUDITORIA_MODULO_PROFISSIONAL.md`                                                     | 5.6     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/AUDITORIA_RECONCILIACAO_SCHEMA_ENTERPRISE.md`                                         | 4.3     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/AUDITORIA_SEGURANCA_20261009.md`                                                      | 25.6    | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/Anel de carregamento neon em transpar\303\252ncia.png`                                | 0       | Imagem de referência         | histórico git |
| `public/images/global/brand/docs/CBO94 - CBO2002 - Conversao com 90.csv`                                               | 53.3    | Base de dados                | copiado       |
| `public/images/global/brand/docs/CBO94 - CBO2002 - Conversao.csv`                                                      | 27      | Base de dados                | copiado       |
| `public/images/global/brand/docs/CONFLITO_MODELO_IDENTIDADE_PROFISSIONAIS.md`                                          | 6.2     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/CONFLITO_README_PARRUDO.md`                                                           | 2.1     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/DATASUS - Tabela de Procedimentos - Lay-out.xls`                                      | 59.5    | Planilha                     | copiado       |
| `public/images/global/brand/docs/DESENHO_TECNICO_CENTRAL_USUARIOS_PROFISSIONAIS.md`                                    | 4.2     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/Dashboard-Gestao-Remocao-Experiencia.html`                                            | 634.7   | Página estática              | histórico git |
| `public/images/global/brand/docs/Dashboard-Gestao-Remocao-Experiencia.md`                                              | 0.9     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/LEIA_ME.TXT`                                                                          | 14.1    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/MATRIZ_MESTRA_SCHEMA_METAIA.md`                                                       | 6.8     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/P1.1-inventario-rbac.md`                                                              | 14.2    | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/P1.2-matriz-responsabilidades.md`                                                     | 10.1    | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/P1.3-mapeamento-permissoes.md`                                                        | 10.5    | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/PLANO_IMPLEMENTACAO_SCHEMA_ENTERPRISE.md`                                             | 0.9     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/REMOCAO_ALPHA_FLUXOS_OPERACIONAIS.md`                                                 | 1       | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/REMOCAO_ALPHA_INVENTARIO_DADOS_E_LACUNAS.md`                                          | 0.9     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/REMOCAO_ALPHA_MATRIZ_MESTRE_PRODUTO.md`                                               | 1.6     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/REMOCAO_ALPHA_MATRIZ_PERFIS_E_PERMISSOES.md`                                          | 0.8     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/REMOCAO_ALPHA_PLANO_DE_IMPLEMENTACAO.md`                                              | 0.9     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/Sistema-Remocao-Alpha-Blueprint.html`                                                 | 202.7   | Página estática              | copiado       |
| `public/images/global/brand/docs/Sistema-Remocao-Alpha-Blueprint.md`                                                   | 3.3     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/catalogos/README.md`                                                                  | 1.4     | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/cbo2002-familia.csv`                                                                  | 32.6    | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002-grande-grupo.csv`                                                             | 1.3     | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002-ocupacao.csv`                                                                 | 105.7   | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002-perfilocupacional.csv`                                                        | 17233.2 | Base de dados                | histórico git |
| `public/images/global/brand/docs/cbo2002-sinonimo.csv`                                                                 | 289.8   | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002-subgrupo-principal.csv`                                                       | 6.3     | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002-subgrupo.csv`                                                                 | 25.6    | Base de dados                | copiado       |
| `public/images/global/brand/docs/cbo2002_lista.pdf`                                                                    | 582.6   | Documento PDF                | histórico git |
| `public/images/global/brand/docs/cbo2002_liv2.pdf`                                                                     | 6304.6  | Documento PDF                | histórico git |
| `public/images/global/brand/docs/cbo2002_liv3.pdf`                                                                     | 4073.9  | Documento PDF                | histórico git |
| `public/images/global/brand/docs/config.inf`                                                                           | 0       | Metadado                     | copiado       |
| `public/images/global/brand/docs/layout.txt`                                                                           | 7       | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/livro-1-portal-cbo.pdf`                                                               | 10773.9 | Documento PDF                | histórico git |
| `public/images/global/brand/docs/ortopedia_no_sigtap_uso_de_opm_dr_sergio_okane_fundacao_faculdade_de_medicina_sp.pdf` | 1274.8  | Documento PDF                | histórico git |
| `public/images/global/brand/docs/requirements/ESCOPO_GESTAO_ACESSOS_SEED_RELATORIOS.md`                                | 20.9    | Documentação técnica         | copiado       |
| `public/images/global/brand/docs/rl_excecao_compatibilidade.txt`                                                       | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_excecao_compatibilidade_layout.txt`                                                | 0.3     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_cid.txt`                                                              | 1845.1  | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/rl_procedimento_cid_layout.txt`                                                       | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_comp_rede.txt`                                                        | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_comp_rede_layout.txt`                                                 | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_compativel.txt`                                                       | 451.4   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_compativel_layout.txt`                                                | 0.3     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_detalhe.txt`                                                          | 218.5   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_detalhe_layout.txt`                                                   | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_habilitacao.txt`                                                      | 291.6   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_habilitacao_layout.txt`                                               | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_incremento.txt`                                                       | 113.8   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_incremento_layout.txt`                                                | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_leito.txt`                                                            | 80.5    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_leito_layout.txt`                                                     | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_modalidade.txt`                                                       | 158.2   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_modalidade_layout.txt`                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_ocupacao.txt`                                                         | 4575.6  | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/rl_procedimento_ocupacao_layout.txt`                                                  | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_origem.txt`                                                           | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_origem_layout.txt`                                                    | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_registro.txt`                                                         | 152.5   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_registro_layout.txt`                                                  | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_regra_cond.txt`                                                       | 60.9    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_regra_cond_layout.txt`                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_renases.txt`                                                          | 115.5   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_renases_layout.txt`                                                   | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_servico.txt`                                                          | 96.1    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_servico_layout.txt`                                                   | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_sia_sih.txt`                                                          | 152.4   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_sia_sih_layout.txt`                                                   | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/rl_procedimento_tuss.txt`                                                             | 0       | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/rl_procedimento_tuss_layout.txt`                                                      | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/sigtap_digital.pdf`                                                                   | 2848.4  | Documento PDF                | histórico git |
| `public/images/global/brand/docs/tabelasus2025-1.pdf`                                                                  | 553.5   | Documento PDF                | histórico git |
| `public/images/global/brand/docs/tb_cid.txt`                                                                           | 1572.1  | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/tb_cid_layout.txt`                                                                    | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_componente_rede.txt`                                                               | 3.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_componente_rede_layout.txt`                                                        | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_descricao.txt`                                                                     | 17072.6 | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/tb_descricao_detalhe.txt`                                                             | 235     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_descricao_detalhe_layout.txt`                                                      | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_descricao_layout.txt`                                                              | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_detalhe.txt`                                                                       | 7.3     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_detalhe_layout.txt`                                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_financiamento.txt`                                                                 | 0.8     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_financiamento_layout.txt`                                                          | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_forma_organizacao.txt`                                                             | 47.2    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_forma_organizacao_layout.txt`                                                      | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_grupo.txt`                                                                         | 1       | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_grupo_habilitacao.txt`                                                             | 8.4     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_grupo_habilitacao_layout.txt`                                                      | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_grupo_layout.txt`                                                                  | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_habilitacao.txt`                                                                   | 58.2    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_habilitacao_layout.txt`                                                            | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_modalidade.txt`                                                                    | 0.4     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_modalidade_layout.txt`                                                             | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_ocupacao.txt`                                                                      | 419.5   | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_ocupacao_layout.txt`                                                               | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_procedimento.txt`                                                                  | 1663.3  | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/tb_procedimento_layout.txt`                                                           | 0.5     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_rede_atencao.txt`                                                                  | 0.3     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_rede_atencao_layout.txt`                                                           | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_registro.txt`                                                                      | 0.6     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_registro_layout.txt`                                                               | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_regra_condicionada.txt`                                                            | 60.9    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_regra_condicionada_layout.txt`                                                     | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_renases.txt`                                                                       | 31.8    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_renases_layout.txt`                                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_rubrica.txt`                                                                       | 4.9     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_rubrica_layout.txt`                                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_servico.txt`                                                                       | 9.6     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_servico_classificacao.txt`                                                         | 69.8    | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_servico_classificacao_layout.txt`                                                  | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_servico_layout.txt`                                                                | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_sia_sih.txt`                                                                       | 974.2   | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/tb_sia_sih_layout.txt`                                                                | 0.2     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_sub_grupo.txt`                                                                     | 7.8     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_sub_grupo_layout.txt`                                                              | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_tipo_leito.txt`                                                                    | 2.8     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_tipo_leito_layout.txt`                                                             | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/tb_tuss.txt`                                                                          | 2601.5  | Tabela / dados de referência | histórico git |
| `public/images/global/brand/docs/tb_tuss_layout.txt`                                                                   | 0.1     | Tabela / dados de referência | copiado       |
| `public/images/global/brand/docs/versao`                                                                               | 0       | Outro                        | copiado       |
| `public/images/home/cards/Portfo\314\201lio JS 22.pdf_20260130_185734_0000.pdf`                                        | 0       | Documento PDF                | histórico git |
