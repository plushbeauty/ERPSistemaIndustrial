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


## 9. Auditoria de intenção — commits associados aos deployments ERROR enviados pelo proprietário

A descrição do commit foi tratada como requisito funcional a conferir, não como prova de conclusão. O status abaixo compara os arquivos do commit com a árvore atual de `main` (`33c8b3a...`) e, quando possível, a rota/código atual.

| Commit / intenção declarada | Evidência no commit | Estado em main | Decisão |
|---|---|---|---|
| `52cdb23` — integrar rota protegida IBS/CBS | Adiciona import lazy de `FiscalIbsCbsScreen`, gate `finance.read` e rota `/pageprincipal/fiscal/ibs-cbs`; o commit contém `src/pages/FiscalIbsCbsScreen.tsx` no caminho raiz | Main contém outra implementação em `src/pages/Fiscal/FiscalIbsCbsScreen.tsx`, mas não há import/rota IBS-CBS em `AppEntryV2` | NÃO APLICADO. Antes de integrar, confirmar permissão fiscal correta e usar o caminho canônico existente; não criar segunda implementação |
| `18761fa`, `a5a9809`, `879381b` — login central em modal na Home | `a5a9809` implementa estado, foco, Escape, trap de Tab e usa `IndustrialLoginDirect`; `879381b` cria CSS; `18761fa` faz `/login` renderizar a Home | Main mantém `LoginBootstrap` como tela separada e a Home ativa é a versão antiga; não há `industrial-login-modal.css` | NÃO APLICADO. A alteração de `18761fa` isoladamente remove o `getSession()` do bootstrap e quebraria o lock; implementar modal sem remover o gate de sessão |
| `14abf7e`, `0ca09db` — Tela de Teste de Cadastro de Produto | Cria `CadastroProdutoDemo.tsx` e CSS responsivo; a própria tela declara que é demonstração sem persistência | Main não contém a página, CSS ou rota | NÃO APLICADO. Se integrada, deve ficar claramente marcada como demonstração, sem substituir o cadastro real |
| `424a7d6`, `f694286` — preservar fonte IBS/CBS fora do build | Remove a implementação do runtime e a arquiva em `docs/archive/pending-pages/FiscalIbsCbsScreen.tsx.txt` | Main ainda mantém `src/pages/Fiscal/FiscalIbsCbsScreen.tsx` como TSX válido e não roteado | NÃO REPRODUZIDO. Não arquivar automaticamente: a implementação atual é diferente e deve ser revisada para integração segura |
| `9064497` — sincronizar hash da Home após revisão autorizada | Atualiza hash do manifesto para `PublicIndustrialHome.tsx` na branch de origem | Main conserva o arquivo antigo e o hash antigo; o contrato `verify:approved-ui-lock` também congela esse arquivo | NÃO APLICADO. A restauração da Home de referência foi feita em componente separado, preservando o arquivo congelado |
| `c6da750`, `f943959`, `dce9f10` — remover termo interno e revisar Ficha Técnica | Atualiza cabeçalho/revisão e remove expressão interna do metadado; commit posterior ajusta hash oficial | Main ainda contém a expressão antiga no cabeçalho e a divergência de hash permanece | NÃO APLICADO. Correção pontual identificada; precisa integrar código e revisão correspondentes antes de sincronizar o manifesto |
| `83991ca`, `16346fa` — corrigir cabeçalho TSX de Cadastro de Produtos e registrar revisão | Restaura abertura `/**`, atualiza revisão para correção sintática; manifesto da branch passa a apontar para o novo blob | Main ainda começa com `* @AUTOR` sem `/**` e mantém hash divergente | NÃO APLICADO. Bloqueador de sintaxe confirmado; correção tem que preceder os gates de TypeScript |
| `4c4f6d5`, `16346fa` — Financeiro: fechar seção e exibir histórico de baixas | Adiciona seção de histórico de liquidações na aba BAIXAS e corrige fechamento JSX; manifesto da branch aponta para o blob corrigido | Main mostra parcelas em aberto, mas não mostra a seção de histórico de baixas; blob diverge do commit corrigido | NÃO APLICADO. Requisito funcional ausente em main, não apenas erro de build |
| `6f9c7d4` — revisão de PCP Industrial (gravação, conferência, rota e datas) | Atualiza manifesto para revisão `REV-PCP-GRAVACAO-CONFERENCIA-ROTA-DATA-20261204-01`; o código correspondente está no commit pai `b8558e85...` | Main mantém blob e revisão antigos `REV-PCP-CHIPE-DE-BANCO-REAL-20261105-01` | NÃO APLICADO. Buscar e revisar o código do commit pai antes de integrar; o commit de hash sozinho não implementa a correção |
| `b95166a`, `ea6e8b0`, `511c4d2`, `829597b` — consolidação documental | Alteram apenas documentos de engenharia/auditoria no branch de consolidação | Não constituem implementação funcional das páginas; a branch documental não é `main` | DOCUMENTAÇÃO, NÃO FEATURE. Manter os documentos como evidência; não contar como correção funcional |

