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


## 6. Inspeção de metadados e exportações — amostra integral dos 59 caminhos

Os 59 arquivos do log foram reabertos diretamente em `main` e tiveram o cabeçalho inicial, imports e exportação principal inspecionados. Esta inspeção é estática; não comprova comportamento no navegador.

### 6.1 Arquivos sem metadados de revisão no início do arquivo

Foram encontrados 21 arquivos sem `@AUTOR`, `@DATA_REVISAO_APROVACAO`, `@REVISAO` e `@STATUS_APROVACAO` nos primeiros 65 linhas. O cabeçalho ausente precisa ser confirmado no arquivo inteiro antes de corrigir; não inserir revisão fictícia:

- `src/pages/Financeiro/baixa-titulo/FinanceiroBaixaTitulo.tsx`
- `src/pages/Financeiro/centro-custos/FinanceiroCentroCustos.tsx`
- `src/pages/Financeiro/conciliacao-bancaria/FinanceiroConciliacaoBancaria.tsx`
- `src/pages/Financeiro/custo-padrao/FinanceiroCustoPadrao.tsx`
- `src/pages/Financeiro/dre-gerencial/FinanceiroDREGerencial.tsx`
- `src/pages/Financeiro/plano-contas/FinanceiroPlanoContas.tsx`
- `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx`
- `src/pages/compras/pedidos-recebimento/ComprasPedidosRecebimento.tsx`
- `src/pages/diretoria/painel-executivo/DiretoriaPainelExecutivo.tsx`
- `src/pages/engenharia/Engenharia_Roteiro_Producao_BOM .tsx`
- `src/pages/estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx`
- `src/pages/manutencao/manutencao/rdensServico.tsx`
- `src/pages/pcp/Engenharia_Roteiro_Producao_BOM.tsx`
- `src/pages/pcp/controle-moagem-mistura/ControleMoagemMistura.tsx`
- `src/pages/pcp/explosao-mrp/PCPExplosaoMRP.tsx`
- `src/pages/pcp/ordens-producao/PCPOrdensProducao.tsx`
- `src/pages/producao/chao-fabrica-mes/ChaoFabricaMES.tsx`
- `src/pages/producao/moldes/CadastroMoldesFerramentaria.tsx`
- `src/pages/producao/moldes/troca-molde/TrocaMoldeSetup.tsx`
- `src/pages/producao/terminal-maquina/TerminalMaquina.tsx`
- `src/pages/qualidade/inspecao-processo/QualidadeInspecaoProcesso.tsx`

### 6.2 Duplicidades e colisões de nomes confirmadas

- `src/pages/Financeiro/Financeiro_DRE_Gerencial .tsx` e `src/pages/Financeiro/Financeiro_DRE_Gerencial.tsx` retornaram o mesmo blob SHA `0f93b180ce33011f5deaedc164a648e65c16a0cf`: são cópias byte a byte, uma com espaço no nome.
- `Financeiro_Custo_Padrao .tsx` e `Financeiro_Custo_Padrao.tsx` têm blobs diferentes, mas exportam o mesmo componente `FinanceiroCustoPadrao`.
- `Financeiro_Conciliacao_Bancaria .tsx` e `Financeiro_Conciliacao_Bancaria.tsx` são arquivos distintos com mesmo nome-base; precisam de diff completo antes de escolher o canônico.
- Há subpastas Financeiro com implementações próprias sem metadados, além dos arquivos mais completos na pasta superior. Não criar rotas para todas sem comparar schema, conteúdo, regras e uso atual.

### 6.3 Indícios de páginas existentes com revisão, mas sem rota alcançável

Os arquivos antigos de Fiscal e PCP incluem revisões datadas de 2026-11-30 e status de consulta/operação preservada. Isso exige análise de destino canônico, não exclusão automática. `FiscalIbsCbsScreen.tsx` está marcado `PENDENTE_VALIDACAO`; a rota correspondente aparece em PR #355, não no `main` auditado.

### 6.4 Bloqueio de sintaxe adicional identificado

`src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx` em `main` inicia com `* @AUTOR` sem o delimitador de abertura `/**`. Isso aparenta ser erro de sintaxe TypeScript/TSX e deve ser confirmado no pipeline. O arquivo também está sob o lock oficial, portanto a correção precisa ser tratada com preservação do contrato e não pode ser mascarada por alteração de hash.

### 6.5 Estado desta inspeção

- Os 59 caminhos foram examinados quanto a metadados iniciais, imports e export principal.
- 21 aparentam não ter cabeçalho de revisão; confirmar o arquivo completo antes de corrigir.
- Duplicidades de nomes e cópias idênticas foram detectadas em Financeiro.
- Nenhuma rota foi adicionada e nenhum arquivo funcional foi removido nesta etapa.
- Nenhuma tela foi declarada funcional ou visualmente homologada.


## 7. Revisão de branch de integração PCP/MES — PR #349

Comparação de `main` (`33c8b3aefee2e1b62e149d1a88db78f754afa407`) com `fix/mes-pcp-routes-build-20261202`:

