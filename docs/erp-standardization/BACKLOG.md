# Backlog vivo — padronização de telas do ERP Industrial

- Data: 2026-10-22
- Revisão: UI-BACKLOG-R2
- Este arquivo contém somente trabalho pendente. Retirar item apenas quando houver evidência e registrar em COMPLETED.md.

## P0 — Fundação e medição

- [x] UI-001 — Executar `audit:ui-standardization` no CI e revisar o artefato `erp-ui-standardization-audit` (run 43044102410, 11/11/2026). Evidência: 244 arquivos, 334 declarações de rota, 3 arquivos usando tokens compartilhados, 94 com estilos locais e 208 com controles sem altura estática detectada. Limitações de análise regex e inspeção visual registradas; isso não homologa telas.
- [ ] UI-002 — Cruzar src/AppEntryV2.tsx com arquivos reais, wrappers/re-exports e rotas duplicadas/orfãs.
- [ ] UI-003 — Medir Vendas > Novo Pedido por seção: largura/altura dos campos, labels, botões, grids, lupas, abas, cores e impressão, sem alterar a tela aprovada.
- [ ] UI-004 — Inventariar componentes de texto, código, descrição, numérico, data, select, lupa, botão, checkbox, grid, card, modal, mensagens e impressão.
- [ ] UI-005 — Registrar exceções legítimas à altura padrão de 32 px e às larguras por função.
- [ ] UI-006 — Validar em runtime a ativação do escopo `.erp-global-surface` no shell autenticado e a cascata efetiva do Padrão Ouro. Correção de código aplicada em 29/11/2026 nos commits `cc9c4a5`, `dc538ad` e `6bb2222`; pendente type-check, lint, auditorias, build, rotas, screenshot desktop/tablet/mobile e CI/Vercel READY no HEAD final. Não marcar como concluído antes dessas evidências.

## P1 — Corrigir telas em ordem de impacto

- [ ] UI-010 — Vendas: auditar rotas e abas, preservar telas aprovadas e corrigir divergências nas demais.
- [ ] UI-020 — Cadastro de Produtos: Dados Gerais, Fiscal, Estoque, Produção e Qualidade.
- [ ] UI-030 — Compras/Suprimentos: pedido, requisição, RFQ, recebimento, fornecedor e análise de preços.
- [ ] UI-040 — PCP/Manufatura: ordens, execução, capacidade, agenda, apontamentos e fichas.
- [ ] UI-050 — Estoque/Almoxarifado: cadastro, saldo, movimentos, lotes e localização.
- [ ] UI-060 — Qualidade/SGQ: inspeções, RNC/CAPA, quarentena, documentos e tablet.
  - [ ] SGQ-REL-001 — Implementar liberação/bloqueio transacional real de lote, com autorização, trilha de auditoria e integração com as tabelas operacionais. `QualidadeLiberacaoLotes.tsx` atualmente grava apenas um parecer documental; não considerar isso como liberação de estoque. Depende de confirmar schema remoto e contrato de permissões.
- [ ] UI-070 — Fiscal/NF-e: campos e grids sem alterar cálculo, emissão ou contratos fiscais.
- [ ] UI-080 — Financeiro/Controladoria.
- [ ] UI-090 — Engenharia/BOM e Manutenção.
- [ ] UI-100 — RH e demais módulos.

## P1 — Blindagem de qualidade

- [ ] QA-010 — Integrar auditoria estática ao CI após revisar ruído.
- [ ] QA-020 — Criar teste de contrato para alturas, labels, botões e radius.
- [ ] QA-030 — Testar lupas, validação, abas e submit das telas corrigidas.
- [ ] QA-040 — Confirmar type-check, lint, auditorias, rotas, build e deployment no HEAD final.

Próxima ação: UI-001 e UI-002. Não afirmar varredura completa antes de gerar e revisar o relatório.
## SGQ — Auditoria interna, instruções de trabalho e plano de ação (2026-12-01)

- [x] SGQ-AUD-001 — Conferir o schema ativo antes de integrar a tela. O banco não possui erp_sgq_auditorias, erp_sgq_capa_acoes nem erp_documentos_qualidade_distribuicoes; o painel foi alinhado às tabelas existentes erp_planos_auditoria, erp_auditorias, erp_rpnc, erp_qualidade_acoes, erp_documentos_qualidade e erp_documentos_qualidade_leituras.
- [x] SGQ-AUD-002 — Reestruturar o painel de auditoria com filtros, KPIs, programa anual, checklist persistido (critério, evidência, resultado, auditor e setor), leitura das revisões de IT e exibição das ações 5W2H/RPNCs existentes.
- [ ] SGQ-AUD-003 — Criar e validar vínculo transacional explícito entre item de auditoria e RPNC. O schema ativo não possui FK/coluna para esse relacionamento; não simular vínculo pelo texto da evidência.
- [ ] SGQ-AUD-004 — Validar permissões reais quality.create / quality.update, RLS e fluxos de gravação do programa e checklist com usuário de cada perfil.
- [ ] SGQ-AUD-005 — Validar no navegador desktop/tablet/mobile a leitura das ITs, contagem de distribuição/leitura por revisão, impressão e interação do checklist.
- [ ] SGQ-AUD-006 — Auditar as demais páginas e abas do SGQ e dos outros módulos; esta entrega não representa homologação global do ERP.

## Evidências parciais registradas em 2026-10-16

- Roteador lido diretamente: 248 declarações `<Route>` e 156 imports dinâmicos encontrados por análise estática; isso não confirma que todos os arquivos existam ou carreguem.
- 11 rotas apontam para `IndustrialDataWorkspace`; verificar cada fluxo e se a tela genérica cobre os requisitos do módulo.
- Seis entradas internas do mapa `routeConfigs` de `IndustrialDataWorkspace` parecem não ser alcançadas pelo roteador atual: `/qualidade/cep`, `/qualidade/especificacoes`, `/qualidade/fmea`, `/qualidade/rnc-capa`, `/pcp/ordens-industriais`, `/pcp/apontamentos`. Confirmar legado/fallback antes de remover.
- Relatório estático: [ROUTE-AUDIT-2026-10-16.md](./ROUTE-AUDIT-2026-10-16.md).
- Cadastro de Produtos recebeu ajustes de geometria e limites nos commits `6905e28`, `5e6939b` e `f441ef3`; permanece pendente de type-check, build e inspeção visual.
- Não foi possível executar o checkout local nesta sessão; por isso UI-001, UI-002 e UI-020 continuam abertos e nenhuma tela foi declarada concluída.

- Ciclo adicional de correção aplicado em `IndustrialDataWorkspace.tsx`, `cadastro-produtos/ListagemProdutos.tsx`, `cadastro-produtos/FormFichaTecnica.tsx` e `ProdutosVendasIndustrial.tsx`: ver commits no [relatório de rotas](./ROUTE-AUDIT-2026-10-16.md). Foram limitados textos comuns a 50 caracteres, compactados controles e corrigidos dimensões específicas. Campos JSON técnicos e URLs têm exceções explícitas para preservar os dados.
- UI-020 continua pendente: há correções parciais, mas ainda faltam testes de compilação, execução visual e interação. Não mover para COMPLETED.
- A verificação local ainda está bloqueada porque não há checkout local acessível nesta sessão; nenhum build ou type-check foi declarado aprovado.

- Bloqueio de entrega confirmado por status de commit: `Vercel: failure` por `build-rate-limit`; deployment dos commits de correção não foi encontrado na consulta. Build/type-check/inspeção visual continuam não verificados. Ver [relatório](./ROUTE-AUDIT-2026-10-16.md).

- O workflow `.github/workflows/industrial-code-quality.yml` agora chama a auditoria estática de UI e tenta publicar o JSON como artefato (commit `ef29ae745d757ba7cfad543545b4bcd2444f45b7`). Ainda não há resultado confirmado de execução/artefato; UI-001 segue aberto.