### 9.1 Conclusão da auditoria de intenção

As mensagens dos commits representam entregas funcionais específicas. Em `main`, as entregas de Home, login modal, tela de teste, rota IBS/CBS, correção de Financeiro, correção do cabeçalho de Cadastro de Produtos, revisão da Ficha Técnica e revisão de PCP não estão integralmente aplicadas. Algumas existem somente em branches de Preview que aparecem como ERROR ou READY/STALE; isso não as torna integradas à linha principal.

### 9.2 Próxima sequência de implementação

1. Concluir e validar a restauração da Home aprovada na branch atual.
2. Implementar login modal na Home mantendo o bootstrap de sessão Supabase e o contrato de autenticação.
3. Integrar Tela de Teste em rota pública separada, sem persistência nem substituição do cadastro real.
4. Corrigir os dois bloqueadores do Cadastro de Produtos com revisão correspondente; reconciliar o manifesto apenas com a revisão autorizada e conteúdo exato.
5. Integrar a seção de histórico de baixas do Financeiro e validar paginação/valores reais.
6. Recuperar a correção PCP do commit pai de `6f9c7d4`, com teste de gravação, rota e data.
7. Integrar IBS/CBS após validar caminho canônico, permissão de Fiscal e escopo RLS; manter `PENDENTE_VALIDACAO` até homologação.
8. Reexecutar os gates na ordem, sem promover branch que pare no lock oficial.

## 10. Resultado de CI da restauração da Home

- Run `47458965409` no commit `38b2d442...`: falhou no contrato de reset porque o script antigo exigia a importação da Home congelada como componente ativo. A Home congelada foi preservada; o contrato foi atualizado para verificar a nova Home aprovada como rota ativa.
- Run `47459120586` no commit `3e391a78...`: **Reset and tenant contract PASS**; falhou no passo seguinte, `verify:official-screens-lock`, pelas mesmas 59 fontes sem alcançabilidade e pelas duas divergências de hash de `FormFichaTecnica.tsx` e `ModuloCadastroProdutos.tsx`. Todos os gates posteriores, inclusive TypeScript, ESLint, build e rotas, foram pulados.
- A listagem Vercel para a branch `fix/auditoria-pages-recovery-20261204` ainda não retornou Preview. Logo, não há validação visual/funcional em Vercel para esta restauração.


## 11. Atualização após implementação do login modal — 2026-12-05

