# CHECKLIST EXECUTIVO DE RECUPERAÇÃO — SYSNQRA ERP INDUSTRIAL
**Branch:** `fix/auditoria-pages-recovery-20261204`
**Projeto Supabase:** `zsklkydlawgvwgnvxwwx`
**Padrão Visual:** `docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md` + `Padrao_Visual_Azul_Global.css`

## REGRAS DE EXECUÇÃO PARA O AGENTE
1. **ZERO RODEIOS NO CHAT:** Não escreva relatórios longos nem justificativas na conversa. Execute as alterações diretamente nos arquivos, marque `[x]` neste checklist e registre qualquer nota técnica exclusivamente na seção **Diário Técnico** abaixo.
2. **ZERO DADOS FICTÍCIOS:** Nunca use mocks ou colunas inexistentes. Mantenha isolamento por `empresa_id` e RLS real.
3. **PROIBIDO FALSIFICAR HASHES:** Nunca altere hashes para mascarar divergências.
4. **NFS-e TRAVADA:** Manter `docs/fiscal/ESPECIFICACAO-NFSE-PADRAO-NACIONAL-20261108.md` como **NÃO IMPLEMENTAR** até conclusão desta recuperação.

---

## FASE 1 — CONTRATOS BASE E ERROS DE COMPILAÇÃO
- [x] Cabeçalho TSX de `ModuloCadastroProdutos.tsx` corrigido
- [x] Hashes de `ModuloCadastroProdutos.tsx` e `FormFichaTecnica.tsx` auditados e reconciliados
- [x] `PublicIndustrialHomeRedesign` e `LoginBootstrap` (modal `/login`) alinhados nos contratos
- [x] Gate de nomenclatura pública (`verify:public-naming`) aprovado
- [x] Remoção do wrapper incompatível `PCPOrdensProducao.tsx` e restauração de `PCPOrdens.tsx`
- [ ] Resgatar `CadastroProdutoDemo` e seu CSS em rota pública separada (sem misturar com o cadastro real)

---

## FASE 2 — RECONCILIAÇÃO DAS 57 PÁGINAS SEM ALCANÇABILIDADE (`verify:official-screens-lock`)
> Para cada arquivo pendente: (a) se for evolução válida, gravar na página canônica, conectar rota + menu + permissão RBAC e excluir versão velha duplicada; (b) se for arquivo morto/legado já substituído, confirmar zero referências e excluir.

### Lote A — Fiscal (13 arquivos, incluindo IBS/CBS)
- [ ] Conectar `FiscalIbsCbsScreen.tsx` na rota oficial, menu Fiscal e permissão RBAC (validando `erp_empresas`, `erp_produtos`, `erp_fiscal_documentos` e RLS por `empresa_id`)
- [ ] Reconciliar ou remover os demais 12 arquivos pendentes do módulo Fiscal

### Lote B — Financeiro (20 arquivos)
- [ ] Reconciliar ou remover os 20 arquivos pendentes do módulo Financeiro (conectando rotas, menu e RBAC nas telas válidas)

### Lote C — PCP (12 arquivos) e Produção (4 arquivos)
- [ ] Reconciliar ou remover os 12 arquivos pendentes de PCP e 4 de Produção

### Lote D — Demais Módulos (8 arquivos)
- [ ] Estoque (2 arquivos)
- [ ] Comercial (1 arquivo)
- [ ] Compras (1 arquivo)
- [ ] Configurações (1 arquivo)
- [ ] Diretoria (1 arquivo)
- [ ] Engenharia (1 arquivo)
- [ ] Manutenção (1 arquivo)

---ORDEM EXPLÍCITA DO PROPRIETÁRIO PARA ATUALIZAÇÃO DE CONTRATO E LIMPEZA DE DUPLICATAS (EXECUÇÃO DIRETA SEM RODEIOS).

Eu, como proprietário do projeto (`plushbeauty/ERPSistemaIndustrial`), **AUTORIZO EXPLICITAMENTE** a nova revisão contratual e a atualização dos hashes oficiais no manifesto para as duas telas abaixo, preservando as melhorias funcionais já validadas nelas:
1. `src/pages/cadastro-produtos/FormFichaTecnica.tsx` -> novo hash aprovado: `d55af9e1217d7feff50861a669bf4baa26bda355`
2. `src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx` -> novo hash aprovado: `e5ed70a7e2a8d4e30e1bab86b1e9f8de43c2d05f`

Agora execute a limpeza completa dos 59 itens apontados pelo `verify:official-screens-lock` seguindo estas 4 regras objetivas:

### REGRA 1: ELIMINAR ARQUIVOS COM ESPAÇO NO NOME E DUPLICATAS OBSOLETAS (`git rm`)
Compare o conteúdo de cada grupo duplicado abaixo, **mantenha apenas 1 versão canônica oficial** (a mais completa/recente conectada ao schema real do Supabase e ao `PADRAO-VISUAL-GLOBAL.md`) e **delete fisicamente (`git rm`)** todas as cópias velhas e arquivos com espaço antes do `.tsx`:
- **Financeiro:**
  - `Financeiro_Conciliacao_Bancaria .tsx` (com espaço) vs `Financeiro_Conciliacao_Bancaria.tsx` vs `conciliacao-bancaria/FinanceiroConciliacaoBancaria.tsx` -> manter apenas 1 canônica e deletar as outras 2.
  - `Financeiro_Custo_Padrao .tsx` (com espaço) vs `Financeiro_Custo_Padrao.tsx` vs `custo-padrao/FinanceiroCustoPadrao.tsx` -> manter apenas 1 canônica e deletar as outras 2.
  - `Financeiro_DRE_Gerencial .tsx` (com espaço) vs `Financeiro_DRE_Gerencial.tsx` vs `dre-gerencial/FinanceiroDREGerencial.tsx` -> manter apenas 1 canônica e deletar as outras 2.
  - `Financeiro_Centro_de_Custos.tsx` vs `centro-custos/FinanceiroCentroCustos.tsx` -> manter 1 e deletar a outra.
  - `Financeiro_Plano_de_Contas.tsx` vs `plano-contas/FinanceiroPlanoContas.tsx` -> manter 1 e deletar a outra.
  - `Financeiro_Titulos_Receber_Baixa.tsx` vs `baixa-titulo/FinanceiroBaixaTitulo.tsx` -> manter 1 e deletar a outra.
  - `Controladoria_Lucratividade_Margens .tsx` -> remover o espaço do nome do arquivo (`Controladoria_Lucratividade_Margens.tsx`) e conectar na rota/menu de Financeiro/Controladoria.
  - Conectar também `Financeiro_Central_Titulos.tsx`, `Financeiro_Fluxo_de_Caixa.tsx`, `Financeiro_Retificacao_Auditavel.tsx` e `Financeiro_Titulos_Pagar.tsx` às rotas e menus oficiais (ou consolidar se já existir tela oficial ativa no roteador).
- **Engenharia, PCP e Produção:**
  - `src/pages/engenharia/Engenharia_Roteiro_Producao_BOM .tsx` (com espaço) vs `src/pages/pcp/Engenharia_Roteiro_Producao_BOM.tsx` -> manter apenas 1 canônica sem espaço e deletar a outra.
  - `PCP_Explosao_MRP_Necessidade_Materiais.tsx` vs `explosao-mrp/PCPExplosaoMRP.tsx` -> manter 1 e deletar a outra.
  - `Chao_de_Fabrica_MES.tsx` vs `producao/chao-fabrica-mes/ChaoFabricaMES.tsx` -> manter 1 e deletar a outra.
  - `Chao_de_Fabrica_Terminal_Operador.tsx` vs `producao/terminal-maquina/TerminalMaquina.tsx` -> manter 1 e deletar a outra.
  - `Producao_Moldes_Ferramentaria.tsx` vs `producao/moldes/CadastroMoldesFerramentaria.tsx` -> manter 1 e deletar a outra.
  - `PCP_Ordens_de_Producao.tsx` vs `ordens-producao/PCPOrdensProducao.tsx` -> manter apenas a versão oficial ligada à rota e deletar a sobra.
  - Conectar `PCP_Capacidade_Fabril_Carga_Maquina.tsx`, `PCP_Industrial.tsx`, `PCP_Programacao_Finita_Gantt.tsx`, `PCP_Setup_Paradas_Maquina.tsx`, `controle-moagem-mistura/ControleMoagemMistura.tsx` e `producao/moldes/troca-molde/TrocaMoldeSetup.tsx` às rotas/menus oficiais (ou deletar se já houver versão oficial ativa).
- **Estoque, Manutenção e Qualidade:**
  - `Estoque_Movimentacoes_Saldo_Almoxarifado.tsx` vs `movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx` -> manter 1 e deletar a outra.
  - `src/pages/manutencao/manutencao/rdensServico.tsx` -> corrigir o nome/caminho para o padrão oficial de Ordens de Serviço de Manutenção (ou deletar se for sobra duplicada da tela oficial já existente).
  - `src/pages/qualidade/inspecao-processo/QualidadeInspecaoProcesso.tsx` -> verificar se já existe tela oficial de Inspeção de Processo ativa; consolidar ou deletar a cópia sem rota.

### REGRA 2: CONECTAR MÓDULO FISCAL (13 TELAS INCLUINDO `FiscalIbsCbsScreen.tsx`) E TELAS ÚNICAS
- Renomear `Fiscal_Ano_Fiscal .tsx` (removendo o espaço).
- Para `FiscalIbsCbsScreen.tsx` e as demais 12 telas de `src/pages/Fiscal/`, além de `ComercialPedidosFaturamento.tsx`, `ComprasPedidosRecebimento.tsx`, `Administracao_Acesso_Empresa.tsx` e `DiretoriaPainelExecutivo.tsx`: verificar se já existe tela ativa no roteador (`AppEntryV2.tsx` / `AppBootstrap.tsx`). Se não existir, conectar rota canônica + menu + permissão RBAC; se já existir tela oficial equivalente, consolidar o código válido e deletar o arquivo duplicado.

### REGRA 3: ATUALIZAR O MANIFESTO OFICIAL E VALIDAR TUDO
1. Registre os novos hashes aprovados acima (`FormFichaTecnica.tsx` e `ModuloCadastroProdutos.tsx`) e as telas canônicas integradas no manifesto oficial.
2. Rode `npm run verify:official-screens-lock` até retornar `0` erros.
3. Rode `npx tsc --noEmit`, `npm run lint`, `npm run audit:all` e `npm run build:vercel` até passarem 100%.
4. Não escreva explicações longas no chat; registre os detalhes em `docs/auditoria/CHECKLIST-RECUPERACAO-EXECUTIVA.md` e faça o commit consolidado na branch `fix/auditoria-pages-recovery-20261204`.


## FASE 3 — GATES FINAIS E HOMOLOGAÇÃO VERCEL
- [ ] `verify:official-screens-lock` PASS (0 arquivos órfãos)
- [ ] `tsc --noEmit` PASS (0 erros)
- [ ] `eslint` PASS (0 erros e 0 warnings)
- [ ] `audit:all` (`audit:brutal`, `audit:global`, `audit:interactions`) PASS
- [ ] `npm run build:vercel` PASS
- [ ] Preview Vercel da branch `fix/auditoria-pages-recovery-20261204` com status **READY**
- [ ] Validação no navegador: Home (`PublicIndustrialHomeRedesign`), Login Modal, IBS/CBS, Financeiro, PCP/MES e isolamento multi-empresa
- [ ] Merge seguro na branch `main`