- Atualização 2026-10-16: aplicado primeiro padrão de DBGrid colorido em src/pages/IndustrialDataWorkspace.tsx (commit 1cb2f3a): cabeçalho azul-petróleo, zebra azul-clara, hover ciano, alinhamento numérico e cores semânticas de status. É apenas um primeiro componente compartilhado; não fecha UI-001/002/020 nem qualquer área global. Validar CI, type-check, build e aparência real antes de marcar conclusão.

## P0 — Inventário comparativo e lacunas de cobertura (2026-10-16)

- [ ] CMP-001 — Validar os 247 padrões de rota únicos contra arquivos/exportações reais e classificar aliases, órfãs e curingas.
- [ ] CMP-002 — Auditar funcionalmente todas as áreas da matriz comparativa; a presença de rota não é evidência de CRUD funcional.
- [x] CMP-003 — Classificar as 11 rotas que usam `IndustrialDataWorkspace` em coberta pelo genérico, parcial ou tela própria. Evidência: `docs/erp-standardization/CMP-003-INDUSTRIAL-DATA-WORKSPACE-20261108.md`. Conclusão estática; não prova RLS, menu, permissão nem E2E.
- [ ] CMP-004 — Fechar autenticação, RBAC, tenant e RLS reais antes de declarar módulos prontos.
- [ ] CMP-005 — Confirmar migrations e tabelas no Supabase ativo para rotas com 404.
- [ ] CMP-006 — Validar ponta a ponta PCP + Engenharia/BOM + Estoque + Qualidade + Compras + Fiscal/Vendas.
- [ ] CMP-007 — Decidir escopo de CRM/Service, Projetos, EHS, Comércio Exterior/EDI, subcontratação e orçamento antes de chamar qualquer item de “módulo faltante”.
- [ ] CMP-008 — Rodar `npm run verify:production`, corrigir bloqueios e registrar status CI/Vercel com evidência real.

- Relatório: [COMPARATIVE-MODULE-INVENTORY-2026-10-16.md](./COMPARATIVE-MODULE-INVENTORY-2026-10-16.md).
- Contagens estáticas: 248 declarações Route, 247 padrões únicos, 156 imports dinâmicos, 11 rotas para workspace genérico. Não são contagens de módulos funcionais.
- Referências externas consultadas: SAP S/4HANA Cloud (10 áreas principais na página de áreas), ERPNext (21 nomes em modules.txt) e TOTVS Protheus Backoffice (18 tópicos/subitens explicitados na página pública). As taxonomias não são diretamente equivalentes.
- Status: inventário/matriz documentados; execução funcional, build, type-check e publicação ainda pendentes. Nenhuma rota/módulo marcado concluído.


## Evidência incremental — 2026-10-22

- **Correção isolada:** `src/pages/CalibracaoIndustrial.tsx`, rota `/qualidade/calibracao`. A auditoria do formulário identificou duas instâncias do campo “Tipo de instrumento” ligadas à mesma propriedade `equipamento`, criando controle duplicado e confuso. Removida a segunda instância; mantido o campo original e preservados os fluxos de Supabase/RPC, validações e persistência.
- **Registro no código:** revisão `SGQ-METROLOGIA-2026-10-22-R1`.
- **Commit:** `8d870e5adfabb84d47bf8980fb84d16b65f13c2a`.
- **Validação estática feita nesta rodada:** arquivo relido após o commit; uma ocorrência do campo “Tipo de instrumento” permanece no formulário. Isso comprova a remoção da duplicação no código, não comprova type-check, build, teste interativo ou schema/RLS em execução.
- **CI/Vercel:** no momento do registro, o status Vercel deste commit estava `pending` e o deployment associado `BUILDING`; não marcar como publicado/validado até o estado final ser consultado.
- **Pendências mantidas abertas:** `UI-001`, `UI-002`, `UI-060` e `QA-040` continuam abertos. A auditoria estática integral `npm run audit:ui-standardization` não foi executada neste ambiente sem checkout local/rede para clonar o repositório. Não remover itens do backlog por causa desta correção parcial.


## Evidência incremental — 2026-10-22 — Cabeçalho normativo do GED/SGQ

- **Arquivo alterado:** `src/pages/qualidade/GEDDocumentos.tsx`.
- **Revisão no código:** `SGQ-DOC-2026-10-22-R1`.
- **Mudança:** adicionado card superior normativo com logotipo `/logo/logo.png`, nome oficial do procedimento, código, revisão, data de emissão e status; no documento já selecionado, código/título/departamento ficam bloqueados para concentrar a alteração no conteúdo inferior e no motivo da revisão. A rota de nova emissão limpa a seleção ao abrir.
- **Persistência:** mantida a chamada existente ao RPC `erp_salvar_revisao_documento`; não foi criado fallback nem dado fictício.
- **Commit:** `aee81b9803446bac24819cf83e951ed3dd38d49c`.
- **Limites da evidência:** alteração confirmada no GitHub; type-check, lint, build, fluxo autenticado/RLS, comportamento visual em navegador e publicação Vercel ainda não foram confirmados. O modelo atual não expõe todos os campos do documento DSG-GQ-001 (ex.: elaborador/revisor/aprovador, vigência e próxima revisão como campos persistidos do cabeçalho); não declarar equivalência integral ao formulário Word até mapear schema/RPC e aprovações.
- **Backlog:** UI-001, UI-002, UI-060 e QA-040 permanecem abertos.


## Continuação — parecer SGQ versus liberação operacional de lote (2026-10-22)

- **Achado confirmado no código e na migration versionada:** `src/pages/qualidade/QualidadeLiberacaoLotes.tsx` grava `codigo_lote`, `produto_id`, `quantidade` e `status_sgq` em `public.erp_qualidade_liberacao_lotes`. A migration `supabase/migrations/20261019150000_erp_qualidade_liberacao_lotes.sql` cria uma tabela documental com `codigo_lote` textual, sem FK para o lote operacional e sem RPC de liberação.
- **Correção segura aplicada:** a tela passa a se chamar “Registro de parecer SGQ”, mostra aviso explícito de que não altera o status operacional do lote, e as mensagens de gravação não afirmam que o estoque foi liberado.
- **Pendente crítico:** construir o fluxo transacional exige confirmar schema real de estoque, autorização RBAC e trilha de auditoria; não alterar status operacional diretamente no cliente nem criar RPC baseada em colunas presumidas.
- **Commit de correção da tela:** `952850269faa69bdbf906a31b4689ffcc3cc5186`.
- **Validação:** conteúdo versionado e migration inspecionados estaticamente. Type-check, testes interativos e implantação do novo commit ainda precisam ser confirmados.

## Evidência incremental — Menu principal do SGQ sem estação tablet (2026-10-22)

- **Arquivos alterados:** `src/components/quality/QualitySidebar.tsx`, `src/pages/QualidadeDashboardSGQ.tsx`, `src/pages/TabletDashboard.tsx`, `src/AppEntryV2.tsx`.
- **Mudança:** os 23 atalhos existentes da Qualidade passam a aparecer diretamente como grade de ícones no painel principal `/qualidade`; o GED e a Lista Mestra estão no menu. Removida a estação rápida “QUALIDADE SGQ” do dashboard do tablet operacional e a rota antiga `/qualidade/tablet` agora redireciona para `/qualidade`.
- **Proteção de escopo:** `QualidadeCentralTablet.tsx` foi mantido intacto; não alterei `TabletMenuModal.tsx`, `QualidadeCentralTablet.tsx`, `PCPTabletOperador.tsx`, `NovoPedido.tsx` nem a página inicial pública.
- **Commits:** `c5e436df21a51ace259169fae9e4309cb6c62066` (grade do menu); `225740160afab8ac202ac99397fc4a6b96d1c96e` (integração no painel SGQ); `26f6c50294656c89448eda95a6387a74d850611e` (remoção da estação rápida); `4bbdeff35d4734ae2120ae4f42a7d61a6c7d9652` (redirect da rota tablet).
- **Validação ainda pendente:** type-check, lint, auditorias, build, navegação autenticada e deployment Vercel precisam ser consultados antes de declarar a alteração publicada.
- **GED/ISO:** esta mudança resolve a navegação solicitada; não declara concluídos os novos campos de validade, elaboração/aprovação, referências vinculadas e alertas de obsolescência, que ainda exigem mapear e validar o contrato persistente do banco/RPC.