- PR de recuperação: #360 — https://github.com/plushbeauty/ERPSistemaIndustrial/pull/360 (draft, base main).
- HEAD observado: `89e0b0b8467abf516509ec6c2ca6e8c4b2ed161e`.
- A Home restaurada recebeu a implementação do modal de login reaproveitando `IndustrialLoginDirect` e o CSS de `879381b`.
- `/login` passou a carregar a Home dentro do `PublicSiteShell`, enquanto `LoginBootstrap` e o `supabase.auth.getSession()` foram preservados. O fluxo não foi validado em browser ainda.
- A tela antiga congelada `src/PublicIndustrialHome.tsx` não foi alterada nesta recuperação. A Home de referência está em `src/PublicIndustrialHomeRedesign.tsx`, com revisão própria.
- CI run `47459441065` (job `145481067682`) no HEAD de recuperação: **Reset and tenant contract PASS**, incluindo Home ativa, sessão Supabase, isolamento de empresa, Master, Page Principal e menus. Falha no gate seguinte `verify:official-screens-lock`.
- O gate lista 59 arquivos sem rota alcançável (incluindo páginas de Financeiro, Fiscal, PCP/MES, Estoque, Comercial, Compras, Diretoria, Engenharia, Manutenção e Qualidade) e duas telas oficiais modificadas sem ordem reconhecida pelo manifesto: `FormFichaTecnica.tsx` e `ModuloCadastroProdutos.tsx`.
- Todos os passos posteriores foram SKIPPED: migration SQL, Auth Master, public naming, Supabase environment, Supabase guard regression, deploy integrity, TypeScript, ESLint, global/brutal/interaction audits, lazy imports, production build, build output, routes, tablet regression, shell/logo contracts, approved UI locks e security no-bypass.
- O status Vercel do commit HEAD indica build-rate-limit; a única implantação listada para a branch durante a consulta estava CANCELED e apontava para commit anterior. Não existe Preview READY desta versão.
- Conclusão: Home e modal estão gravados na branch e passaram pelo contrato de reset/tenant; ainda não foram validados por TypeScript, lint, build, rotas nem browser. PR permanece draft e não deve ser mesclado.

## 12. Critério obrigatório para cada deployment com erro

Para cada commit listado no histórico de deployments, o relatório deve conter:
1. mensagem e diff efetivo do commit;
2. requisito funcional inferido da mensagem/descrição e da alteração;
3. arquivos/páginas esperados;
4. comparação com `main` e com a branch de recuperação;
5. status: aplicado, parcialmente aplicado, não aplicado ou bloqueado;
6. erro real do Vercel/CI e o primeiro gate que interrompeu a execução;
7. evidência de teste funcional, não apenas build;
8. pendência e próximo passo.

Não contar commits de manifesto/documentação como feature implementada. Commit que apenas sincroniza hash não comprova correção funcional. Commit de tela de demonstração não equivale ao cadastro produtivo. Remover arquivo do build e arquivá-lo não equivale a entregar a funcionalidade. Status READY/STALE não comprova que a funcionalidade foi validada na versão atual.


## 13. Correção sintática reconciliada em 2026-12-05

- A revisão do histórico confirmou que o commit assinado e verificado `97a3e17bcf464c699d0b67003d2ea0bcce42b83f` removeu acidentalmente o delimitador inicial `/**` de `src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx` (diff de 119 linhas: 60 adições e 59 remoções). A alteração de 2026-11-27 foi preservada; somente o delimitador foi restaurado.
- A correção foi registrada no commit `812211b43f8c95412fdcf4d85ad42e49bf5078f4`. O hash de conteúdo retornado pelo GitHub foi aplicado literalmente ao manifesto no commit `17b1dc04f67d040f249d44b7473fd65d09f61530`; nenhum hash foi calculado ou inventado manualmente.
- A entrada do manifesto descreve a correção e mantém a validação de build pendente. A reconciliação não declara homologação visual/funcional.
- Os dois workflows acionados pelo push foram cancelados pela política de concorrência antes da execução dos gates. Portanto, esta correção ainda não possui resultado de CI.
- A divergência de `FormFichaTecnica.tsx` continua sem reconciliação. As 59 páginas sem alcançabilidade continuam classificadas como pendência; não foram criadas rotas ou permissões artificiais.
- A rota e os arquivos da demonstração `CadastroProdutoDemo`/CSS não foram encontrados nesta branch nos caminhos verificados. Integração pendente; não foi criado CSS vazio nem substituído o cadastro real.
- Os comandos ESLint, TypeScript, `audit:all` e build continuam sem resultado neste SHA, pois o gate anterior interrompeu a execução antes deles.