---

## DIÁRIO TÉCNICO DO AGENTE (REGISTRAR AQUI EM VEZ DE FALAR NO CHAT)
- *Agente: registre aqui de forma objetiva o que foi alterado, removido ou corrigido em cada lote.*

- 2026-12-05 — Contrato das duas telas de Cadastro de Produtos reconciliado conforme ordem explícita do proprietário: hashes oficiais atualizados para FormFichaTecnica.tsx (d55af9e1217d7feff50861a669bf4baa26bda355) e ModuloCadastroProdutos.tsx (e5ed70a7e2a8d4e30e1bab86b1e9f8de43c2d05f). Não houve alteração do código dessas telas nesta operação. A lista de 57 telas sem alcançabilidade permanece pendente de análise por lote; nenhum arquivo foi removido ou rota/RBAC criada sem inspeção. Gates locais não executados neste ambiente.
- 2026-12-05 — Corrigido o resolver de imports locais em `scripts/verify-lazy-imports.mjs`: diretórios existentes não são mais lidos como arquivos; o resolvedor continua para `index.tsx/index.ts`. Commit: `7983279a3c879dd0e841201c541a99768deae28d`.
- 2026-12-05 — Home pública do branch de recuperação alinhada ao redesign aprovado: removidas as cinco artes antigas de `public/images/carrossel`; contrato `verify:carousel-artes` atualizado para validar `PublicIndustrialHomeRedesign`, `/images/principal.png`, hotspots, painéis flutuantes, login modal e ausência do diretório legado. Commits: `1107928` a `55b0178` (remoção das artes) e `d34c15780931ec428b1c225e1b5ea4aa8c7f7ea5` (contrato).
- 2026-12-05 — Removidas seis cópias órfãs/incompletas de Financeiro em subpastas `baixa-titulo`, `centro-custos`, `conciliacao-bancaria`, `custo-padrao`, `dre-gerencial` e `plano-contas`. Preservadas as versões canônicas existentes em `src/pages/Financeiro/`, que possuem implementação mais completa e/ou carimbo de revisão. A integração de rota/menu/RBAC e a reconciliação dos demais órfãos continuam pendentes; o gate `verify:official-screens-lock` ainda falha e não foi contornado.
- 2026-12-05 — Preservação histórica concluída para as seis duplicatas Financeiro removidas do runtime: conteúdo original copiado byte a byte para `docs/archive/pending-pages/Financeiro/**` com extensão `.tsx.txt`, antes de qualquer nova decisão de integração. Blobs de origem preservados: `4180592`, `e170c43`, `b4bde3e`, `9f72f89`, `0759b3d`, `18ddfa2`. Arquivos originais não foram descartados do histórico Git; os arquivos de arquivo permitem inspeção sem incluí-los no lint/compilação do runtime.
- 2026-12-05 — CI no commit `f873bd6e8c9aca303debbbcb397a7b93d3b9901f` (run `47578681204`, job `145857867713`) voltou a falhar exclusivamente no primeiro gate executado, `verify:official-screens-lock`. O relatório atualizado lista 53 caminhos órfãos restantes; TypeScript, ESLint, lazy-imports, build e rotas foram SKIPPED. Não há evidência de aprovação desses gates neste SHA.
- 2026-12-05 — Reabertura dos sete arquivos restantes com diagnóstico sintático no ESLint revelou JSX incompleto e trechos literais `Use o código com cuidado.` em Comercial, Compras, Estoque, Manutenção, PCP Moagem/Mistura e PCP Explosão MRP; também foi confirmada estrutura JSX sem fechamento em TrocaMoldeSetup. Esses arquivos não serão conectados por rotas artificiais nem considerados prontos. Correção/reconstrução com base em histórico íntegro e schema real segue pendente.

- 2026-12-05 — Revisão adicional após os commits informados. Confirmação no SHA `ba825b0a0522d6b6588b0835c2f0c6b76b4f5a6a`: sete arquivos do lote continuam truncados/incompletos (ComercialPedidosFaturamento, ComprasPedidosRecebimento, EstoqueMovimentacaoSaldo, rdensServico, ControleMoagemMistura, PCPExplosaoMRP e TrocaMoldeSetup). Os finais contêm elementos JSX sem conteúdo/fechamento e expressões soltas; não foram reescritos nem conectados às rotas até recuperar implementação íntegra do histórico. A tela de estoque alternativa `Estoque_Movimentacoes_Saldo_Almoxarifado.tsx` é uma implementação extensa distinta e não deve ser substituída sem comparação funcional e de schema.
- 2026-12-05 — Warnings `no-unused-vars` ainda não foram removidos: não aplicar remoção em lote apenas pelo nome citado; cada símbolo deve ser confirmado no arquivo atual para evitar remover uso indireto/JSX ou callback necessário. Nenhum warning foi marcado como resolvido sem execução real do ESLint.
- 2026-12-05 — Corrigido o fallback case-insensitive de `scripts/verify-lazy-imports.mjs`: se o segmento de import casar com diretório por diferença de caixa, procura `index.tsx`, `index.ts`, `index.jsx`, `index.js` antes de retornar; não devolve diretório como alvo de leitura. Preserva resolução exata existente.
- 2026-12-05 — Corrigido teste estático da Home: a asserção passa a exigir o contrato real `/images/principal.png`, em concordância com o componente e a arte única no diretório público. A alteração não muda HTML/CSS/visual.
- 2026-12-05 — Hashes das telas de Cadastro não foram recalculados nesta rodada. A ordem formal registrada no checklist autoriza nova revisão, mas a atualização do manifesto depende de inspeção do diff funcional e confirmação de que o conteúdo atual corresponde à revisão autorizada; não se usa hash para contornar lock.