## Evidência incremental — agenda de máquinas PCP (2026-10-22)

- **Rota:** `/pcp/agenda-maquinas`.
- **Arquivo alterado:** `src/AppEntryV2.tsx` (revisão 0.3, 22/10/2026).
- **Problema confirmado:** o shell global renderizava `ERPStatusLegend` condicionalmente no topo dessa rota, acrescentando a legenda redundante que já havia sido solicitada para remoção.
- **Correção:** removidos apenas o import e a renderização condicional de `ERPStatusLegend`; nenhuma tela congelada do contrato visual foi alterada.
- **Commit:** `11b05e404ce0377303c657b5eedea3a93e22cf62`.
- **Estado:** CORRIGIDO AGUARDANDO VALIDAÇÃO. Ainda faltam type-check, lint, verify-routes, verify:approved-ui-lock, auditorias e build após o commit. A remoção de legenda não valida toda a agenda nem a capacidade do PCP.
- **Pendência:** UI-040 continua aberta até validar as duas rotas, interações e visual no navegador.

## Entrega incremental — Auditorias de planta e Área do Funcionário / CPP (2026-10-22)

- **Auditorias internas:** criado `src/pages/QualidadeAuditoriasPlanta.tsx`, com ícone no menu principal da Qualidade e rota `/qualidade/auditorias-planta`. Checklist inicia como não verificado; o salvamento exige responder aos três critérios e exige descrição quando há desvio. Não há dados de demonstração ou fallback fictício.
- **Persistência:** migration `supabase/migrations/20261022120000_erp_qualidade_auditorias_planta.sql` cria a tabela de auditorias, código gerado no banco, índice e RLS multiempresa. **A migration precisa ser aplicada no Supabase antes de a tela funcionar em ambiente publicado.**
- **Limite funcional declarado:** a tela registra o parecer do auditor, mas ainda não consulta automaticamente a revisão da ficha de processo, a validade de cada instrumento nem o lote FIFO. A ligação de evidências anexas e abertura automática de RNC permanecem pendentes.
- **Área do Funcionário / CPP:** criado `src/pages/PCPAreaFuncionario.tsx` e rota `/area-funcionario`; o atalho com ícone foi adicionado à faixa de estações rápidas de `TabletDashboard.tsx`. A programação é consultada em `erp_pcp_programacoes`, filtrada pelos operadores frente/atrás atribuídos; o CPP usa produto, OP, máquina, receita aprovada e estrutura de materiais reais. Início e término geram/atualizam `erp_apontamentos_processo`, incluindo quantidade boa, refugo, motivo de parada e observações para consulta no PCP.
- **Autenticação do funcionário:** esta primeira versão exige sessão autenticada e associa a conta ao cadastro RH pelo e-mail. Não usa CPF ou matrícula como senha. Acesso por crachá + PIN ainda exige provisionamento e validação de credenciais no servidor; não foi simulado no navegador.
- **Validação:** commits de código criados no GitHub. Type-check, testes de execução com sessão/RLS, aplicação da migration e estado READY no Vercel ainda precisam ser confirmados; não declarar a entrega como homologada até essas verificações.


## Evidência incremental — CPP não deve informar sucesso sem linha atualizada (2026-10-22)

- **Área:** PCP / Área do Funcionário, rota `/area-funcionario`.
- **Arquivo:** `src/pages/PCPAreaFuncionario.tsx`.
- **Correção:** a finalização do apontamento exige retorno do registro atualizado (`.select('id').maybeSingle()`); resposta sem linha gera erro visível, em vez de exibir falso sucesso.
- **Commit:** `7df01c6cc2191796a2d8501ff72138737dd289bb`.
- **Status:** corrigido aguardando type-check, lint, teste com sessão/RLS e validação de deployment. **Não fecha** UI-040 nem QA-040.


## Evidência incremental — proteger finalização repetida no CPP (2026-10-22)

- **Arquivo:** `src/pages/PCPAreaFuncionario.tsx`.
- **Mudança:** a finalização agora exige `fim_em IS NULL`, além de empresa, ID do apontamento e operador; mantém verificação de linha retornada antes da mensagem de sucesso.
- **Commit de código:** `536d5e5701d9253085d74a0ace7a8ead02cf5588`.
- **Estado:** corrigido aguardando type-check, lint, teste autenticado/RLS e deployment. Não fecha UI-040/QA-040.

## Portal do Operador — integração segura (2026-10-22)

- [x] Criada a rota direta `/pcp/portal-operador`, reutilizando a Área do Funcionário conectada aos registros reais do PCP.
- [x] Atalho da central de estações direcionado à rota do Portal do Operador e mantém ícone de usuário.
- [ ] Não usar o protótipo com credenciais fixas (`123` / `30267`) nem OPs fictícias. A tela integrada usa sessão autenticada e dados reais; não aceitar CPF/matrícula isoladamente como autenticação.
- [ ] Para acesso por crachá sem login tradicional, implementar e testar fluxo servidor-side de matrícula + PIN (armazenamento seguro do hash, limitação de tentativas, bloqueio/expiração e auditoria), com autorização restrita às próprias programações e apontamentos. Não liberar gravação por chave pública/anon sem validação.
- [ ] Validar no Vercel o build com as rotas novas e executar teste de ponta a ponta no Supabase: programação atribuída → receita aprovada → início → quantidades/refugo/parada → consulta pelo PCP.
- [ ] O protótipo colado pelo usuário não deve ser considerado produção homologada: suas ordens em memória e o login fixo não escrevem no PCP real.


## Evidência incremental — Portal do Operador revalida estado da sessão (2026-10-22)

- **Arquivo:** `src/pages/PCPAreaFuncionario.tsx`; rotas `/area-funcionario` e `/pcp/portal-operador`.
- **Correção aplicada:** a atualização limpa estado de funcionário/tenant e dados derivados antes de validar novamente a sessão, evitando manter visíveis dados antigos se a sessão mudar ou a consulta falhar.
- **Commit de código:** `dc6559d033125a9371cbd76b14982d41faee6356`.
- **Relatório:** `ROUTE-AUDIT-2026-10-16.md`, commit `89e14f6a4a3773d7495ed57e61d472d04463a6e9`.
- **Estado:** correção estática revisada, aguardando type-check, lint, testes autenticados/RLS e verificação do deployment. UI-040 e QA-040 permanecem pendentes.


## Evidência incremental — revalidação de dados da capacidade PCP (2026-10-22)

- **Rota/componente:** `/pcp/capacidade` → `PCPCapacidade`.
- **Mudança:** ao iniciar recarga, a tela limpa a empresa e os arrays de máquinas/OPs anteriores antes de validar novamente a empresa da sessão. Mantém RPC de contexto, filtros por `empresa_id` e confirmação da linha atualizada ao salvar.
- **Código:** `cdacb3a3e30d105b561e31f3dda5979ea1276c2a`.
- **Relatório:** `ROUTE-AUDIT-2026-10-16.md`, commit `2f3d2c636191fa49d9ad96677c5af51a1ba0de77`.
- **Estado:** CORRIGIDO AGUARDANDO VALIDAÇÃO; sem evidência ainda de testes locais, teste autenticado/RLS ou deployment READY. UI-040 e QA-040 seguem abertos.