- A segunda divergência protegida também foi reconciliada sem falsificação: o commit assinado/verificado `3901d400a34ce2a7c70b2c56f7558fa40779854a` registra a ordem de revisão de integridade de 2026-11-27 na `FormFichaTecnica.tsx` (trava de duplo clique, envio por Enter, confirmação, validação numérica e ausência de regra de SKU). O manifesto agora aponta para o blob exato existente `d55af9e1217d7feff50861a669bf4baa26bda355`, com validação integral ainda pendente.

## 14. Atualização da recuperação e auditoria de schema — 2026-12-05

### 14.1 Especificação NFS-e revisada (somente documentação)

- Commit documental isolado: 26c68f7fe247f6da17d31eb06daa6df074b230aa.
- Documento: docs/fiscal/ESPECIFICACAO-NFSE-PADRAO-NACIONAL-20261108.md.
- Revisão: REV-NFSE-ESPEC-20261205-02.
- Status mantido literalmente: ESPECIFICAÇÃO — NÃO IMPLEMENTAR ATÉ DECISÃO DO PROPRIETÁRIO.
- A decisão arquitetural do proprietário foi registrada como SEFIN Nacional direta, certificado A1 e mTLS via Edge Function. A decisão de canal não libera a implementação; continua necessária autorização específica para abrir essa fase.
- Nenhuma tabela, migration, tela, rota, credencial, chamada SEFIN ou emissão foi criada.

### 14.2 Auditoria Supabase — projeto zsklkydlawgvwgnvxwwx

Consultas somente de leitura em information_schema, constraints e pg_policies confirmaram:

- Entidades existentes: erp_empresas, erp_clientes, erp_pedidos_venda, erp_contas_receber, erp_fiscal_documentos e erp_produtos.
- Não existe tabela erp_faturamento; não foi encontrado faturamento_id nas entidades financeiras/comerciais consultadas.
- erp_pedidos_venda possui empresa_id e cliente_id; erp_contas_receber possui empresa_id e cliente_id; erp_clientes.empresa_id pertence a erp_empresas.id.
- IBS/CBS: erp_empresas.crt/tp_regime_ibs_cbs; erp_produtos.c_ativ_sn/cst_ibs_cbs/c_class_trib; erp_fiscal_documentos.tp_regime_ibs_cbs/v_bc_ibs_cbs/v_ibs/v_cbs/evento_tributacao_sn.
- erp_fiscal_documentos e erp_contas_receber têm políticas tenant/RBAC com erp_current_empresa_id(), erp_is_master() e permissões financeiras; erp_pedidos_venda aplica permissões sales.*.
- A futura NFS-e deve usar empresa_id, cliente_id e, quando a origem for pedido de venda, pedido_venda_id com FK real. Não declarar faturamento_id até existir tabela canônica.

### 14.3 Recuperação de telas do Lote 1

Recuperadas versões React sintaticamente estruturadas da branch fix/mes-pcp-routes-build-20261202, com cabeçalhos de revisão pendente de validação:

| Arquivo | Commit de recuperação | Situação |
|---|---|---|
| src/pages/producao/terminal-maquina/TerminalMaquina.tsx | 7fb64f026c8785a244b6c6beb14063f8ad570831 | Código recuperado; build/rota/RBAC pendentes |
| src/pages/producao/moldes/CadastroMoldesFerramentaria.tsx | 414399660c6217f609ef427807c4c8ad38b1a997 | Código recuperado; build/rota/RBAC pendentes |
| src/pages/producao/chao-fabrica-mes/ChaoFabricaMES.tsx | 362203ff86946a587793ecb1d0e0fe7d95365c92 | Código recuperado; build/rota/RBAC pendentes |