- 2026-12-05 — CI run `47579441950` no commit `925779aea6acd15d3eee98c59ff470873606f304`: falhou novamente em `verify:official-screens-lock` (job `145860274805`). O bloqueio mantém 41 caminhos sem rota/alcançabilidade e 2 telas congeladas com hashes divergentes; todos os gates posteriores, inclusive TypeScript/ESLint/lazy-imports/build, foram SKIPPED. Portanto, os dois commits desta rodada corrigem código de verificação/teste, mas ainda não têm comprovação de execução PASS. Status Vercel reportado para a branch permanece Error no deployment `6ZrhE8aXYMrt3e28FT8UegA5WvC5`; outro status anterior acusou limite diário de deployments. Não declarar Preview READY.


- 2026-12-06 — Auditoria de código e alcançabilidade executada no HEAD do PR #360 `ae05092a236aac4bc2ee944853e10d3a1c8a65de` (branch `fix/auditoria-pages-recovery-20261204`). Inspecionados o inventário Git recursivo, `AppEntryV2.tsx`, `AppBootstrap.tsx`, `package.json`, manifesto/guard e os arquivos listados no gate por módulo. PR segue aberto, Draft e não mergeable; o gate de telas oficiais continua sendo o primeiro bloqueio, portanto type-check/lint/auditorias/build não podem ser considerados aprovados neste SHA.

- 2026-12-06 — **Defeitos sintáticos confirmados (não conectar às rotas):** `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx`, `src/pages/compras/pedidos-recebimento/ComprasPedidosRecebimento.tsx`, `src/pages/estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx`, `src/pages/manutencao/manutencao/rdensServico.tsx`, `src/pages/pcp/controle-moagem-mistura/ControleMoagemMistura.tsx`, `src/pages/pcp/explosao-mrp/PCPExplosaoMRP.tsx` e `src/pages/producao/moldes/troca-molde/TrocaMoldeSetup.tsx`. Os sete arquivos terminam em JSX/expressões sem fechamento (incluindo botões de ação incompletos); os commits de criação são os únicos encontrados no histórico para esses paths. Não há base íntegra anterior nesses mesmos caminhos. Nenhum foi mascarado, conectado ou reconstruído com dados/RPC inventados.

- 2026-12-06 — **Rotas canônicas já existentes confirmadas em `AppEntryV2.tsx`:** Manutenção/Ordens usa `src/pages/ManutencaoOrdens.tsx`; MRP usa `src/pages/MRPIndustrial.tsx`; ordens de produção usa `src/pages/PCPOrdens.tsx`; capacidade usa `src/pages/PCPCapacidade.tsx`; programação Gantt usa `src/pages/PCPProgramacaoGantt.tsx`; paradas/setup usa `src/pages/PCPParadasMaquina.tsx`; estoque/saldos usa `src/pages/EstoqueAlmoxarifadoCompact.tsx`; inspeção de processo usa `src/pages/qualidade/QualidadeInspecaoProcessoVersionada.tsx`. Os caminhos órfãos correspondentes devem ser comparados funcionalmente e com o schema antes de remoção; a existência de uma rota semelhante não prova equivalência de todas as funções.

- 2026-12-06 — **Duplicidades/alternativas de PCP e Produção em revisão:** `PCP_Industrial.tsx` vs `PCPIndustrial.tsx`; `PCP_Ordens_de_Producao.tsx` vs `PCPOrdens.tsx`; `PCP_Capacidade_Fabril_Carga_Maquina.tsx` vs `PCPCapacidade.tsx`; `PCP_Programacao_Finita_Gantt.tsx` vs `PCPProgramacaoGantt.tsx`; `PCP_Setup_Paradas_Maquina.tsx` vs `PCPParadasMaquina.tsx`; `PCP_Explosao_MRP_Necessidade_Materiais.tsx` e `PCPExplosaoMRP.tsx` vs `MRPIndustrial.tsx`; `PCP/Chao_de_Fabrica_MES.tsx` vs implementação completa `producao/chao-fabrica-mes/ChaoFabricaMES.tsx`; `PCP/Chao_de_Fabrica_Terminal_Operador.tsx` vs rota de `PCPTabletOperador`; `Producao_Moldes_Ferramentaria.tsx`/`CadastroMoldesFerramentaria.tsx` vs `MoldesFerramentaria.tsx`. Não apagar essas alternativas até comparar consultas, RPCs, permissões, fluxos e estado de aprovação.

- 2026-12-06 — **Financeiro/Fiscal:** rotas existentes apontam para implementações canônicas em `features/banking`, `features/fiscal`, `modules/financeiro` e páginas superiores (ex.: `FinanceiroFluxoCaixa`, `FinanceiroCustoPadrao`, `FinanceiroTitulos`, `FinancasContasPagar`, `FiscalPrevisaoCaixa`, `FiscalCarteiraNFe`, `FiscalPendencias`). Há caminhos órfãos com nome duplicado e caminhos únicos sem rota (ex.: plano de contas, retificação auditável, centro de custos, regras tributárias/central integrada). Exige reconciliação individual; não tratar todos os arquivos de um módulo como duplicatas.

- 2026-12-06 — **Fiscal IBS/CBS:** `FiscalIbsCbsScreen.tsx` está íntegra e usa `erp_current_empresa_id` e filtros explícitos por `empresa_id` em documentos/produtos; entretanto, seu próprio cabeçalho registra `PENDENTE_VALIDACAO`, não existe import/rota em `AppEntryV2.tsx`, e as gravações diretas em `erp_empresas`, `erp_produtos` e `erp_fiscal_documentos` ainda exigem conferência das migrations, RLS e autorização RBAC antes de habilitar. Não foi ligada ao menu nem liberada para produção.