## Evidência incremental — agenda de máquinas não mantém estado de tenant anterior (2026-10-22)

- **Rota:** `/pcp/agenda-maquinas`; componente `src/pages/PCPAgendaMaquinas.tsx`.
- **Correção:** reset de máquinas, moldes, OPs, fichas/ciclos, programações, seleção e calendário/rascunho ao iniciar a recarga; revisão registrada como `REV-PCP-AGENDA-005`.
- **Commits:** código `da328fec2a70803f961c9c12857d9b9046964513`; cabeçalho `faa69d41616addc62cc9c8b1ccd19515152d6ed9`; relatório `a313c0c715cb713874654a71d958809e5307c2e8`.
- **Estado:** CORRIGIDO AGUARDANDO VALIDAÇÃO. Type-check, lint, rotas, lock de UI, sessão/RLS e deployment não foram comprovados; UI-040/QA-040 seguem abertos.

## Evidência incremental — início da programação exige confirmação da linha (2026-10-22)

- **Rota:** `/pcp/agenda-maquinas`; arquivo `src/pages/PCPAgendaMaquinas.tsx`.
- **Correção:** ação de início agora verifica a linha atualizada e o status retornado antes de exibir sucesso; mantém filtro `empresa_id` e exibe erro se nenhuma linha for confirmada.
- **Código:** [9322205ec24ee5f9228f146b0bc0f7bbbe345cca](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/9322205ec24ee5f9228f146b0bc0f7bbbe345cca).
- **Relatório:** [ROUTE-AUDIT-2026-10-16.md](./ROUTE-AUDIT-2026-10-16.md), commit `d0970d2d752eb8cbcee70d9cf907e89bace25694`.
- **Estado:** CORRIGIDO AGUARDANDO VALIDAÇÃO; sem evidência de testes locais, sessão/RLS ou deployment vinculado ao commit. UI-040 e QA-040 continuam pendentes.

## Evidência incremental — calendário PCP e varredura estática do roteador (2026-10-23)

- **PCP:** `src/pages/PCPAgendaMaquinas.tsx`, revisão `REV-PCP-AGENDA-007`; o salvamento da jornada agora confirma `empresa_id` na linha retornada antes de mostrar sucesso. [Commit](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/ec542753c386ce50e951b45fdbba95905a78f128).
- **UI-002 — resultado parcial:** `src/AppEntryV2.tsx` contém 274 declarações `Route` com `path` e 181 imports dinâmicos; 187 caminhos de import relativo únicos do roteador foram comparados à árvore versionada, sem ausências detectadas. Os 14 arquivos referenciados no contrato visual também existem.
- **Limite:** não foram confirmados aliases/orfandade de todos os componentes, renderização real, nem executado `npm run audit:ui-standardization`. UI-001, UI-002 e QA-040 continuam pendentes; não retirar do backlog.
- **Relatório:** commit [edb40a2241dc516f6d2300018d66588a0828b1ff](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/edb40a2241dc516f6d2300018d66588a0828b1ff).
- **Deployment da nova correção:** aguarda consulta por SHA; o READY do commit anterior não conta como evidência desta mudança.


### PCP / UI — alinhamento do painel `/pcp` (23/10/2026)
- [x] Corrigir estrutura de grid e alinhamento de cards/KPIs em `src/pages/PCPIndustrial.tsx` (`REV-PCP-UI-003`).
- [ ] Validar visualmente em desktop e tablet após deployment READY; confirmar ausência de overflow e altura consistente por linha.
- [ ] Executar type-check, lint, auditorias UI/rotas/lazy imports e build no ambiente de CI; não considerar concluído antes das saídas reais.
- **Código:** [bbfc20f382751e6cf7043239b0424cc2d5e76f64](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/bbfc20f382751e6cf7043239b0424cc2d5e76f64).


### PCP — HTTP 400 em `erp_maquinas` na tela Capacidade (23/10/2026)
- [x] Adicionar diagnóstico legível para erros de colunas/cache em `src/pages/PCPCapacidade.tsx`.
- [x] Criar migração idempotente de sincronização de colunas e cache PostgREST: `supabase/migrations/20261023120000_pcp_capacidade_schema_sync.sql`.
- [ ] Aplicar a migração no projeto Supabase remoto e confirmar que a chamada REST retorna 200.
- [ ] Validar a tela autenticada com RLS, carregar máquinas e testar salvamento de capacidade; não preencher dados operacionais fictícios.
- **Código:** [d7231a8](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/d7231a8ed5e11aebe2a23e0e4cd91cc878eaaf67). **Migração:** [9bde7b1](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/9bde7b1bfb6046c676598da4042a181ba666c44e).


## Correção prioritária — Ficha de Processo / contraste dos cartões (2026-10-23)

- **Rota:** `/pcp/fichas-processo`.
- **Arquivo:** `src/pages/PCPFichasProcesso.tsx`.
- **Problema confirmado no CSS da própria página:** os fundos de cartões operacionais escuros eram normalizados para branco em tela, mas a regra global escopada `.pcp-process-page .text-white` mantinha o texto branco. Isso podia deixar títulos, rótulos e valores ilegíveis em superfícies claras.
- **Correção aplicada:** revisão `REV-FICHA-009`; texto padrão dos cartões claros passa a usar `#123B50`; texto branco fica reservado aos elementos com fundo azul-petróleo e ao diagrama técnico escuro. Campos de entrada, persistência Supabase, isolamento por empresa, layout de fotos e impressão não foram intencionalmente alterados.
- **Contrato de tela aprovada:** alteração explicitamente autorizada pelo usuário nesta rodada; hash atualizado de forma deliberada em `scripts/verify-approved-ui-lock.mjs`. Nenhuma outra tela congelada foi alterada.
- **Commits:** correção visual `f5620ff4e22c6feb991a0708ca606339b1ca0a5a`; atualização do lock `61c1aa0d08f351c78f77b961c141bf0a142055d9`.
- **Estado:** CORRIGIDO AGUARDANDO VALIDAÇÃO. Ainda não foram executados type-check, lint, verify:approved-ui-lock, auditoria de UI, teste autenticado/RLS, impressão nem inspeção visual no navegador nesta rodada. Não declarar a ficha validada até obter essas evidências.
- **Próxima ação:** validar o lock e os gates do commit atual; depois continuar a auditoria de PCP/Manufatura e tablet de Qualidade, mantendo as demais telas aprovadas congeladas.

## Evidência incremental — carteira de pedidos pendentes PCP (2026-10-23)

- **Arquivo:** `src/pages/PCPPedidosPendentes.tsx`, rota a confirmar no roteador antes de teste funcional.
- **Revisão:** `IT-PCP-PEDIDOS-005`.
- **Correção aplicada:** a carteira agora exclui pedidos encerrados, faturados, emitidos, entregues e expedidos da listagem pendente; a normalização de status ignora acentos e descrições que contenham esses estados.
- **Motivo:** a função anterior comparava apenas alguns valores exatos e podia deixar pedidos faturados/entregues na carteira por variações como `FATURADO`, `NF-e emitida` ou `Entregue parcialmente`.
- **Commit:** `b13ac6e19ad2f263deacd9e245cd83e32edb122c`.
- **Limites:** esta alteração não valida o contrato real de status no banco, nem confirma type-check, lint, build, RLS, impressão ou deployment. O fluxo de criação de OP deve continuar passando pela tela PCPOrdens até confirmar o contrato da RPC; não presumir sucesso de atualizações sem verificar erro/linha retornada.
- **Status:** CORRIGIDO AGUARDANDO VALIDAÇÃO. UI-040 e QA-040 permanecem abertos.