Essas três telas ainda não foram adicionadas ao manifesto oficial nem declaradas homologadas. O gate continua exigindo integração canônica, validação e atualização do manifesto pelo fluxo legítimo.

### 14.4 CadastroProdutoDemo e Fiscal IBS/CBS

- CadastroProdutoDemo e cadastro-produto-demo.css não foram encontrados nos caminhos consultados da branch nem nos resultados de busca de código. Não foi criado CSS vazio nem rota provisória. O resgate histórico segue pendente até localizar o commit/arquivo íntegro exato.
- src/pages/Fiscal/FiscalIbsCbsScreen.tsx existe e consulta erp_empresas, erp_fiscal_documentos e erp_produtos com empresa_id; entretanto, a revisão está PENDENTE_VALIDACAO, o arquivo contém trechos sintaticamente incompletos e não há rota/menu ativo. Não foi conectado nem registrado como tela oficial para não expor uma tela inválida.
- A navegação fiscal existente está em src/components/fiscal/FiscalSidebar.tsx; a rota principal é definida em src/AppEntryV2.tsx. A integração IBS/CBS deve ocorrer após reparar e validar o componente e definir RBAC fiscal explícito.

### 14.5 Inventário exato do gate oficial — 59 caminhos sem alcançabilidade

O run CI 47565968233, commit 362203ff86946a587793ecb1d0e0fe7d95365c92, falhou no passo Official screens immutable lock antes de TypeScript, ESLint e build. O gate listou os seguintes 59 caminhos:

| Módulo | Quantidade |
|---|---:|
| Financeiro | 20 |
| Fiscal | 13 |
| PCP | 13 |
| Produção / Ferramentaria / MES | 4 |
| Qualidade | 1 |
| Estoque | 2 |
| Comercial | 1 |
| Compras | 1 |
| Configurações | 1 |
| Diretoria | 1 |
| Engenharia | 1 |
| Manutenção | 1 |
| **Total** | **59** |

**Financeiro (20):**
- src/pages/Financeiro/Controladoria_Lucratividade_Margens .tsx
- src/pages/Financeiro/Financeiro_Central_Titulos.tsx
- src/pages/Financeiro/Financeiro_Centro_de_Custos.tsx
- src/pages/Financeiro/Financeiro_Conciliacao_Bancaria .tsx
- src/pages/Financeiro/Financeiro_Conciliacao_Bancaria.tsx
- src/pages/Financeiro/Financeiro_Custo_Padrao .tsx
- src/pages/Financeiro/Financeiro_Custo_Padrao.tsx
- src/pages/Financeiro/Financeiro_DRE_Gerencial .tsx
- src/pages/Financeiro/Financeiro_DRE_Gerencial.tsx
- src/pages/Financeiro/Financeiro_Fluxo_de_Caixa.tsx
- src/pages/Financeiro/Financeiro_Plano_de_Contas.tsx
- src/pages/Financeiro/Financeiro_Retificacao_Auditavel.tsx
- src/pages/Financeiro/Financeiro_Titulos_Pagar.tsx
- src/pages/Financeiro/Financeiro_Titulos_Receber_Baixa.tsx
- src/pages/Financeiro/baixa-titulo/FinanceiroBaixaTitulo.tsx
- src/pages/Financeiro/centro-custos/FinanceiroCentroCustos.tsx
- src/pages/Financeiro/conciliacao-bancaria/FinanceiroConciliacaoBancaria.tsx
- src/pages/Financeiro/custo-padrao/FinanceiroCustoPadrao.tsx
- src/pages/Financeiro/dre-gerencial/FinanceiroDREGerencial.tsx
- src/pages/Financeiro/plano-contas/FinanceiroPlanoContas.tsx

