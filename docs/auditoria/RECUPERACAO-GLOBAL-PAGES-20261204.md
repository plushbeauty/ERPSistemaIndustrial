# Auditoria inicial de recuperação global das Pages — SYSNQRA

- Data da coleta: 2026-12-04 (logs GitHub Actions registrados em 2026-12-05 UTC)
- Repositório: `plushbeauty/ERPSistemaIndustrial`
- Branch de trabalho: `fix/auditoria-pages-recovery-20261204`
- Base: `main` — `33c8b3aefee2e1b62e149d1a88db78f754afa407`
- Workflow: ERP Industrial CI, run `47457237233`, job `145473677598`
- Etapa fatal: `npm run verify:official-screens-lock`
- Resultado: FALHA; as etapas seguintes (migrations, Auth Master, naming, Supabase, TypeScript, ESLint, auditorias, lazy imports, build e rotas) foram puladas. Não há evidência neste run sobre o estado desses checks.

## 1. Falhas comprovadas pelo log

O verificador identificou 53 arquivos sob `src/pages/`, `src/features/` ou `src/modules/` que não são alcançáveis por imports literais a partir de `src/AppBootstrap.tsx` e `src/AppEntryV2.tsx`. Isso é uma falha do contrato de alcançabilidade, não prova isolada de que todos os arquivos devam receber rotas novas. Cada arquivo precisa ser classificado como página funcional a integrar, duplicata/alias, implementação substituída ou arquivo legado a preservar em arquivo histórico antes de qualquer decisão.

### Arquivos sem alcançabilidade detectados

1. `src/pages/Financeiro/Controladoria_Lucratividade_Margens .tsx`
2. `src/pages/Financeiro/Financeiro_Central_Titulos.tsx`
3. `src/pages/Financeiro/Financeiro_Centro_de_Custos.tsx`
4. `src/pages/Financeiro/Financeiro_Conciliacao_Bancaria .tsx`
5. `src/pages/Financeiro/Financeiro_Conciliacao_Bancaria.tsx`
6. `src/pages/Financeiro/Financeiro_Custo_Padrao .tsx`
7. `src/pages/Financeiro/Financeiro_Custo_Padrao.tsx`
8. `src/pages/Financeiro/Financeiro_DRE_Gerencial .tsx`
9. `src/pages/Financeiro/Financeiro_DRE_Gerencial.tsx`
10. `src/pages/Financeiro/Financeiro_Fluxo_de_Caixa.tsx`
11. `src/pages/Financeiro/Financeiro_Plano_de_Contas.tsx`
12. `src/pages/Financeiro/Financeiro_Retificacao_Auditavel.tsx`
13. `src/pages/Financeiro/Financeiro_Titulos_Pagar.tsx`
14. `src/pages/Financeiro/Financeiro_Titulos_Receber_Baixa.tsx`
15. `src/pages/Financeiro/baixa-titulo/FinanceiroBaixaTitulo.tsx`
16. `src/pages/Financeiro/centro-custos/FinanceiroCentroCustos.tsx`
17. `src/pages/Financeiro/conciliacao-bancaria/FinanceiroConciliacaoBancaria.tsx`
18. `src/pages/Financeiro/custo-padrao/FinanceiroCustoPadrao.tsx`
19. `src/pages/Financeiro/dre-gerencial/FinanceiroDREGerencial.tsx`
20. `src/pages/Financeiro/plano-contas/FinanceiroPlanoContas.tsx`
21. `src/pages/Fiscal/FiscalIbsCbsScreen.tsx`
22. `src/pages/Fiscal/Fiscal_Ano_Fiscal .tsx`
23. `src/pages/Fiscal/Fiscal_Auditoria_Documental.tsx`
24. `src/pages/Fiscal/Fiscal_Carteira_NFe.tsx`
25. `src/pages/Fiscal/Fiscal_Central_Integrada.tsx`
26. `src/pages/Fiscal/Fiscal_Classificacao.tsx`
27. `src/pages/Fiscal/Fiscal_Emissao_NFe.tsx`
28. `src/pages/Fiscal/Fiscal_Estorno_Lancamentos.tsx`
29. `src/pages/Fiscal/Fiscal_Pendencias_NFe.tsx`
30. `src/pages/Fiscal/Fiscal_Previsao_Caixa.tsx`
31. `src/pages/Fiscal/Fiscal_Razao_Geral.tsx`
32. `src/pages/Fiscal/Fiscal_Regras_Tributarias.tsx`
33. `src/pages/Fiscal/Fiscal_Validacao_Compras.tsx`
34. `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx`
35. `src/pages/compras/pedidos-recebimento/ComprasPedidosRecebimento.tsx`
36. `src/pages/configuracoes/Administracao_Acesso_Empresa.tsx`
37. `src/pages/diretoria/painel-executivo/DiretoriaPainelExecutivo.tsx`
38. `src/pages/engenharia/Engenharia_Roteiro_Producao_BOM .tsx`
39. `src/pages/estoque/Estoque_Movimentacoes_Saldo_Almoxarifado.tsx`
40. `src/pages/estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx`
41. `src/pages/manutencao/manutencao/rdensServico.tsx`
42. `src/pages/pcp/Chao_de_Fabrica_MES.tsx`
43. `src/pages/pcp/Chao_de_Fabrica_Terminal_Operador.tsx`
44. `src/pages/pcp/Engenharia_Roteiro_Producao_BOM.tsx`
45. `src/pages/pcp/PCP_Capacidade_Fabril_Carga_Maquina.tsx`
46. `src/pages/pcp/PCP_Explosao_MRP_Necessidade_Materiais.tsx`
47. `src/pages/pcp/PCP_Industrial.tsx`
48. `src/pages/pcp/PCP_Ordens_de_Producao.tsx`
49. `src/pages/pcp/PCP_Programacao_Finita_Gantt.tsx`
50. `src/pages/pcp/PCP_Setup_Paradas_Maquina.tsx`
51. `src/pages/pcp/Producao_Moldes_Ferramentaria.tsx`
52. `src/pages/pcp/controle-moagem-mistura/ControleMoagemMistura.tsx`
53. `src/pages/pcp/explosao-mrp/PCPExplosaoMRP.tsx`
54. `src/pages/pcp/ordens-producao/PCPOrdensProducao.tsx`
55. `src/pages/producao/chao-fabrica-mes/ChaoFabricaMES.tsx`
56. `src/pages/producao/moldes/CadastroMoldesFerramentaria.tsx`
57. `src/pages/producao/moldes/troca-molde/TrocaMoldeSetup.tsx`
58. `src/pages/producao/terminal-maquina/TerminalMaquina.tsx`
59. `src/pages/qualidade/inspecao-processo/QualidadeInspecaoProcesso.tsx`