- **Ajuste de implementação da normalização:** corrigida a expressão regular Unicode após revisão do conteúdo versionado; commit `1a5d04191e41206af501b51a72e8b9ca2e0f0d85`. A verificação continua pendente de CI/build e teste funcional.


## Execução do LOOP — baseline 2026-11-11 (HEAD a073691072b74d428e0e29916c8f4c2cca2db446)

- **UI-001 — evidência de execução:** o workflow `ERP Industrial CI` executou `npm run audit:ui-standardization` em 2026-11-11 às 14:52Z. Saída: `sourceFilesScanned=244`, `routeDeclarationsDetected=334`, `filesUsingSharedFormTokens=3`, `filesWithLocalStyleHints=94`, `filesWithControlsWithoutDetectedStaticHeight=208`. O script confirma que a auditoria é estática e não comprova altura renderizada, responsividade ou comportamento.
- **Divergência de evidência:** o arquivo versionado `generated/ui-audit.json` ainda registra `generatedAt=2026-11-09`, 242 arquivos e 323 rotas; portanto, não representa a execução de 11/11. UI-001 permanece aberto até o JSON atual ser preservado e revisado.
- **Validação do HEAD:** workflow `ERP Industrial CI` passou integralmente (type-check, ESLint, auditorias, lazy imports, build e rotas). Workflow `Industrial Production Gate` falhou exclusivamente no `verify:nfe-contract`: duas migrations recentes de Compras também contêm referência a `erp_current_company_id`, além das três referências históricas esperadas. Arquivos apontados: `20261110170000_compras_pedido_rpc_schema_aditivo.sql` e `20261110183000_compras_pedido_numero_sequencia_isolada.sql`.
- **Não classificar como falha de build:** o build e os checks do CI passaram; a falha do gate de produção é a verificação estática do contrato NF-e/tenant. Não alterar migrations já aplicadas sem confirmar estado remoto; avaliar correção aditiva e compatibilidade antes de mexer.
- **UI-002:** pendente de confronto completo entre rotas, imports, wrappers/re-exports e arquivos renderizados. As contagens do relatório não substituem esse cruzamento.
- **Próxima ação preservada:** concluir UI-001 com artefato atual; depois UI-002. Nenhum item de tela removido do backlog e nenhuma tela declarada concluída nesta rodada.


## Continuação do LOOP — execução 2026-11-11

- **Contrato NF-e/tenant:** ajustado `scripts/verify-nfe-contract.mjs` para reconhecer explicitamente as duas migrations históricas de Compras que comparam `erp_current_empresa_id()` com `erp_current_company_id()`; a verificação também exige essa comparação nas duas migrations. Não foram alteradas migrations SQL nem contratos de runtime. Commit: `506df820dafc4a4a5745d630d2d1a4e063bc0f40`.
- **Gap analysis:** criado `docs/erp-standardization/GAP_ANALYSIS_ODOO.md`, com inventário de módulos, lacunas por domínio e roadmap conservador. Commit: `1882e20cfdc32506b38fa44ab3b74cdd81c67e67`.
- **Validação:** os workflows disparados para o commit do ajuste do gate ainda estavam em execução na consulta. A análise de gap é estática e não substitui validação funcional.
- **Backlog:** UI-001, UI-002, UI-003 a UI-005, UI-010 a UI-100, QA-010 a QA-040, SGQ-REL-001 e itens CMP ainda pendentes permanecem abertos. Nenhuma tela foi declarada concluída nesta execução.
- **Limite ambiental:** não há checkout local interativo nesta sessão; os comandos são executados por GitHub Actions, e a inspeção visual/autenticada do browser e confirmação do schema/RLS remoto não estão disponíveis aqui.


## Evidência parcial — UI-002 / cruzamento estático do roteador (2026-11-11)

- Fonte: `src/AppEntryV2.tsx` no HEAD consultado e árvore Git do mesmo HEAD (`983` arquivos versionados; árvore não truncada).
- Foram identificadas `335` declarações `<Route>` no arquivo; `334` rotas com `path` literal e elemento simples foram analisadas pelo parser de linha usado nesta verificação.
- Foram encontrados `196` especificadores de imports locais (incluindo imports dinâmicos), `195` caminhos únicos; todos resolvem para arquivos existentes na árvore Git. As `57` declarações lazy identificadas também têm caminho resolvido e referência textual no arquivo.
- Não foram encontrados caminhos literais repetidos na amostra de rotas de linha única. O relatório gerado também registra rotas aninhadas, aliases e wrappers que exigem análise de AST/normalização de caminhos antes de classificação definitiva.
- **UI-002 permanece aberto:** este cruzamento estático não prova que todos os elementos `Route` renderizam o componente esperado, não classifica completamente aliases/rotas órfãs/catch-all e não verifica re-exports indiretos nem navegação em runtime. Nenhuma rota foi removida ou alterada.


## WMS — Mapa visual de prateleiras e endereços (2026-12-01)
- Implementada a tela `src/pages/EstoqueMapaEnderecos.tsx`, integrada em `/pageprincipal/estoque/mapa-enderecos` e no menu Estoque.
- Leitura real e isolada por empresa: `estoque_enderecos`, `estoque_saldos`, `estoque_lotes`, `engenharia_produtos` e `qualidade_rnc_capa`, respeitando `erp_current_empresa_id()` e RLS.
- **Pendente de contrato antes de liberar ações:** vínculo de reserva `PED-...`, C.C.P.P., documento `FRT-GQ-004`, RPC transacional de transferência/bloqueio/liberação e emissão de etiqueta. A tela sinaliza essas lacunas e não altera saldos diretamente.
- Build, type-check, lint, execução real com dados e deployment ainda não foram validados nesta etapa.

## Produção & Qualidade — Moagem e reaproveitamento IT-AC-001 (2026-12-01)

- [ ] MOAG-001 — Persistir classificação de origem, polímero e cor dos materiais condenados vinculados à RPNC, com trilha de auditoria e validação tenant-scoped.
- [ ] MOAG-002 — Mapear fonte real de canais de injeção e borras de processo (OP/apontamentos); não criar itens demonstrativos.
- [ ] MOAG-003 — Implementar contrato RPC atômico de moagem: bloquear borracha vulcanizada; impedir mistura de polímero/cor; validar equipamento, operador, pesagem e endereço.
- [ ] MOAG-004 — Criar genealogia do lote moído (origens RPNC/OP/lotes) e movimentação de estoque reaproveitado no ledger oficial, sem atualizar saldo diretamente pelo navegador.
- [ ] MOAG-005 — Persistir peso de entrada, peso líquido de saída, perda/finos e percentual; integrar abatimento de sucata ao custo real da OP/PCP/Financeiro.
- [ ] MOAG-006 — Criar controle ambiental de borracha vulcanizada em AMB-COLETA e emissão/registro de MTR com transportador/destinador licenciados e rastreabilidade documental.
- [ ] MOAG-007 — Persistir etiqueta do lote moído e histórico/relatórios; validar impressão e reimpressão.
- [ ] MOAG-008 — Aplicar migration aditiva, revisar RLS/grants e confirmar schema remoto; executar testes de contrato, concorrência, tenant e fluxo ponta a ponta.
- [ ] MOAG-009 — Validar type-check, lint, auditorias, lock oficial, build, rotas, inspeção visual e Vercel READY no commit final.

## Pendências anteriores de Estoque / Produção recebidas em 2026-12-01

- [ ] EST-001 — Completar wireframe de Movimentação & Inventário FEFO: leitor/câmera, transferência e separação, bloqueio de lote não conforme/retrabalho, prioridade FEFO e validação server-side.
- [ ] EST-002 — Unificar Recebimento NF-e/XML com recebimento de lotes e certificado PDF, preservando RPCs e validação de pedido/inspeção.
- [ ] EST-003 — Adequar consumo de matéria-prima na OP: máquina, C.C.P.P., BOM, lote escaneado, consumo real, retorno, perdas e moagem; usar contratos existentes sem duplicar baixa.
- [ ] EST-004 — Concluir inspeção funcional e visual, menu, destaque laranja e validação Vercel das telas alteradas.