**Fiscal (13):**
- src/pages/Fiscal/FiscalIbsCbsScreen.tsx
- src/pages/Fiscal/Fiscal_Ano_Fiscal .tsx
- src/pages/Fiscal/Fiscal_Auditoria_Documental.tsx
- src/pages/Fiscal/Fiscal_Carteira_NFe.tsx
- src/pages/Fiscal/Fiscal_Central_Integrada.tsx
- src/pages/Fiscal/Fiscal_Classificacao.tsx
- src/pages/Fiscal/Fiscal_Emissao_NFe.tsx
- src/pages/Fiscal/Fiscal_Estorno_Lancamentos.tsx
- src/pages/Fiscal/Fiscal_Pendencias_NFe.tsx
- src/pages/Fiscal/Fiscal_Previsao_Caixa.tsx
- src/pages/Fiscal/Fiscal_Razao_Geral.tsx
- src/pages/Fiscal/Fiscal_Regras_Tributarias.tsx
- src/pages/Fiscal/Fiscal_Validacao_Compras.tsx

**PCP (13):**
- src/pages/pcp/Chao_de_Fabrica_MES.tsx
- src/pages/pcp/Chao_de_Fabrica_Terminal_Operador.tsx
- src/pages/pcp/Engenharia_Roteiro_Producao_BOM.tsx
- src/pages/pcp/PCP_Capacidade_Fabril_Carga_Maquina.tsx
- src/pages/pcp/PCP_Explosao_MRP_Necessidade_Materiais.tsx
- src/pages/pcp/PCP_Industrial.tsx
- src/pages/pcp/PCP_Ordens_de_Producao.tsx
- src/pages/pcp/PCP_Programacao_Finita_Gantt.tsx
- src/pages/pcp/PCP_Setup_Paradas_Maquina.tsx
- src/pages/pcp/Producao_Moldes_Ferramentaria.tsx
- src/pages/pcp/controle-moagem-mistura/ControleMoagemMistura.tsx
- src/pages/pcp/explosao-mrp/PCPExplosaoMRP.tsx
- src/pages/pcp/ordens-producao/PCPOrdensProducao.tsx

**Produção / Ferramentaria / MES (4):**
- src/pages/producao/chao-fabrica-mes/ChaoFabricaMES.tsx
- src/pages/producao/moldes/CadastroMoldesFerramentaria.tsx
- src/pages/producao/moldes/troca-molde/TrocaMoldeSetup.tsx
- src/pages/producao/terminal-maquina/TerminalMaquina.tsx

**Qualidade (1):**
- src/pages/qualidade/inspecao-processo/QualidadeInspecaoProcesso.tsx

**Estoque (2):**
- src/pages/estoque/Estoque_Movimentacoes_Saldo_Almoxarifado.tsx
- src/pages/estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx

**Demais módulos:**
- Comercial: src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx
- Compras: src/pages/compras/pedidos-recebimento/ComprasPedidosRecebimento.tsx
- Configurações: src/pages/configuracoes/Administracao_Acesso_Empresa.tsx
- Diretoria: src/pages/diretoria/painel-executivo/DiretoriaPainelExecutivo.tsx
- Engenharia: src/pages/engenharia/Engenharia_Roteiro_Producao_BOM .tsx
- Manutenção: src/pages/manutencao/manutencao/rdensServico.tsx

### 14.6 Status de build e implantação observado

- O deployment dpl_BK8cEoBaeHSbH4AuUNWRH3NFY2eh (SHA 2e80371c) está ERROR; o log anterior reportou 21 errors, 90 warnings no ESLint, com diagnósticos sintáticos em arquivos de Qualidade, Produção e PCP.
- O CI mais recente observado no SHA 362203ff falhou antes de TypeScript/ESLint/build, no gate oficial, listando 59 caminhos sem alcançabilidade.
- O deployment Vercel associado ao SHA 362203ff estava QUEUED na última consulta. Não há Preview READY confirmado.
- Não foi possível executar npm local neste ambiente sem checkout/rede GitHub. Nenhum resultado local de npm run lint, tsc, audit:all, build ou build:vercel deve ser declarado.
- Nenhuma alteração foi promovida para main; PR #360 permanece sem merge.