- 2026-12-06 — **Outras telas sem rota:** `Administracao_Acesso_Empresa.tsx` e `DiretoriaPainelExecutivo.tsx` têm implementação completa, mas não estão ligadas ao roteador/menu/RBAC nesta branch. `Engenharia_Roteiro_Producao_BOM .tsx` contém espaço no nome e implementação de consulta da BOM homologada; requer comparar com `EngenhariaBOM`/roteiro canônico antes de renomear ou excluir. `Estoque_Movimentacoes_Saldo_Almoxarifado.tsx` (834 linhas) está marcado `PENDENTE_VALIDACAO`; não é equivalente automaticamente a `EstoqueAlmoxarifadoCompact`. `CadastroMoldesFerramentaria.tsx` e `TerminalMaquina.tsx` são recuperações completas, mas ambas estão marcadas `PENDENTE_VALIDACAO` e ainda não estão conectadas.

- 2026-12-06 — **Riscos de completude observados para revisão funcional:** `PCP_Ordens_de_Producao.tsx` possui consulta com `.limit(500)` (linha aproximada 336); `PCP_Programacao_Finita_Gantt.tsx` consulta máquinas/programações/OPs/produtos sem paginação completa; `Chao_de_Fabrica_Terminal_Operador.tsx` limita a consulta de OPs a 200 registros. Validar se esses limites são intencionais e visíveis ao usuário, ou se podem ocultar registros reais. Nenhuma alteração foi feita nesses comportamentos sem confirmar contrato e schema.

- 2026-12-06 — Resultado desta rodada: auditoria estática e de roteamento registrada; nenhum código de página, hash protegido, rota, menu, RBAC, migration ou dado foi alterado nesta etapa. Próxima execução deve corrigir primeiro os sete TSX truncados com recuperação de implementação íntegra ou consolidação comprovada; depois integrar as telas únicas aprovadas e remover apenas duplicatas comprovadas. Gates ainda NÃO executados/aprovados nesta rodada.

- 2026-12-06 — Comparação de contratos Supabase das aparentes duplicatas confirmou que quatro pares **não são funcionalmente intercambiáveis**: `rdensServico.tsx` usa `erp_manut_salvar_ordem`/`erp_manut_concluir_ordem`, enquanto `ManutencaoOrdens.tsx` usa `erp_manutencao_ordens`/`erp_concluir_manutencao`; `PCPExplosaoMRP.tsx` usa `erp_pcp_calcular_explosao_mrp`/`erp_pcp_gerar_requisicoes_mrp`, enquanto `MRPIndustrial.tsx` usa `erp_mrp_explodir` e `erp_mrp_necessidades`; `Chao_de_Fabrica_MES.tsx` registra conferência via `erp_registrar_conferencia_producao`, enquanto `producao/chao-fabrica-mes/ChaoFabricaMES.tsx` usa `erp_pcp_registrar_apontamento_terminal` e `vw_pcp_chao_fabrica_mes`; `EstoqueMovimentacaoSaldo.tsx` usa `erp_est_registrar_movimento_rapido`, enquanto `EstoqueAlmoxarifadoCompact.tsx` usa `erp_estoque_registrar_movimento` e RPCs de inventário. Portanto, não apagar/arquivar essas páginas como duplicatas sem mapear e preservar seus fluxos de negócio e permissões.
- 2026-12-06 — Restauração exata de `src/pages/cadastro-produtos/FormFichaTecnica.tsx` a partir do commit autorizado `3901d400a34c`; blob verificado = hash aprovado `d55af9e1217d7feff50861a669bf4baa26bda355`. Commit da restauração: `18b8479c1f2beeeda7701f2e8bc273f51b8c1072`.
- 2026-12-06 — CI run `47650912511` no commit `18b8479c1f2beeeda7701f2e8bc273f51b8c1072`: o hash divergente de `FormFichaTecnica.tsx` foi resolvido; permanece uma divergência em `ModuloCadastroProdutos.tsx` (manifesto aprovado `e5ed70a7e2a8d4e30e1bab86b1e9f8de43c2d05f`, arquivo atual `0b7ecae81a6d3cf88f0007273a90953e0bf39fd7`). A diferença identificada é o delimitador de comentário `/**` adicionado no commit `b84d86b9c4ea` para reparar o cabeçalho TSX; restaurar o blob antigo `e5ed70a...` reintroduziria erro sintático. Não alterar o manifesto sem registrar essa revisão de cabeçalho. Os 41 caminhos sem rota/alcançabilidade continuam bloqueando o gate; demais verificações foram SKIPPED.