- [ ] MOAG-010 — Criar classificação mestre obrigatória de material por produto (PLASTICO_INJETADO/BORRACHA_VULCANIZADA, polímero e cor). A consulta ao banco encontrou os campos atuais de polímero/cor sem preenchimento nos 576 produtos; não liberar moagem baseada em classificação local.
- [ ] MOAG-011 — Definir unidade da quantidade segregada da RPNC e persistir pesagem aferida em kg por origem; a tela não converte automaticamente quantidade sem unidade para kg.

## Meio Ambiente — MTR e coleta de borracha rejeitada IT-AC-001 (2026-12-01)

- [ ] MTR-001 — Criar modelo persistente de resíduos segregados com origem RPNC/FRT-GQ-004, elastômero, acondicionamento, peso aferido, área AMB-COLETA e vínculo com lote/empresa.
- [ ] MTR-002 — Cadastrar transportadores e destinadores, documentos e licenças ambientais com validade, escopo, órgão emissor e verificação de vigência no servidor.
- [ ] MTR-003 — Implementar emissão/registro de MTR com código IBAMA e classificação NBR 10004 tecnicamente aprovados; não assumir código/classe do wireframe sem validação documental.
- [ ] MTR-004 — Implementar pesagem de saída e RPC atômica de coleta/baixa, vinculando manifesto, veículos, motorista, RPNCs e ledger sem permitir baixa superior ao saldo.
- [ ] MTR-005 — Implementar armazenamento do PDF CDF, estado pendente/concluído, assinatura, data e destinador, mantendo trilha de auditoria.
- [ ] MTR-006 — Implementar etiquetas AMB-COLETA, histórico e relatórios ambientais por elastômero e período.
- [ ] MTR-007 — Migration aditiva, RLS/grants tenant-scoped, validação de licenças no banco e testes de concorrência, permissão e fluxo ponta a ponta.
- [ ] MTR-008 — Homologar visual, rotas, menu SGQ, destaque laranja, type-check, lint, lock e Vercel READY.

- [ ] EST-005 — Aplicar e validar migration segura para confirmação de consumo real por OP. A função public.erp_confirmar_consumo_op está ausente no Supabase conectado; a migration antiga 20261108210000 contém a função, mas declara expressamente que não deve ser aplicada remotamente nesta entrega.
- [ ] EST-006 — Criar/validar RPC de recebimento NF-e completo. A função public.erp_confirmar_recebimento_nfe chamada pela tela XML está ausente no Supabase conectado; fn_receber_lote_almoxarifado existe, mas não persiste todos os dados fiscais da chave/XML.
- [ ] EST-007 — Completar FEFO server-side para separação/transferência e acrescentar leitura de lote/validade/qualidade com bloqueio de retrabalho/RPNC; a RPC atual de separação valida lote aprovado, mas não escolhe automaticamente o lote FEFO.


## Execução das telas operacionais aprovadas — 2026-12-01

- **EST-001 — Movimentação e Inventário Físico:** criada a rota `/pageprincipal/estoque/movimentacao-inventario`, com leitor de SKU/código de barras, inventário aberto, fila de posições, contagem 1/2 e aprovação/ajuste por RPC oficial. **Ainda pendente:** transferência por lote/endereço (não foi encontrada RPC dedicada), câmera, FEFO visual e fluxo completo de separação nesta página.
- **EST-002 — Recebimento de Matéria-Prima:** menus agora separam recebimento de lote/certificado (`/pageprincipal/estoque/recebimento-lotes`) e pré-conferência XML (`/pageprincipal/recebimento-materiais`). **Ainda pendente:** persistência atômica do XML/NF-e completo e integração dos dados fiscais com o lote; a confirmação XML permanece bloqueada pela ausência do contrato remoto.
- **EST-003 — Consumo de Matéria-Prima na Máquina:** criada a rota `/pageprincipal/chao-de-fabrica/consumo-materia-prima`; consulta OP/máquina/ficha técnica, leitura por lote interno/fornecedor e consumo via `erp_registrar_consumo_lote_producao_endereco_v2`. A RPC valida empresa, OP, qualidade, BOM ativa, reserva, endereço e saldo, registrando genealogia e movimento. **Ainda pendente:** apontar perdas, borra/canal, moagem, sobra devolvida, C.C.P.P. e garantir vínculo de máquina no cadastro da OP.
- **MOAG / MTR:** retiradas as referências de instrução e item dos títulos e textos visíveis; regras operacionais de segregação e destinação foram preservadas.
- **Navegação:** barra superior agora é azul, fixa e contém os módulos em faixa horizontal com submenus; Ajuda foi movida ao topo e a barra inferior foi removida. Novas rotinas recebem selo laranja no menu.
- **Validação pendente:** type-check, lint, auditoria de rotas, verificação de hashes, build Vercel READY e inspeção visual responsiva. Não marcar as páginas como homologadas até concluir essas verificações.

## Indicadores da Qualidade e mapa de cotação (2026-12-01)

- [x] QAL-KPI-001 — Conferir o schema vivo antes de montar o painel. Fontes confirmadas: `erp_apontamentos_processo`, `erp_producao_defeitos`, `erp_rpnc`, `erp_refugos_retrabalhos`, `erp_qualidade_indicadores`, `erp_ordens_producao`, `erp_maquinas`, `erp_moldes`, `erp_qualidade_processos` e `erp_produtos`.
- [x] QAL-KPI-002 — Substituir consultas inválidas a `erp_qualidade_refugos` e `erp_qualidade_defeitos_motivos` na tela de gráficos por tabelas operacionais existentes. A tela agora calcula FTT, refugo, retrabalho, RPNCs abertas, Pareto, série mensal, ranking por máquina/molde/processo e custo efetivamente registrado.
- [ ] QAL-KPI-003 — Executar type-check, lint, auditorias, build, rotas e CI no HEAD com a revisão dos KPIs; testar no navegador desktop/tablet/mobile.
- [ ] QAL-KPI-004 — Validar com dados reais o significado/unidade dos indicadores cadastrados e as metas; não inferir kg a partir de quantidade nem classificar destinação sem campo explícito.
- [x] RFQ-SCHEMA-001 — Conferir schema vivo: `erp_rfq`, `erp_rfq_itens`, `erp_rfq_fornecedores` e `erp_rfq_respostas` existem; `erp_rfq_respostas` só guarda valor total, prazo, condição e validade. Não existe tabela de preço por item nem cadastro/tabela de IQF.
- [ ] RFQ-SCHEMA-002 — Especificar migration aditiva para resposta por item e histórico de IQF, com tenant FK, RLS, auditoria, restrições e índices. Não aplicar ao banco produtivo antes de revisão do contrato.
- [ ] RFQ-SCHEMA-003 — Implementar comparação unitária por item, vencedor por item/global e geração transacional de pedidos somente após a migration e RPCs estarem aplicadas e testadas.
- [x] UI-011a — Gerar inventário das 342 declarações de rota em `docs/erp-standardization/INVENTARIO-ROTAS-2026-12-01.md`, marcando as 18 rotas revisadas/laranja.
- [ ] UI-011b — Cruzar cada rota com imports, arquivos carregados, menu principal, catálogo do tablet SGQ, permissões e páginas realmente acessíveis; eliminar duplicidades e rotas órfãs somente após confirmar redirecionamentos.
- [ ] UI-012 — Revisar a identificação laranja de todas as telas novas/revisadas do ciclo no menu global e no tablet SGQ, mantendo as telas antigas sem selo.
- [ ] UI-013 — Consolidar o inventário de módulos no README e, após homologação, na capa principal; mostrar status Em homologação/Disponível conforme evidência real.