- Estado: divergente; branch 343 commits à frente e 3 atrás; merge base `eb2c3708a39988c9361f1f26a44363821a4b1b39`.
- PR #349 usa como base `fix/remove-unintegrated-orphan-pages-20261203` (PR #351), não `main`; PR #349 está com `mergeable=false`.
- O diff arquiva/deleta diversos arquivos órfãos de Financeiro, Fiscal, PCP, Estoque e Comercial. Em vários casos cria stubs de 13 linhas nos caminhos substitutos. Também remove arquivos legados e assets HTML/JS/SQL.
- O branch contém correções relevantes de PCP/MES e integrações, mas a estratégia de arquivamento/remoção e o histórico divergente não podem ser incorporados em bloco porque a ordem atual exige preservar conteúdo e funcionalidades, sem apagar páginas apenas para satisfazer o gate.
- Decisão desta auditoria: **não mesclar PR #349 nem sua cadeia (#351/#352/#353) às cegas**. Reaproveitar somente correções isoladas após comparar cada arquivo com o main, preservar código completo em histórico quando comprovadamente substituído, validar a página canônica e revisar o impacto em rotas/menu/segurança.
- A existência de arquivos stubs, mesmo que importáveis, não comprova que as páginas estejam funcionais. Os caminhos substitutos precisam ser avaliados pelo conteúdo real e pela persistência Supabase.


## 8. Auditoria de intenção do deployment de referência — Home aprovada

### Fonte e evidência

- Deployment Vercel: `dpl_3C2o8WXYVhKLj9VCopkCwugFdHvm`
- URL Preview READY (stale): `https://erp-sistema-industrial-72vpebojp-plushbeauty.vercel.app`
- Branch de origem: `feat/moagem-reaproveitamento-it-ac-001-20261201`
- Commit de origem: `e31b8055c0929e0f8c8de1fa05a78b354b8e00ad`
- Mensagem real do commit: `chore(manifest): sincroniza revisões de recebimento e separação`
- Diff real do commit: somente `scripts/telas-oficiais-manifest.json`, duas entradas de hash para `EstoqueSeparacao.tsx` e `RecebimentoMateriais.tsx`. Portanto, o commit em si não foi um commit de implementação da Home; o deployment é a referência de estado da aplicação naquele SHA.
- No snapshot desse deployment, `src/AppBootstrap.tsx` roteava `/` e `/home` para `PublicIndustrialHomeRedesign`, envolvido pelo `PublicSiteShell`.
- A Home dessa referência era `src/PublicIndustrialHomeRedesign.tsx` com revisão anterior `REV-HOME-IMAGEM-UNICA-20261129-01`, imagem única sem carrossel, oito hotspots clicáveis e modal de detalhes com navegação para os módulos.
- A arte `public/images/ImagemPrincipal/principal.png` no snapshot de referência tem Git blob SHA `cead4a9ca7c82013b0ae1d4be44bc7304f7efa98`. O arquivo atual em main `public/images/principal.png` tem o mesmo blob SHA e tamanho (2.194.233 bytes), logo a arte é idêntica; o caminho mudou.

### Regressão confirmada em main

No `main` auditado:
- `src/PublicIndustrialHomeRedesign.tsx`, `src/components/layout/PublicSiteShell.tsx` e os dois CSS correspondentes não existiam.
- `src/AppBootstrap.tsx` direcionava `/` e `/home` para `PublicIndustrialHome` (versão pública antiga, com carrossel/estrutura distinta).
- `src/PublicIndustrialHome.tsx` é arquivo congelado no contrato visual; foi preservado sem alteração.

### Correção aplicada na branch de recuperação

Foram restaurados, sem sobrescrever a página pública congelada:
- `src/PublicIndustrialHomeRedesign.tsx`, com cabeçalho de revisão `REV-HOME-IMAGEM-UNICA-DEPLOY-3C2O8WXYV-20261204-01`, finalidade, autoria, data, fonte de referência e status explicitamente em validação.
- `src/components/layout/PublicSiteShell.tsx` e `src/styles/public-site-shell.css`.
- `src/styles/public-industrial-home-redesign.css`.
- `src/AppBootstrap.tsx` agora aponta `/` e `/home` para a Home restaurada, envolvida pelo shell público. O fluxo `/login`, LoginBootstrap, sessão Supabase e AccessGate foram mantidos.
- A referência de imagem foi ajustada para `/images/principal.png`, caminho existente no main com o mesmo blob SHA da arte original.
- Os caminhos de imagens ilustrativas dos modais são opcionais; o componente já oculta a imagem quando o asset não existe, preservando o conteúdo e o modal.
- Criado `tests/public-home-redesign.test.mjs` para validar a imagem, oito hotspots, presença da página na rota pública, alvos de rotas e fallback de imagem opcional.

### Limites da validação

- A comparação estática confirmou que os oito alvos existem como rotas aninhadas no `AppEntryV2` atual.
- A validação em navegador (clique real em cada hotspot, abertura/fechamento do modal, foco/teclado, redirecionamento com sessão e responsividade) ainda depende do Preview deste branch.
- O status READY do deployment de referência é stale e não valida o código restaurado nesta branch.
- Não alterar o hash congelado de `src/PublicIndustrialHome.tsx`; ele permanece intacto.