- 2026-12-06 — Manifesto de telas oficiais atualizado somente para refletir o blob real da revisão de cabeçalho TSX já corrigida e autorizada em `ModuloCadastroProdutos.tsx`: `0b7ecae81a6d3cf88f0007273a90953e0bf39fd7`. A revisão do manifesto descreve explicitamente a correção do delimitador de comentário; não houve mudança funcional na tela. Commit: `fc6466b12e87e000a91ec0366c57761f61ed6553`.
- 2026-12-06 — CI run `47651066305` (run #13029), após restauração de `FormFichaTecnica` e reconciliação do cabeçalho de `ModuloCadastroProdutos`: **nenhuma divergência de hash protegido reportada**. O gate ainda falha exclusivamente pelos caminhos sem rota/alcançabilidade; os gates posteriores seguem SKIPPED. A auditoria de rotas e a reconciliação dos fluxos de negócio continuam pendentes.

- 2026-12-06 — **Auditoria de imports relativos em todos os caminhos órfãos do gate:** foi feita resolução estática dos imports locais contra a árvore Git. Diversos arquivos movidos para subpastas mantêm profundidade relativa antiga e apontam para caminhos inexistentes, o que deverá aparecer no TypeScript assim que o gate anterior for liberado. Exemplos confirmados: Financeiro `Financeiro_Central_Titulos`, `Financeiro_Centro_de_Custos`, `Financeiro_Custo_Padrao`, `Financeiro_DRE_Gerencial`, `Financeiro_Fluxo_de_Caixa`, `Financeiro_Plano_de_Contas`, `Financeiro_Retificacao_Auditavel`, `Financeiro_Titulos_Pagar` e `Financeiro_Titulos_Receber_Baixa` usam níveis errados de `../lib`, `../components`, `../layout` ou `../styles`; as duas variantes de `Financeiro_Conciliacao_Bancaria` importam `./bankReconciliationData`, módulo não encontrado na árvore.
- 2026-12-06 — **Imports fiscais quebrados:** `Fiscal_Carteira_NFe`, `Fiscal_Central_Integrada`, `Fiscal_Emissao_NFe`, `Fiscal_Pendencias_NFe`, `Fiscal_Previsao_Caixa`, `Fiscal_Regras_Tributarias` e `Fiscal_Validacao_Compras` apontam para `../lib`, `../components`, `../layout` ou `./VendasLayout` em profundidade incorreta. Além disso, `Fiscal_Ano_Fiscal .tsx` importa `../../lib/fiscalYear` e `Fiscal_Razao_Geral.tsx` importa `../../lib/fiscalLedger`; nenhum desses módulos foi encontrado na árvore atual. Não promover essas páginas ao roteador antes de corrigir/importar helpers reais.
- 2026-12-06 — **Imports quebrados em Configurações, Estoque e PCP:** `Administracao_Acesso_Empresa.tsx` tem caminhos incorretos para Supabase, `SystemInstallationSettings` e `UsuariosAdmin`; `Estoque_Movimentacoes_Saldo_Almoxarifado.tsx` tem vários caminhos relativos incorretos e dependências `stockControl`/`StockScanner` não resolvidas; arquivos planos em `src/pages/pcp/` (`Chao_de_Fabrica_MES`, `Chao_de_Fabrica_Terminal_Operador`, `PCP_Capacidade_Fabril_Carga_Maquina`, `PCP_Explosao_MRP_Necessidade_Materiais`, `PCP_Industrial`, `PCP_Ordens_de_Producao`, `PCP_Programacao_Finita_Gantt`, `PCP_Setup_Paradas_Maquina`, `Producao_Moldes_Ferramentaria`) apontam para `../lib`, `../components`, `../layout`, `../styles` em profundidade incorreta. `TrocaMoldeSetup.tsx` também não resolve o caminho relativo de `supabaseClient`.
- 2026-12-06 — **Riscos de segurança de dados encontrados na revisão das versões atualmente roteadas:** `src/features/fiscal/AuditoriaDocumental.tsx` e sua alternativa `src/pages/Fiscal/Fiscal_Auditoria_Documental.tsx` consultam `erp_fiscal_documentos` sem filtro explícito de `empresa_id` e oferecem exclusão direta dos registros sem pedido, sem checagem client-side de permissão. A migration `20261003160000_fiscal_controladoria_core.sql` define `fiscal_documentos_all` como política `FOR ALL` limitada ao tenant, mas sem exigir `fiscal.editar`; portanto o RLS atual não impõe autorização funcional específica para essa exclusão. Não habilitar a ação sem endurecer a política no banco e validar auditoria/RBAC.
- 2026-12-06 — **Riscos adicionais no Fiscal ativo:** `src/features/fiscal/AnoFiscal.tsx` lê `erp_anos_fiscais` sem filtro explícito de empresa e fecha exercício por `id` sem filtro de tenant; a alternativa `Fiscal_Ano_Fiscal .tsx` já consulta com `erp_current_empresa_id` e paginação, mas não compila enquanto faltar o helper `lib/fiscalYear`. `src/features/fiscal/PainelRazaoGeral.tsx` consulta contas sem `empresa_id` e calcula saldo com apenas 100 lançamentos; a alternativa `Fiscal_Razao_Geral.tsx` é tenant-scoped e usa helper de razão integral, mas falta `lib/fiscalLedger`. A migração para as alternativas depende de recuperar esses helpers com contrato real.
- 2026-12-06 — **Riscos operacionais adicionais:** `FiscalIbsCbsScreen.tsx` está tenant-scoped nas consultas, porém não chama `erp_has_permission` antes das gravações em `erp_empresas`, `erp_produtos` e `erp_fiscal_documentos`; permanece pendente de RBAC/RLS. `PCP_Programacao_Finita_Gantt.tsx` não pagina as consultas; `PCP_Ordens_de_Producao.tsx` usa `.limit(500)`; `Chao_de_Fabrica_Terminal_Operador.tsx` usa `.limit(200)`. Exigir prova de completude ou aviso de limite antes de homologar.
- 2026-12-06 — Resultado adicional da auditoria: há defeitos além da lista de alcançabilidade — imports relativos inválidos, dois helpers inexistentes, rotinas fiscais sem RBAC funcional específico e consultas sem tenant/paginação completa. Nenhum desses itens foi marcado como resolvido sem patch e execução real do TypeScript/ESLint; as páginas incompletas permanecem bloqueadas para integração.

- 2026-12-06 — Correção de contagem após leitura integral do log CI run `47651897178` (#13031): o gate lista **51 caminhos sem rota/alcançabilidade**, não 41. A anotação anterior de 41 era contagem parcial/inconsistente e não deve ser usada como total atual. Não há divergência de hash de tela protegida nesta execução; o único bloqueio reportado é a lista de 51 caminhos. TypeScript, ESLint, auditorias e build continuam SKIPPED.


---

## ESTADO EXECUTIVO — 2026-12-06 (CI run 47652000553)

**HEAD auditado:** `7a957f7bc494a7e03d9f791a38479a51e400d871`
**GitHub Actions:** [ERP Industrial CI #13032](https://github.com/plushbeauty/ERPSistemaIndustrial/actions/runs/47652000553) — **FAIL**.
**Proteções:** `verify:official-screens-lock`, `verify:approved-ui-lock` e demais gates permanecem habilitados. Nenhum bypass foi introduzido.

### Gates comprovados neste SHA
- [x] `verify:supabase-env` — PASS
- [x] `verify:supabase-guard` — PASS
- [x] `verify:erp-usuarios-columns` — PASS
- [x] `verify:deploy-integrity` — PASS
- [x] `verify:release-lineage` — PASS
- [x] `verify:migrations-sql` — PASS
- [x] `verify:lockfile` — PASS
- [x] `verify:vercel-config` — PASS
- [x] `verify:ci-policy` — PASS
- [x] `verify:reset-contract` — PASS
- [ ] `verify:official-screens-lock` — FAIL: 51 caminhos sem rota/alcançabilidade.
- [ ] `type-check` — SKIPPED pelo encerramento do job no gate anterior.
- [ ] `lint:check` — SKIPPED.
- [ ] `audit:all` — SKIPPED.
- [ ] `build` — SKIPPED.
- [ ] `verify:production` — FAIL (bloqueio no `verify:official-screens-lock`).

### Pendências de execução
- [ ] Revisar e arquivar/consolidar os 51 caminhos listados pelo gate, preservando cada fluxo RPC exclusivo e mantendo arquivos históricos fora de `src/pages`.
- [ ] Integrar a tela IBS/CBS à rota/menu com RBAC real; não registrar como homologada enquanto o cabeçalho indicar pendência de validação.
- [ ] Corrigir isolamento `empresa_id`, RBAC de exclusão fiscal e paginação fiscal/PCP conforme os achados acima.
- [ ] Corrigir imports quebrados e os sete TSX incompletos com base em contratos reais.
- [ ] Reexecutar `npm run verify:production` até todos os gates finais retornarem PASS.

### DIÁRIO TÉCNICO DO AGENTE
- 2026-12-06 — Leitura do log integral do GitHub Actions run `47652000553` no HEAD `7a957f7`. Foram confirmados PASS nos gates de ambiente Supabase, guard, colunas de usuários, integridade do deploy, linhagem, migrations SQL, lockfile, configuração Vercel, política CI e contrato de reset. O primeiro bloqueio é `verify:official-screens-lock`, que lista 51 caminhos sem rota/alcançabilidade. TypeScript, ESLint, auditorias e build não executaram neste run. Nenhum arquivo de runtime, hash de tela protegida, rota ou política RLS foi alterado nesta atualização do checklist.

---

## PLANO EXECUTIVO ATIVO — RECUPERAÇÃO INTEGRAL (2026-12-06)

**Branch:** `fix/auditoria-pages-recovery-20261204` | **Supabase:** `zsklkydlawgvwgnvxwwx`
**Regra de integridade:** `verify:official-screens-lock`, `verify:approved-ui-lock` e `verify:production` permanecem obrigatoriamente ativos. Nenhuma trava foi removida ou enfraquecida.
**Escopo visual:** preservar `docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md` e `Padrao_Visual_Azul_Global.css`; NFS-e permanece somente documentação, sem implementação nesta etapa.

### FASE 1 — CONTRATOS BASE, HOME ÚNICA E AUTORIZAÇÕES
- [ ] Garantir `/` e `/home` exclusivamente em `PublicIndustrialHomeRedesign`, com `public/images/principal.png`, hotspots, painel flutuante e `LoginBootstrap` no modal de `/login`; validar `verify:carousel-artes` e `verify:approved-ui-lock`.
- [x] Conferir os seis hashes reais autorizados e registrar no manifesto: `FiscalIbsCbsScreen.tsx`, `FormFichaTecnica.tsx`, `ModuloCadastroProdutos.tsx`, `ModuleTabletMenuModal.tsx`, `qualityTabletModules.ts` e `module-tablet-panel.css`.
- [ ] Resgatar `CadastroProdutoDemo` e CSS em rota pública separada, sem misturar com o cadastro real.

### FASE 2 — BLINDAGEM MULTI-EMPRESA E INTEGRIDADE
- [ ] Aplicar filtro explícito `empresa_id = erp_current_empresa_id()` em `features/fiscal/AnoFiscal.tsx` e `features/fiscal/PainelRazaoGeral.tsx`; eliminar o corte artificial de 100 lançamentos do saldo do Razão por paginação completa ou agregação real.
- [ ] Exigir tenant explícito e permissão `fiscal.editar` antes de exclusões na Auditoria Documental e na migration/RPC correspondente.
- [ ] Validar RBAC Fiscal antes de habilitar ou executar gravações em `FiscalIbsCbsScreen.tsx`.
- [ ] Substituir limites fixos de 500 OPs, 200 OPs no terminal e Gantt sem paginação por paginação controlada, sem ocultar registros.

### FASE 3 — LIMPEZA SEGURA E RECONCILIAÇÃO DE TELAS
- [ ] Arquivar em `docs/archive/pending-pages/` duplicatas e arquivos com espaço em `src/pages/` somente após mapear rota, menu, RBAC, dependências e RPCs exclusivas; preservar fluxos distintos e histórico Git.
- [ ] Financeiro: reconciliar telas canônicas e duplicatas sem perder fluxos RPC exclusivos.
- [ ] Fiscal: reconciliar telas e conectar IBS/CBS à rota oficial, menu e RBAC.
- [ ] PCP e Produção: reconciliar telas e preservar fluxos RPC exclusivos.
- [ ] Estoque, Comercial, Compras, Engenharia, Manutenção, Qualidade, Diretoria e Configurações: reconciliar telas, rotas, menus e RBAC sem excluir funcionalidades.

### FASE 4 — SINTAXE, IMPORTS, LINT E PIPELINE VERDE
- [ ] Corrigir `EISDIR` no resolver de `scripts/verify-lazy-imports.mjs` sem reduzir cobertura.
- [ ] Corrigir sintaxe JSX/TSX e imports relativos inválidos em arquivos ativos.
- [ ] Eliminar erros e warnings `@typescript-eslint/no-unused-vars` nos arquivos ativos.
- [ ] `npm run verify:official-screens-lock` — PASS.
- [ ] `npm run verify:lazy-imports` — PASS.
- [ ] `npm run type-check` — PASS.
- [ ] `npm run lint:check` — PASS.
- [ ] `npm run audit:all` — PASS.
- [ ] `npm run build` e `npm run verify:production` — PASS no GitHub Actions, com todas as proteções ativas.
- [ ] Preview Vercel READY e merge seguro em `main`, somente após evidência de todos os gates.

### DIÁRIO TÉCNICO DO AGENTE
- 2026-12-06 — Branch conferida no HEAD `4ea5090a3bcdfb91fb7b4d3b86ce2df75676f0ce`. Hashes SHA-1 reais lidos diretamente dos seis arquivos no branch e registrados no manifesto: `src/pages/Fiscal/FiscalIbsCbsScreen.tsx` = `563273f0d6032ae1e6b051679fafde0e68572fe2`; `src/pages/cadastro-produtos/FormFichaTecnica.tsx` = `d55af9e1217d7feff50861a669bf4baa26bda355`; `src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx` = `0b7ecae81a6d3cf88f0007273a90953e0bf39fd7`; `src/components/layout/ModuleTabletMenuModal.tsx` = `9866f2f8e4d240ab5dc0a37977e285d39c72c6e5`; `src/components/quality/qualityTabletModules.ts` = `371842d00d8183e00e9858ecd97f8fab4b93d41e`; `src/styles/module-tablet-panel.css` = `ea7cd5ef04a872e2848e5675ec919e915e00f5ec`. Cinco entradas já correspondiam aos blobs atuais; a entrada IBS/CBS foi incluída para o caminho existente `src/pages/Fiscal/FiscalIbsCbsScreen.tsx`. Nenhum arquivo de runtime, rota, política RLS ou trava de CI foi alterado neste commit.
- 2026-12-06 — Última evidência de CI disponível antes desta atualização: run `47652000553` FAIL no `verify:official-screens-lock` (51 caminhos sem rota/alcançabilidade); type-check, lint, audit e build ficaram SKIPPED. Portanto, nenhum gate final foi marcado como PASS. O checklist mantém pendentes as fases sem patch e validação comprovados.

- 2026-12-06 — Diagnóstico do commit `39a2780d2ccf3f092781b42ed64cb8121ddcf4b0` (branch `chore/auditoria-global-loop-20261204`, run `47666748618`): o job P0 falhou no passo 10/31, `Official screens immutable lock`, por divergência de hash nos três arquivos Tablet SGQ (`ModuleTabletMenuModal.tsx`, `qualityTabletModules.ts`, `module-tablet-panel.css`); o gate `verify:lazy-imports` foi SKIPPED, portanto esse run não confirma falha nas duas linhas de CSS PCP. Na branch de recuperação, os seis hashes autorizados já estão reconciliados no manifesto. Corrigidos os imports de `synqra-premium.css` em `PCP_Industrial.tsx` e `PCP_Ordens_de_Producao.tsx` de `../styles/` para `../../styles/`, que resolve para `src/styles/synqra-premium.css`. Nenhuma trava foi alterada; gates aguardam execução CI após este commit.

- 2026-12-06 — Ordem explícita do proprietário: sincronizados no branch `fix/auditoria-pages-recovery-20261204` os três arquivos Tablet SGQ com os blobs autorizados da revisão `39a2780d2ccf3f092781b42ed64cb8121ddcf4b0`: `ModuleTabletMenuModal.tsx` (`0977732de60c2ad3362c6cfe3d64acc97cebf713`), `qualityTabletModules.ts` (`c607e7da47c1541a920cbec802ba680fd5c93f55`) e `module-tablet-panel.css` (`9802775cdec2a321f1e81ff60c8222e931569727`). Manifesto JSON atualizado somente nessas três entradas. `verify:official-screens-lock` e `verify:approved-ui-lock` mantidos intactos; execução CI e Vercel pendentes.

- 2026-12-06 — Validação do commit `5c04b37f721a23c832f6c3fb895bc4a1c61491b8`: CI/Vercel identificaram que os três hashes do Tablet SGQ também constavam no contrato legado embutido em `scripts/verify-official-screens-lock.mjs`, além do JSON. Atualizar apenas o JSON não bastou; alinhados agora os três hashes explícitos nesse contrato sem alterar a lógica de verificação. A execução anterior também reportou 51 telas sem rota/alcançabilidade; isso permanece bloqueio independente e não foi ocultado nem afrouxado. Vercel `build:vercel` falhou porque `verify:production` parou no gate `verify:official-screens-lock`. Nova validação será disparada após este commit.