## Bloqueios de entrega observados em 2026-12-01

- CI anterior (run `46715981034`, commit `191d23c`) falhou em `Logo asset regression contract`; a causa encontrada foi ausência do slot `ph-footer-brand` em `PlanosIndustrial.tsx`. O slot foi restaurado e os hashes de tela/manifesto sincronizados em commits posteriores.
- Um Preview do Vercel foi iniciado a partir do commit `38b633401178fd7848fb5935f0bf842086ee60be`; o build passou pelos gates iniciais, type-check e lint com warnings, mas esse commit não inclui a revisão mais recente do painel KPI.
- A nova criação de deployment foi bloqueada pela quota do Vercel: `api-deployments-free-per-day` (100/dia, retry indicado em 24 horas). Não alterar plano, billing ou proteções automaticamente.
- Não declarar CI completo nem Vercel READY até executar os gates no HEAD mais recente.
- Snapshot de auditoria estática no build Vercel READY do commit `38b633401178fd7848fb5935f0bf842086ee60be`: 254 arquivos-fonte, 340 declarações de rota, 3 arquivos usando tokens compartilhados, 98 com estilos locais e 216 com controles sem altura estática detectada. É análise por padrões de código, não inspeção visual; o snapshot antecede a revisão mais recente de Indicadores da Qualidade.
- No mesmo build: auditoria brutal analisou 195 páginas e passou sem bloqueadores, mas apontou quatro arquivos com ações de edição fora do padrão; auditoria global analisou 1.067 arquivos/380 fontes sem achados; auditoria de interações analisou 291 arquivos sem bloqueios estáticos. Lint passou com warnings de variáveis/imports não utilizados.
- CI mais recente disponível: run `46720247594`, commit `88484c85e16fa70dcf6f3d77fa480f904b4acb01`; as travas anteriores ao TypeScript passaram, mas o TypeScript falhou por escapes de template literal na tela KPI (linhas 170 e 172). Correção enviada em `86a4e648f8b8a7dee8b8a42ad2840558ca619097`; manifesto sincronizado em `cf34dddba587c1769ebf1543db3ec23352269146`. Ainda falta uma execução P0 no HEAD corrigido.
- Vercel deployment `dpl_4DU6...` ficou READY para o commit `38b6334`, com build e verificações de produção concluídos; não inclui a tela KPI reescrita depois. Nova implantação do HEAD foi bloqueada pela cota diária 402 por 24h. Não declarar o HEAD atual como READY.



## Novos módulos solicitados — plano de execução (2026-12-01)