**Contagem corrigida:** o log lista 59 caminhos sem alcançabilidade (não 53). A primeira leitura resumida do run foi imprecisa; esta lista literal do log é a referência para a auditoria.

## 2. Telas protegidas com divergência de hash

O mesmo gate apontou duas telas oficiais modificadas em relação aos hashes cadastrados no verificador:

- `src/pages/cadastro-produtos/FormFichaTecnica.tsx`: esperado `1e9647f8c85e27143455d300326322871587f3ee`; encontrado `d55af9e1217d7feff50861a669bf4baa26bda355`.
- `src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx`: esperado `71dd92112cbbdf9356aebd9dbfe2b965d111d5eb`; encontrado `e5ed70a7e2a8d4e30e1bab86b1e9f8de43c2d05f`.

Não atualizar hashes nem restaurar conteúdo às cegas. Comparar histórico, autorização específica e implementação antes de decidir. A autorização geral de auditoria não elimina o contrato de proteção das telas.

## 3. Estado do pipeline

- Instalação determinística: PASS.
- Lockfile: PASS.
- Vercel config: PASS.
- CI policy: PASS.
- Release lineage: PASS (246 telas em `src/pages`, 15 arquivos obrigatórios, manifesto `1ec181e1`).
- Reset/tenant contract: PASS.
- Official screens lock: FAIL.
- Migration SQL, Auth Master, public naming, Supabase, deploy integrity, TypeScript, ESLint, auditorias, lazy imports, build, verify:build, rotas e contratos posteriores: SKIPPED por causa da falha anterior.

Não declarar TypeScript, lint ou build aprovados/reprovados neste run: eles não foram executados.

## 4. Classificação e plano de recuperação

1. Classificar os 59 caminhos pelo código, imports, histórico, contratos de banco e funções equivalentes já integradas.
2. Para cada implementação válida ainda necessária, integrar a página correta na rota/menu canônicos, sem duplicar telas e sem enfraquecer autenticação/RBAC/RLS/empresa_id.
3. Para implementações substituídas, manter o conteúdo em arquivo histórico versionado antes de qualquer retirada do runtime; não apagar trabalho.
4. Resolver os dois hashes apenas após comparar o conteúdo protegido e a autorização específica; não recalcular hashes para mascarar a falha.
5. Executar novamente o gate completo no SHA de trabalho e só então prosseguir para type-check, lint, auditorias, rotas, build e Preview.

## 5. Restrições

- Não fazer merge em `main` nem publicar em produção nesta etapa.
- Não editar as 14 referências de `verify:approved-ui-lock` sem autorização específica.
- Não remover arquivos para fazer o verificador passar.
- Não criar rotas fictícias apenas para tornar arquivos alcançáveis.
- Não marcar páginas como funcionais com base somente em import/rota.