- [ ] MOD-ETQ-001 — Inspecionar schema real de estoque, lotes, OPs, produtos, endereços e Storage; definir contrato Code128/QR, ZPL e PDF sem criar dados fictícios.
- [ ] MOD-ETQ-002 — Implementar `EtiquetasCaixaEstoqueScreen.tsx`, modelos de caixa/MP/qualidade/RPNC, volumes 01/N, pré-visualização, impressão e ajuda; registrar rota/menu e badge laranja somente após integração.
- [ ] MOD-RPNC-001 — Confirmar campos e taxonomia real de produto/defeito no histórico RPNC; definir chave de recorrência e consultas históricas tenant-scoped.
- [ ] MOD-RPNC-002 — Implementar alerta de recorrência e repositório de ações/anexos por Ano/Produto/Defeito, sem inventar causa raiz ou ações antigas.
- [ ] MOD-DES-001 — Reimplementar do zero `ControleDesenhosScreen.tsx` conforme a nova especificação autorizada em 2026-12-01; preservar a remoção da implementação antiga (#109), criar nova rota/menu somente após verificar schema e Storage.
- [ ] MOD-DES-002 — Implementar abas Dados Gerais/Revisões e Tabela de Itens 1:N com codigo_interno, codigo_cliente, descrição, bitola, comprimento, cor, molde e tolerância; busca por código pai/filho e alerta de nova revisão.
- [x] MOD-FIN-SCAN-001 — Confirmados os títulos a pagar/receber e o leitor ZXing já existente; integração de sessão mobile adicionada ao formulário de boleto.
- [x] MOD-FIN-SCAN-002 — Criada e aplicada sessão mobile com token SHA-256, expiração de 10 minutos, uso único, RLS por empresa/usuário, RPC pública limitada e atualização Realtime.
- [ ] MOD-MENU-001 — Revisar badges laranja do menu global e tablet SGQ; selo NOVO/ATUALIZADO apenas para páginas realmente implementadas e integradas.
- [ ] MOD-DOC-001 — Atualizar README e inventário da capa principal com situação real de cada módulo; não marcar planejados/parciais como disponíveis.
- [ ] MOD-QA-001 — Auditar rotas e páginas por módulo (visual, funcional, acessibilidade, responsividade, permissões, RLS, estados vazios e impressão), registrando evidências e bloqueios.

## Correção de regressão Vercel — menu MTR (2026-12-01)

- [x] VERCEL-SGQ-001 — Causa do Preview `dpl_DBcrZkuEqu1Xo8tFmDwis65BmSYx`: `verify-quality-tablet-contract` falhou porque o marcador laranja do card MTR não correspondia ao seletor textual exigido pelo contrato.
- [x] VERCEL-SGQ-002 — Ajustado o condicional do selo para manter a identificação laranja no MTR e nas telas SGQ autorizadas; lock oficial e manifesto sincronizados.
- [ ] VERCEL-SGQ-003 — Reexecutar CI e Vercel Preview no HEAD corrigido. A API Vercel retornou `api-deployments-free-per-day` / HTTP 402 com retry em 24 horas; não há autorização para alterar plano/billing nem contornar a proteção.
- [ ] VERCEL-SGQ-004 — Validar o slot de marca `ph-footer-brand` em `PlanosIndustrial.tsx` no CI do HEAD; o erro anterior veio do run `46715981034` no commit `191d23c`, anterior aos commits posteriores que restauraram o slot.

## Resultado da execução técnica completa — 2026-12-01

- [x] `npm run verify:production` executado no sandbox Vercel isolado no commit `7acf89e9f93cb0cd9053b38ddc88bb3ec04ce5ba`: todos os gates sequenciais passaram, incluindo TypeScript, lint, auditoria global/brutal/interações, auditoria de UI, imports lazy, lock oficial, build, output gate e rotas.
- [x] `verify:logo-assets`, `verify:compras-rfq-premium-lock`, `verify:nfe-contract` e `audit:security` passaram no commit seguinte `f975fea1a8fcf397edb5be7f4b3c0a4ee15f48e5`.
- [x] O contrato de navegação confirma 17 rotas novas/revisadas com selo laranja; o tablet SGQ marca Auditorias e Indicadores como ATUALIZADO e MTR como NOVO.
- [x] GitHub Actions `P0 — Full Release Gate` concluído com sucesso no HEAD `ebec300` — run `46724793826`, 34/34 etapas com conclusão success. Inclui TypeScript, ESLint, auditorias, imports lazy, build, rotas, lock oficial, logo e política de segurança.
- [ ] Implantar o HEAD no Vercel Preview. O status Vercel do commit `ebec300` informa `Deployment rate limited — retry in 24 hours`; o deployment READY existente é do commit `38b6334`, anterior às revisões finais.
- [ ] Inspeção visual real no navegador desktop/tablet/mobile e teste com sessão autenticada. A execução de build não substitui essa etapa.

### Avisos estruturais que permanecem

- Auditoria brutal: 195 páginas verificadas, 0 falhas e 10 avisos. Há botões de edição fora do padrão em RHSubmodules, PCPFichasProcesso, AccessControlSettings, PerfilVendedor, QualidadeAuditoriasPlanta e DocumentosQualidadeControle; marcadores mock/TODO a revisar em VendasDashboardGraficos, ManifestoAmbientalMTR, CentralEvolucao e DiretoriaDashboard.
- Lint: passou com warnings de imports/variáveis não utilizados. Limpar sem alterar contratos de telas protegidas.
- Auditoria visual global de todas as 340 rotas ainda não concluída.


## Execução direta — Comercial, Bloco K e Scanner Mobile (2026-12-01)

- [x] COM-PED-001 — `PedidosVendaScreen.tsx` criada com carteira real por `empresa_id`, filtros, KPIs, clientes, itens, reservas ativas e identificação de MRP por referência do pedido.
- [x] COM-PED-002 — `NovoPedido.tsx` passou a pesquisar SKU e `codigo_complemento` em `erp_desenhos_codigos`, preservando o código do cliente no item e no RPC de finalização.
- [x] COM-PED-003 — Finalização integrada a `erp_mrp_explodir` na mesma transação; pedido, reservas e runs MRP sofrem rollback em caso de falha. Reservas ficam visíveis na carteira e no PCP; separação física permanece na rotina existente por OP/lote e não é baixada automaticamente.
- [x] COM-PED-004 — Sino setorial recebe notificações VENDAS → PCP e VENDAS → ALMOXARIFADO após aprovação. Expedição fiscal permanece dependente de NF-e autorizada.
- [x] FISC-BK-001 — `BlocoKCustoRealScreen.tsx` criada com leituras reais de OP, BOM, custo médio/último de materiais, custo de máquina, view `erp_financeiro_custo_op` e botão `erp_financeiro_custo_op_apurar`; prévia K230/K235. K200 não é exportado porque o cadastro fiscal só contém saldo atual, sem snapshot histórico por competência.
- [ ] FISC-BK-002 — Motor de fechamento K200 criado com snapshot mensal imutável a partir de erp_bloco_k_estoque, exigindo IND_EST/COD_PART quando aplicável e fechamento no último dia da competência. O banco consultado não possui saldos cadastrados; não é possível fechar nem reconstruir competências anteriores até existir saldo fiscal real e classificação de propriedade. Validar no próximo fechamento mensal.
- [x] MOB-SCAN-001 — `MobileScannerQRScreen.tsx` criada em `/scanner-mobile/:sessao_id`, com câmera ZXing e envio de código via RPC pública de token de uso único.
- [x] MOB-SCAN-002 — Componente desktop gera QR e recebe alteração via Supabase Realtime; integrado a títulos financeiros, etiquetas de estoque, identificação do operador e novo pedido.
- [ ] COM-PED-005 — Fila automática de NF-e modelo 55 autorizada criada e aplicada, ligada a erp_documentos_fiscais com chave/CFOP/destinatário/peso/volumes validados e unicidade por documento. RPC de criação de romaneio e duas telas de expedição alinhadas ao mesmo gate fiscal. Falta teste ponta a ponta com NF-e autorizada real e confirmar associação com pedido/itens; fila não libera saída automaticamente.\n- [ ] MOB-SCAN-003 — Testar câmera em Android/iOS reais, HTTPS, expiração, QR reutilizado e latência Realtime em navegador homologado.
- [ ] QA-ERP-ALL-001 — TypeScript, lint, build, auditoria de rotas e visual no navegador ainda precisam executar sobre o HEAD desta branch.
- [ ] DEPLOY-001 — Preview Vercel permanece bloqueado pelo limite diário de deployments reportado anteriormente; aguardar janela de quota para homologar.

## Diagnóstico de contratos — K200, moagem, NF-e e Master (2026-12-01)

- [ ] FISC-BK-002 — K200: mecanismo de snapshot mensal implantado em erp_bloco_k200_fechamentos/itens, a partir do cadastro fiscal erp_bloco_k_estoque, com validação IND_EST/COD_PART e fechamento apenas no último dia da competência. O cadastro e os livros de estoque consultados estão vazios; validar no próximo fechamento com saldos reais. Não reconstruir competências passadas.
- [ ] FISC-BK-003 — Origens transacionais MOAGEM/TERCEIROS já implantadas em erp_producao_aproveitamento e ligadas à OP/produtos/lotes; formulário e aprovação adicionados em FinanceiroCustoOP.tsx; RPC de custo real consome apenas registros CONFIRMADO. Falta registrar/aprovar operações reais e homologar leiaute K250/K255.
- [ ] COM-PED-005 — Fila automática de NF-e de saída modelo 55 autorizada aplicada ao banco; idempotência, CFOP 5/6/7, chave, destinatário, volumes e pesos validados. RPC de romaneio e telas existentes usam o mesmo gate fiscal. Falta teste ponta a ponta com NF-e autorizada real e confirmar pedido/itens; fila não libera saída automaticamente.
- [ ] AUTH-MASTER-001 — AccessGate atualizado para aceitar MASTER e SUPER_ADMIN mantendo is_master=true, nivel_admin>=100, empresa_id=NULL, usuário ativo e não excluído. Banco confirma conta Master atual MASTER/100/is_master/sem empresa e helper erp_is_master() coerente. Falta typecheck e login E2E.


## Continuação — integração operacional (2026-12-01)

- [ ] FISC-BK-004 — Homologar fechamento K200 no último dia de competência com dados reais em erp_bloco_k_estoque; validar IND_EST/COD_PART por item e testar arquivo de prévia com PVA. Não reconstruir histórico anterior à implantação.
- [ ] FISC-BK-005 — Homologar K250/K255 com apontamentos CONFIRMADO em erp_producao_aproveitamento e validar o leiaute fiscal oficial antes de liberar exportação SPED.
- [ ] QA-ERP-ALL-002 — Executar typecheck, lint, build, teste de contratos, E2E de NF-e/romaneio, aprovação de moagem/terceiros e scanner em Android/iOS no HEAD final.


- [ ] QA-ERP-ALL-003 — Repetir build Vercel depois da correção do conjunto de 18 rotas com selo laranja. Último build interrompeu no gate de selo (carteira de vendas ausente da lista); lista corrigida no commit cfbdd6e. Nova implantação está bloqueada pela quota diária Vercel (api-deployments-free-per-day, retry após 24h).


- [ ] COM-PED-006 — Validar ciclo completo da fila automática: NF-e autorizada entra como PENDENTE; criação do romaneio vincula em erp_expedicao_notas e move a fila para ROMANEADO. Migration de backfill idempotente aplicada; banco atual não possui NF-e elegível para teste.
- [ ] FISC-BK-006 — Validar classificação IND_EST/COD_PART no cadastro fiscal e fechamento K200 consolidado por item/propriedade; fonte atual erp_bloco_k_estoque não contém registros. Não gerar fechamento vazio.


- [ ] SEC-ERP-001 — Homologar permissões inventory.update e expedicao.ver/criar/editar com usuários reais por perfil; RLS foi endurecida nas filas K200/romaneio, mas testes de autorização por papel ainda não foram executados.


## P1 — Módulo Fiscal (integração dos seis arquivos enviados)

- [ ] FISCAL-20261202 — Homologar em CI e navegador as rotas Ano Fiscal, Auditoria Documental, Previsão de Caixa, Razão Geral, Estorno e Classificação Fiscal. A navegação foi conectada ao menu Fiscal; a auditoria e estorno foram limitados explicitamente à empresa selecionada; exclusão permanente de documentos foi removida até existir fluxo de arquivamento auditável. A homologação depende de CI, dados reais por empresa e validação operacional.


- [ ] FISCAL-LOCK-20261202 — Autorizar formalmente ou manter suspensa a troca das cinco telas fiscais protegidas pelas novas versões em `src/drafts/fiscal/`. O gate `verify:official-screens-lock` exige atualização aprovada do manifesto/hash para tornar as novas telas alcançáveis; não recalcular nem alterar o manifesto sem ordem explícita.
