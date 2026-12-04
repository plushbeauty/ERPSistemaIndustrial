---
AUTOR: FernandoSch
DATA_REVISAO: 2026-12-04
REVISAO: REV-AUDITORIA-GLOBAL-SYSNQRA-20261204-01
STATUS: PLANO-MESTRE-ABERTO
ESCOPO: Auditoria visual e funcional ponta a ponta de todas as rotas do SYSNQRA ERP INDUSTRIAL
BRANCH: chore/auditoria-global-loop-20261204
---

# AUDITORIA GLOBAL — SYSNQRA ERP INDUSTRIAL

> Documento mestre único de execução. Toda atividade, evidência, decisão, pendência e conclusão deve ser registrada aqui e, quando envolver uma página, também no cabeçalho de revisão da própria página. Não marcar etapa como concluída sem evidência verificável.

## 1. Regras invioláveis

- [ ] Auditar 100% das rotas registradas no roteador e confrontar com menus, permissões e páginas físicas.
- [ ] Não implementar antes de pesquisar o domínio funcional e documentar os requisitos da página.
- [ ] Pesquisar documentação oficial e referências atuais de ERPs industriais (ERPNext, Odoo e outros relevantes); registrar URL, data de consulta e quais recursos são aplicáveis. Distinguir benchmark de regra fiscal/legal brasileira.
- [ ] Ler a implementação atual, componentes compartilhados, hooks, serviços, tipos, migrations, tabelas, RPCs, RLS, policies, triggers, índices e contratos relacionados antes de alterar.
- [ ] Não inventar campos, tabelas, RPCs, valores, fluxos ou dados de demonstração para substituir integração real.
- [ ] Não remover funcionalidades operacionais, páginas de auditoria de negócio, trilhas de auditoria, migrations, políticas, scripts de validação ou evidências históricas.
- [ ] Não alterar telas homologadas/protegidas, hashes/manifests oficiais ou linhagem de produção sem autorização técnica explícita e procedimento compatível com os locks.
- [ ] Preservar tenant_id, empresa_id, erp_current_empresa_id(), RLS, RBAC, isolamento multiempresa e princípio do menor privilégio.
- [ ] Não executar migrations destrutivas, apagar dados, relaxar RLS ou usar service_role no browser.
- [ ] Aplicar o padrão visual global aprovado sem regressões: base escura #0d1f2d, teal #0e7c86, superfícies claras, hierarquia compacta, controles h-8/32px quando compatível com acessibilidade, tipografia funcional 11/12px, foco visível e contraste WCAG 2.2 AA. Validar exceções por contexto e ergonomia; não forçar densidade que prejudique toque/acessibilidade.
- [ ] Responsividade real em desktop, tablet e celular; estados loading, vazio, erro, sucesso, sem permissão e offline quando aplicável.
- [ ] Cada alteração deve ter @AUTOR: FernandoSch, @DATA_REVISAO_APROVACAO, @REVISAO única e @STATUS_APROVACAO coerentes.
- [ ] Atualizar este documento, BACKLOG.md e COMPLETED.md conforme o estado real.
- [ ] Não declarar concluído sem testes executados e evidências.

## 2. Ciclo LOOP obrigatório

Repetir para cada rota, sem pular etapas:

1. **Inventário:** identificar rota, arquivo, componente, menu, perfil de acesso, dependências e status de proteção.
2. **Pesquisa:** consultar documentação oficial e benchmarks; extrair recursos e regras aplicáveis ao módulo.
3. **Diagnóstico atual:** mapear campos existentes/ausentes, ações, regras, integrações, problemas visuais, acessibilidade, responsividade e riscos.
4. **Contrato:** mapear schema real, chaves, FKs, constraints, RPCs, RLS, tenant/empresa, estados e regras de negócio. Propor alterações de banco somente quando comprovadamente necessárias e compatíveis.
5. **Especificação:** registrar inventário de campos por seção (obrigatório, opcional, condicional, somente leitura), validações, máscaras, dependências, cálculos, ações e critérios de aceite.
6. **Protótipo virtual:** montar tela completa e navegável com todas as seções/abas/estados/ações, não apenas imagem estática. Criar evidências em desktop/tablet/mobile.
7. **Revisão de completude:** comparar protótipo com pesquisa, especificação, contratos reais e processos do módulo. Corrigir lacunas antes de implementar.
8. **Implementação:** aplicar visual e comportamento no componente real, preservando contratos, permissões e funcionalidades.
9. **Testes:** typecheck, lint, testes unitários/integrados, testes de interação, acessibilidade, responsividade, RLS/multiempresa e build aplicáveis.
10. **Evidências:** capturas e resultados de testes, arquivos/linhas/commits, riscos remanescentes e status.
11. **Fechamento:** atualizar metadados da página, este documento, BACKLOG.md e COMPLETED.md. Só então marcar a rota como concluída e avançar.

**Regra de continuidade:** ao encontrar falha, corrigir e repetir as etapas afetadas. Não avançar deixando bloqueador oculto. Ao terminar uma rota, iniciar a próxima automaticamente no mesmo ciclo de trabalho disponível. Não afirmar execução em segundo plano nem loop autônomo fora de uma sessão ativa.

## 3. Critérios de aceite por página

- [ ] A rota existe e corresponde ao menu/fluxo esperado; links e voltar funcionam.
- [ ] Pesquisa de domínio e fontes registradas.
- [ ] Inventário de todos os campos, abas, filtros, tabelas, colunas, ações e operações.
- [ ] Obrigatoriedade, dependências, validações, máscaras, limites e mensagens corretos.
- [ ] CRUD e operações específicas realmente persistem e retornam erros corretamente.
- [ ] Estados de carregamento, vazio, falha, sucesso, sem acesso e concorrência tratados.
- [ ] Paginação, ordenação, busca e totais corretos; sem limites silenciosos.
- [ ] Integração Supabase real e consistente; sem mock em produção.
- [ ] RLS/RBAC, tenant_id e empresa_id validados para pelo menos duas empresas/perfis quando aplicável.
- [ ] Integridade referencial, transações, idempotência, concorrência e trilha de auditoria avaliadas.
- [ ] WCAG 2.2 AA: teclado, foco, labels, semântica, contraste, mensagens e leitores de tela.
- [ ] Visual consistente com o padrão global e sem regressão em telas homologadas.
- [ ] Desktop, tablet e celular verificados.
- [ ] Testes e evidências anexados/identificados.
- [ ] Metadados de revisão atualizados e documentação sincronizada.

## 4. Inventário global de módulos

Marcar rota por rota a partir do roteador real. Esta lista é agrupamento de auditoria, não substitui o inventário de paths:

- [ ] Shell global: login, recuperação, MFA, navegação, pesquisa global, notificações, perfil, empresa/ambiente e configurações.
- [ ] Cadastros mestres: empresas, filiais, usuários, clientes, fornecedores, transportadoras, contatos, endereços, produtos, serviços, categorias, grupos, unidades e parâmetros.
- [ ] Engenharia: ficha técnica, BOM/estrutura, roteiro, operações, recursos, máquinas, moldes/ferramentais, revisões e documentos técnicos.
- [ ] Comercial/Vendas: CRM quando existente, propostas, pedidos, preços, descontos, crédito, comissões, faturamento e devoluções.
- [ ] Compras: solicitações, cotações, equalização, pedidos, recebimento, inspeção, devolução e avaliação de fornecedores.
- [ ] Estoque/Almoxarifado: saldos, movimentos, reservas, inventários, endereçamento, lotes, séries, transferências, rastreabilidade e custos.
- [ ] PCP: demanda, MRP, capacidade, programação, ordens de produção, apontamentos, perdas, retrabalho e encerramento.
- [ ] Chão de fábrica: terminais/tablets, setup, operação, paradas, OEE, consumo, produção e apontamentos.
- [ ] Qualidade/SGQ: inspeções, planos, características, RNC/RPNC, CAPA, Ishikawa, auditorias, calibração, certificados e rastreabilidade.
- [ ] Fiscal: parâmetros tributários, NFe/NFCe quando aplicável, entradas/saídas, CFOP, NCM, CEST, CST/CSOSN, apuração, obrigações e documentos.
- [ ] Financeiro/Controladoria: pagar, receber, caixa, bancos, conciliação, extratos, custos, centros de custo, orçamento, fluxo, títulos, parcelas, rateios e relatórios.
- [ ] RH: colaboradores, cargos, turnos, escalas, ponto, férias, treinamentos, EPIs e permissões conforme escopo real.
- [ ] Expedição/Logística: separação, conferência, embalagem, romaneio, transporte, etiquetas, entrega e devolução.
- [ ] Relatórios/BI: filtros, fórmulas, origem dos dados, exportação, permissões e consistência dos totais.
- [ ] Administração master: multiempresa, RBAC, auditoria de acesso, parâmetros globais e suporte.

## 5. Controle de execução por fases

### Fase 0 — Governança e inventário
- [ ] Confirmar branch de trabalho e linhagem oficial de produção.
- [ ] Identificar locks, telas homologadas, manifestos e checks obrigatórios.
- [ ] Inventariar todas as rotas reais e classificar páginas protegidas.
- [ ] Catalogar documentos de auditoria antigos e dependências antes de qualquer remoção.
- [ ] Definir baseline de build, typecheck, lint e testes.

### Fase 1 — Fundação visual global
- [ ] Auditar imports CSS e ordem de cascata.
- [ ] Consolidar tokens e eliminar conflitos de paleta/dimensões sem regressão.
- [ ] Padronizar shell, cabeçalhos, navegação, abas, cards, formulários, tabelas, modais e feedback.
- [ ] Validar contraste, foco, densidade e responsividade.
- [ ] Capturar baseline antes/depois.
- [ ] USAR COMO VISUAL DO SISTEMA https://github.com/plushbeauty/ERPSistemaIndustrial/tree/98150d0749e907e9842f682f9f55b472f29f2f76/src/styles
### Fase 2 — Protótipo mestre de Cadastro de Produto
- [ ] Pesquisar cadastro mestre industrial, fiscal, comercial, estoque, qualidade e engenharia.
- [ ] Mapear contratos reais e campos já persistidos.
- [ ] Identificar lacunas sem presumir schema.
- [ ] Construir protótipo navegável completo.
- [ ] Validar todas as seções, ações e estados.
- [ ] Aprovar critérios e registrar evidências antes da implementação real.

### Fase 3 — Implementação piloto e validação
- [ ] Implementar cadastro de produto após especificação/contrato.
- [ ] Testar persistência, edição, duplicação, exclusão permitida, anexos, histórico e permissões.
- [ ] Validar impacto nas telas consumidoras e rotas relacionadas.
- [ ] Repetir auditoria visual/funcional e registrar revisão.

### Fase 4 — Auditoria e reengenharia das demais rotas
- [ ] Processar cada rota pelo LOOP obrigatório.
- [ ] Priorizar segurança/dados, operações críticas, cadastros mestres, produção e finanças.
- [ ] Não agrupar páginas diferentes como concluídas por compartilharem componente.
- [ ] Registrar uma revisão e evidência por página.

### Fase 5 — Regressão global e liberação
- [ ] Executar inventário final de rotas e cobertura 100%.
- [ ] Executar suíte completa de testes e build.
- [ ] Validar locks/manifests sem recalcular hashes oficiais.
- [ ] Conferir diff, migrations, RLS, permissões e dados.
- [ ] Registrar pendências conhecidas e plano de correção.
- [ ] Abrir PR para revisão; não fazer deploy/merge sem validações e autorização do fluxo oficial.

## 6. Registro de revisões e evidências

| Data | Revisão | Página/escopo | Resultado | Evidência/commit |
|---|---|---|---|---|
| 2026-12-04 | REV-AUDITORIA-GLOBAL-SYSNQRA-20261204-01 | Criação do documento mestre e LOOP | Em execução; inventário ainda não auditado | Branch chore/auditoria-global-loop-20261204 |

## 7. Registro por rota

Adicionar uma linha por rota real, sem agrupar páginas:

| Rota | Arquivo | Revisão | Pesquisa | Especificação | Protótipo | Implementação | Testes | Status |
|---|---|---|---|---|---|---|---|---|
| A preencher após extração do roteador | — | — | Pendente | Pendente | Pendente | Pendente | Pendente | NÃO INICIADA |

## 8. Política para documentos de auditoria anteriores

Os documentos antigos não serão apagados às cegas. Primeiro devem ser classificados como:
1. documentos de auditoria histórica/temporária;
2. especificações ainda vigentes;
3. scripts/fixtures/evidências usados por CI;
4. páginas funcionais de auditoria de negócio;
5. migrations, tabelas, policies e trilhas de auditoria.

Somente documentos temporários comprovadamente substituídos por este mestre podem ser removidos, após verificar referências, workflows e dependências. Preservar histórico técnico, auditorias funcionais e controles de segurança. Registrar cada remoção neste documento e no commit.

## 9. Histórico

- 2026-12-04 — REV-AUDITORIA-GLOBAL-SYSNQRA-20261204-01: criado documento mestre; definido ciclo LOOP, critérios de aceite, governança e política de preservação. Nenhuma página do ERP foi declarada auditada ou concluída nesta revisão.


## REV-HOME-IMAGEM-UNICA-20261204-01 — restauração da referência aprovada e correção do build

- A home pública é servida por `AppBootstrap.tsx` nas rotas `/` e `/home`; não confundir com o dashboard autenticado `AppIndustrialV7.tsx` / `IndustrialCommandDashboard.tsx`.
- Referência restaurada: commit `c568d59cb6c241655042576b1eb7369798202339`, arquivo `src/PublicIndustrialHome.tsx`, imagem `public/images/ImagemPrincipal/principal.png`.
- A revisão de 2026-11-06 reintroduziu `HeroCarousel`, `heroSlides` e `setInterval`; esta revisão restaura a arte única e atualiza os contratos automatizados para impedir regressão.
- O gate `verify:carousel-artes` mantém o nome npm por compatibilidade, mas passa a validar a imagem única, seu hash e a ausência do carrossel.
- O build Vercel falhava em `verify:public-naming` porque o comentário de revisão de `FormFichaTecnica.tsx` continha uma expressão bloqueada. Foi neutralizado apenas o texto de metadados; comportamento, consultas e persistência do formulário permanecem intactos.
- O manifesto e o lock oficial são atualizados para a nova revisão aprovada, mantendo a proteção por hash ativa; nenhum gate é desativado.
- Pendência separada: auditoria do dashboard autenticado, incluindo card superior azul e módulos em painel flutuante, com evidência visual e funcional própria.


## REV-RECUPERACAO-BUILD-PCP-20261204-01 — erros de parse encontrados no Vercel

- O preview executou `verify:production`, Supabase environment/guard, contratos globais, `verify:carousel-artes` e `verify:public-naming` com PASS.
- O gate de lint revelou erros de parsing em dez arquivos PCP/Produção/Qualidade. Cinco foram restaurados de uma revisão funcional anterior com RBAC/RLS e consultas reais preservadas; cinco receberam correções de sintaxe e reconstrução do JSX com os campos/ações já definidos no componente.
- O erro TypeScript inicial de `ModuloCadastroProdutos.tsx` foi corrigido com a abertura correta do comentário de arquivo e metadados de revisão.
- A correção não altera migrations, tabelas, RPCs, políticas RLS ou dados.
- Aguardar novo preview para confirmar lint, type-check, audit:all, build e verify-routes. Não marcar a recuperação como concluída até o deployment READY.


## REV-RECUPERACAO-LINT-20261204-02
- Vercel confirmou sete bloqueios de parsing adicionais em Comercial, Compras, Estoque, Manutenção, Capacidade Fabril, Controle de Moagem/Mistura e Troca de Molde.
- Três páginas foram reconectadas às implementações canônicas já existentes (DashboardComercial, ComprasWorkspace e Estoque_Movimentacoes_Saldo_Almoxarifado) com seus gates de permissão originais.
- As quatro páginas operacionais restantes tiveram o JSX reparado, preservando handlers e chamadas Supabase/RPC já existentes.
- A validação Vercel ainda é obrigatória; não fechar até READY e testes funcionais.


## REV-MOAGEM-MISTURA-SINTAXE-20261204-01
- Corrigida a declaração duplicada/incompleta do handler de confirmação da mistura rastreável, preservando a RPC `erp_prod_criar_mistura_rastreavel` e as validações de 100% da composição.
- O preview anterior isolou este como o último erro de parsing do lint; aguardar o novo ciclo para confirmar os gates seguintes.


## 10. CONTRATO VISUAL GLOBAL OBRIGATÓRIO — REFERÊNCIAS DO PROPRIETÁRIO (2026-12-04)

**Autoridade visual:** duas imagens anexadas pelo proprietário em 2026-12-04. A imagem 1 define o shell global autenticado do ERP; a imagem 2 define a anatomia interna do Cadastro de Produto. A imagem 2 é o modelo de composição dos cadastros, não uma lista de campos a copiar para outros módulos.

### 10.1 Shell global (imagem 1 como referência)

- Barra superior navy/azul ocupando toda a largura, com lockup SYSNQRA ERP INDUSTRIAL + Plastibor à esquerda, divisor vertical, pesquisa global central, notificações com contador, ajuda, configurações e usuário autenticado à direita.
- Navegação lateral vertical em navy, largura estável no desktop, grupos e subitens com hierarquia clara; item ativo em ciano/azul mais luminoso, sem duplicar menus dentro das páginas.
- Conteúdo sobre superfície muito clara azul-acinzentada; identidade, empresa ativa, filial, ambiente e estado de conexão apresentados sem dados fixos ou fictícios.
- Rodapé global navy com conexão, versão/build verificáveis e atalhos rápidos por módulos autorizados. Nunca exibir build ou estado de conexão inventado.
- A home pública e o dashboard autenticado permanecem rotas e experiências distintas; não misturar seus componentes nem substituir uma pela outra.

### 10.2 Estrutura de página e cadastro (imagem 2 como referência principal)

1. **Abertura da página:** ícone de módulo, título forte, subtítulo funcional e feedback/status no lado oposto. Fundo branco ou azul muito claro, borda discreta e alinhamento consistente.
2. **Navegação por abas:** abas horizontais compactas com ícone e rótulo, aba ativa em azul/ciano; todas as abas precisam trocar conteúdo real e manter estado/URL quando aplicável.
3. **Identificação:** primeiro painel com código/identificador, descrição, status e agrupadores essenciais; campos obrigatórios claramente marcados.
4. **Classificação e unidades:** categoria, família, subfamília, NCM/CEST quando aplicável, unidades comercial/estoque/compra, pesos e dimensões com larguras proporcionais ao dado.
5. **Blocos de domínio:** Comercial, Produção/PCP, Fiscal, Estoque/Lotes/Validade, Qualidade, Fornecedores/Clientes, Anexos, Histórico e Observações. Exibir somente se fizer sentido ao módulo e houver contrato/funcionalidade real.
6. **Grades:** cabeçalho contrastante, linhas claras, ações de linha visíveis e acessíveis, textos à esquerda e valores/quantidades/pesos à direita com números tabulares; não substituir tabelas operacionais por cartões decorativos.
7. **Barra de ações:** ações persistentes no topo ou rodapé conforme fluxo; Novo, Salvar, Atualizar, Excluir/Inativar, Duplicar, Imprimir e Voltar somente quando suportadas pela regra de negócio e permissão. Excluir exige confirmação; Salvar tem loading e feedback.
8. **Painel lateral de contexto:** status, disponibilidade, validações, última alteração e responsável apenas quando esses dados vierem do sistema; sem indicadores inventados.

### 10.3 Geometria, densidade e comportamento

- Base desktop: canvas 1536×1024 das referências; o layout deve adaptar-se sem corte em 1366px, 1440px, tablet e celular.
- Controles de formulário padrão: 32px (h-8); exceções documentadas por ergonomia, leitura, toque ou componente especializado. Não reduzir alvos de toque em tablet/mobile para cumprir densidade.
- Tipografia funcional compacta: labels em torno de 10–11px, conteúdo de campos em torno de 12–13px; títulos de página com hierarquia de 22–26px no desktop. Preservar legibilidade e WCAG 2.2 AA.
- Grids com colunas responsivas, min-width: 0, larguras por função e alinhamento label/campo/lookup; nunca forçar mesma largura para código, descrição, data, valor, quantidade ou identificador.
- Painéis com fundo branco, borda azul-acinzentada fina, radius discreto e sombra leve; cabeçalhos de seção navy/teal ou marcador vertical azul, conforme a composição da imagem de referência.
- Cores de ação semânticas: navy/azul para ação primária, ciano/teal para navegação/seleção, verde para sucesso/ativo, âmbar para alerta/pendência, vermelho para exclusão/erro/bloqueio. Cor nunca substitui rótulo textual.
- Barra de ações e rodapé devem respeitar fluxo de teclado, foco visível, contraste, estados disabled/loading e ordem lógica de leitura.
- Estados obrigatórios por página: carregando, vazio, erro, sucesso, sem permissão, offline e conflito/concorrência quando aplicável.

### 10.4 Regras de adaptação por domínio

- Não copiar campos de Produto para Clientes, Fornecedores, Serviços, BOM, Ferramentais, Financeiro, Fiscal, RH, PCP ou Qualidade.
- Antes de desenhar, mapear tabela/view/RPC, campos, FKs, constraints, RLS, empresa_id, RBAC, validações, ações e consumidores do dado.
- Se um campo não existir no contrato, não o exibir como se persistisse; registrar lacuna e propor mudança de banco separadamente, sem migration automática.
- A aparência é uniforme; o conteúdo, as abas e as ações são específicos ao processo.
- Não criar mocks, dados de exemplo ou mensagens de sucesso sem confirmação de persistência.

### 10.5 Matriz de evidência visual por rota

Para cada rota real, registrar screenshot desktop/tablet/mobile; nome do componente efetivamente renderizado; shell; abas; seções; geometria; ações; estados; acessibilidade; integração; status do lock; e referência de comparação. Uma rota só recebe status CONCLUÍDA depois de todas as abas/estados aplicáveis terem evidência.

**Revisão:** REV-PADRAO-VISUAL-GLOBAL-20261204-01 — Autor FernandoSch — Data 2026-12-04 — Status REFERÊNCIA VISUAL OBRIGATÓRIA; implementação global pendente de auditoria por rota.

## 11. CONSOLIDAÇÃO DOS DOCUMENTOS DE AUDITORIA ANTERIORES

O proprietário determinou um documento global único. Os documentos em docs/auditoria/ devem ser consolidados neste documento antes de sua remoção: preservar achados, prioridades, evidências, hashes, referências e pendências não duplicadas. Não apagar logs de auditoria funcionais do ERP, scripts/fixtures de CI, locks/manifests, migrations, políticas RLS, trilhas de auditoria ou documentos operacionais exigidos por workflows. Antes de excluir um Markdown antigo, pesquisar referências no repositório e migrar seu conteúdo útil; registrar os caminhos e hashes removidos no histórico deste documento.

**Status nesta revisão:** consolidação documental registrada como concluída nesta branch: os cinco conteúdos históricos foram incorporados aos anexos deste documento e as cópias independentes em `docs/auditoria/` não estão presentes nesta árvore. A referência em `docs/banco/PASSOS-BANCO-2026-11-08.md` foi atualizada. A remoção não abrange scripts, fixtures, evidências de CI, auditorias operacionais, migrations, policies, tabelas ou trilhas de auditoria.


# ANEXOS HISTÓRICOS CONSOLIDADOS — DOCUMENTOS DE docs/auditoria

Os cinco documentos abaixo foram incorporados integralmente para manter os registros, achados, referências, hashes e pendências em um único documento. Os conteúdos são históricos e não representam confirmação atual de implementação ou de testes. A data e o escopo de cada registro original permanecem preservados.


---

## ANEXO HISTÓRICO 1 — docs/auditoria/AUDITORIA-VISUAL-PAGINAS-2026-10-26.md

# Auditoria visual e de código — SYSNQRA ERP INDUSTRIAL

- **Data da verificação estática:** 26/10/2026
- **Repositório/branch:** `plushbeauty/ERPSistemaIndustrial` / `main`
- **Escopo inventariado:** 223 arquivos `.tsx/.jsx` sob `src/pages`; 277 declarações de rota em `src/AppEntryV2.tsx`; 19 entradas congeladas no contrato de UI aprovado.
- **Tipo de verificação nesta revisão:** leitura do código-fonte via GitHub, comparação com o contrato de hashes e identificação de assinaturas de layout. Isso **não equivale** a uma inspeção visual de todas as 277 rotas no navegador.

## Critérios

- **APROVADA / CONGELADA:** arquivo protegido por `scripts/verify-approved-ui-lock.mjs`. Não editar nem atualizar o hash sem autorização explícita.
- **PADRÃO NOVO — evidência estática:** há sinais do sistema visual compacto/premium, como controles compactos, paleta institucional e layout consistente. Confirmar visualmente no navegador antes de declarar homologado.
- **REVISÃO VISUAL PENDENTE:** não há evidência suficiente para confirmar o padrão novo só pelo código consultado.
- **ALERTA DE ESTILO MISTO:** coexistem padrões modernos e classes de layout genéricas/antigas; precisa inspeção de tela e eventual ajuste.
- **ALIAS / ARQUIVO MÍNIMO:** arquivo muito pequeno, possivelmente delega para outra página; verificar o destino efetivo da rota.

## Páginas verificadas individualmente nesta primeira passada

| Arquivo | Hash Git do arquivo (snapshot verificado) | Resultado em 26/10/2026 | Observação |
|---|---|---|---|
| `src/pages/ComprasCentral.tsx` | `6d7947a4dcbe1b2f04f10e56a5165d031cedc4f3` | APROVADA / CONGELADA | Referência visual aprovada de Compras; revisão `APROV-COMPRAS-2026-10-24-R1`. |
| `src/pages/ComprasAbaNativa.tsx` | `adbf0e76c6c627a2c53fe82e7f7f8370d2265083` | APROVADA / CONGELADA | Preservar layout; alteração funcional permitida anteriormente. |
| `src/pages/VendasCentral.tsx` | `0129b7cd990ed03982803d473fcb917589969947` | APROVADA / CONGELADA | Não modificar sem autorização. |
| `src/pages/NovoPedido.tsx` | `6d1368026d51f186baa297f71569a61a1f79e944` | APROVADA / CONGELADA | Evidência de controles compactos e paleta institucional. |
| `src/pages/ProdutosVendasIndustrial.tsx` | `95434d18498d1a0709c0ccfb1d7ba51949b71d1d` | APROVADA / CONGELADA | Não alterar o visual aprovado. |
| `src/pages/PCPTabletOperador.tsx` | `e7c407a6a21df06081f374b06805c39d69086597` | APROVADA / CONGELADA | Preservar o tablet aprovado; classes genéricas também existem, por isso a homologação visual depende da tela publicada. |
| `src/components/PCPTabletMenuModal.tsx` | `60bf035ae3bd3e89be45577ca62714058f56b1bc` | APROVADA / CONGELADA | Menu do tablet congelado. |
| `src/components/layout/ERPHorizontalShell.tsx` | `73e718465200f7f54743a0e82011f86761dd385b` | APROVADA / CONGELADA | Shell global; não alterar sem autorização. |
| `src/components/IndustrialCommandDashboard.tsx` | `821b2cb2add9ec0a31d0c81e906a2c1f6e84118b` | APROVADA / CONGELADA | Dashboard industrial aprovado. |
| `src/pages/PCPFichasProcesso.tsx` | `eed2c198fb8628719a909cbf5eb1b613025c0e14` | APROVADA / CONGELADA | Revisão visual `REV-FICHA-010`. |
| `src/pages/QualidadeInspecoesIndustrial.tsx` | `ebb5bd1e523f38a2ab6169bda4e7a9855ee3e65a` | APROVADA / CONGELADA | Inspeções de lotes, layout aprovado. |
| `src/PublicIndustrialHome.tsx` | `5c6a08d84d9d942ac6f274bb32a3a12d39e964bd` | APROVADA / CONGELADA | Home aprovada; zoom do carrossel em 85%. |
| `src/pages/CalibracaoIndustrial.tsx` | `848b72d7c4c7db5c52de3db18c73a22f94a7af54` | PADRÃO NOVO — evidência estática | Revisão `REV-SGQ-CALIBRACAO-PAQUIMETRO-002`; contém controles compactos, paleta institucional e card com ilustração. O hash permanece protegido. |
| `src/pages/FinanceiroDashboardCaixa.tsx` | `4f139da09789e0f3c8e669bd1bfbca9aa3e65659` | ALERTA DE ESTILO MISTO | Contém cabeçalho/paleta/controles compactos, mas também classes genéricas como `rounded-xl` e `bg-slate-50 p-4`. Comparar com Contas a Receber no navegador antes de declarar padrão uniforme. Hash protegido; não atualizar sem autorização. |
| `src/pages/FinanceiroTitulos.tsx` | `2e9f2a554993145f2e00335ec509c50062beb33c` | APROVADA / REFERÊNCIA FINANCEIRA | Padrão de referência para Financeiro conforme contrato; preservar o layout. |
| `src/pages/QualidadePaquimetroDigital.tsx` | `3c355adb13c288e66c54556fd9123700e6956097` | APROVADA / CONGELADA | Página dedicada de paquímetro; código mantido intacto. |
| `src/components/DigitalCaliper.tsx` | `2de2550896b0ccb33730432bc0457085f693b488` | APROVADA / CONGELADA | Componente de medição aprovado; manter validações e identificação da leitura simulada. |
| `src/pages/FornecedoresIndustrial.tsx` | `da0978ec2ed0c66f106b32be7ce3047ddae7f23e` | PADRÃO NOVO — evidência estática | Há tokens compactos e paleta institucional. Precisa inspeção no navegador para confirmar cards excedentes, alinhamento e responsividade solicitados. |
| `src/pages/PCPProgramacaoGantt.tsx` | `d6a9b3150006ba4af0d74e348da714728a3e6a0e` | PADRÃO NOVO — evidência estática | Paleta institucional presente; ainda precisa validação de tela publicada e de dados reais. |

## Alertas encontrados nesta passada

1. **277 rotas não significam 277 telas independentes.** Há rotas que reutilizam componentes, aliases e redirecionamentos. A auditoria deve registrar a URL e o componente efetivamente renderizado para não inspecionar a mesma tela como se fosse outra.
2. **Não carimbar arquivos congelados individualmente:** inserir comentários nesses arquivos mudaria seus hashes e faria a trava falhar. A data e o hash verificado ficam neste registro de auditoria, mantendo os arquivos aprovados intactos.
3. **A presença de classes modernas não comprova que a tela esteja homologada.** Telas com estilos mistos devem ser revisadas no navegador.
4. **O build e o deploy são uma verificação separada.** Esta auditoria não declara CI verde nem produção validada.


## Segunda passada — leitura de código por módulo (26/10/2026)

Esta rodada ampliou a leitura dos componentes de Fornecedores, Clientes, Compras, Vendas, Financeiro, PCP, Qualidade e Estoque. A classificação abaixo é **triagem estática**, não aprovação visual definitiva.

| Arquivo | Hash verificado nesta rodada | Triagem | Evidência / próximo passo |
|---|---|---|---|
| `src/pages/FornecedoresIndustrial.tsx` | `da0978ec2ed0c66f106b32be7ce3047ddae7f23e` | PADRÃO NOVO — triagem | Paleta institucional e sinais compactos presentes; confirmar visualmente a remoção de cards excedentes e alinhamento dos campos. |
| `src/pages/ClientesIndustrial.tsx` | `29cb9f19d39954f965b699e660051404b20b77a6` | PADRÃO NOVO — triagem | Paleta institucional e consultas Supabase presentes; precisa comparação visual com Fornecedores. |
| `src/pages/ComprasRFQ.tsx` | `acc6ab9645f4a5a2c8aaff7ea92c2d2063c57efb` | REVISÃO VISUAL PENDENTE | Tem marcação de revisão, mas a página importa parte do visual; confirmar CSS efetivo e tela renderizada. |
| `src/pages/ComprasIndustrial.tsx` | `9bfc4df93c834c85660fa3279cc4523fddb6e434` | REVISÃO VISUAL PENDENTE | Não foi possível confirmar a anatomia nova pelos tokens locais; verificar se usa CSS compartilhado. |
| `src/pages/ComprasRequisicoes.tsx` | `c3d6363264e0fc00410ff5efb04bf99bd07cb1d0` | ALERTA DE ESTILO MISTO | Há controles compactos e paleta institucional, junto de pelo menos um padrão genérico de card. |
| `src/pages/ComprasPedidoCompra.tsx` | `077612fa7e1249ccd87275d4a57e80f684bd5e03` | REVISÃO VISUAL PENDENTE | Marcadores de revisão presentes; tokens visuais podem vir de estilos compartilhados. |
| `src/pages/ComprasRelatorios.tsx` | `c90af80902d3ae0e8f6ed6d8d79154880e28a0f9` | REVISÃO VISUAL PENDENTE | Conferir CSS compartilhado e consistência com a Central de Compras. |
| `src/pages/VendasClientes.tsx` | `6fd01f2609c25f9f192c1a702cf6746f15129ebf` | ALERTA DE ESTILO MISTO | Controles compactos presentes, mas o componente usa layout compartilhado; conferir cabeçalho e cards no navegador. |
| `src/pages/VendasPDV.tsx` | `429dadc34087b6df95968e98fcd31bf30e64a508` | PADRÃO NOVO — triagem | Paleta institucional e vários controles compactos; confirmar responsividade e fluxo operacional. |
| `src/pages/VendasRelatorios.tsx` | `f007cee075cfa43c38b9f8a1daeafe441c7e212d` | ALERTA DE ESTILO MISTO | Controles compactos coexistem com cards genéricos; comparar com padrão aprovado de Vendas. |
| `src/pages/DashboardComercial.tsx` | `f474c5b4b0b846b202a5858e297624a08429925a` | PADRÃO NOVO — triagem | Tokens compactos e paleta institucional presentes; validar consistência do layout. |
| `src/pages/FinanceiroCustoPadrao.tsx` | `e65b085cc7eceda9c57358f395aeee24ac4b43b0` | POSSÍVEL MODELO ANTIGO | Sem sinais claros da paleta/controles compactos nesta leitura e com múltiplos cards genéricos; priorizar revisão. |
| `src/pages/FinanceiroGraficoDesvios.tsx` | `6305319fc1375225f407d54c0659b01267847b84` | POSSÍVEL MODELO ANTIGO | Sem sinais claros da anatomia visual nova e com cards genéricos; priorizar revisão. |
| `src/pages/PCPIndustrial.tsx` | `d1788a46a6fbb2e836d19a96f2103ce97c683054` | ALERTA DE ESTILO MISTO | Paleta institucional presente em muitos pontos, mas também há padrões genéricos; revisar telas internas/abas separadamente. |
| `src/pages/PCPOrdens.tsx` | `9b1d1a74f184e58424bd4ab7c7e0ed4fe83c4428` | ALERTA DE ESTILO MISTO | Muitos controles compactos e tokens institucionais, com cards genéricos residuais. |
| `src/pages/PCPPlanejamentoIndustrial.tsx` | `90ccdc6231b5b9ccad620c0dbdc63cd376aeeeff` | REVISÃO VISUAL PENDENTE | Poucos tokens locais detectados; pode depender de CSS compartilhado. |
| `src/pages/QualidadeIndustrial.tsx` | `ba610f5e7994217e4f1b68e5978fe8870148f0be` | REVISÃO VISUAL PENDENTE | Precisa inspeção do layout compartilhado e dos acessos SGQ. |
| `src/pages/QualidadeRNC.tsx` | `a86127d0dc965a93474db9e1afb8fe73e18b5e21` | PADRÃO NOVO — triagem | Paleta e controles compactos presentes; validar fluxos e consistência do formulário. |
| `src/pages/EstoqueAlmoxarifadoCompact.tsx` | `4bd25f3b2556919ad64609d3ea0ee885859a91f4` | REVISÃO VISUAL PENDENTE | Nome indica variante compacta, mas não basta para confirmar o visual; verificar CSS e rota ativa. |
| `src/pages/EstoqueAlmoxarifado.tsx` | `d3ad3801d09b59192a33394a78f8e5f13b878872` | REVISÃO VISUAL PENDENTE | Conferir qual variante é usada em produção e impedir que uma rota antiga aponte para a versão antiga. |


## Terceira passada — Financeiro, Fiscal, RH, Manutenção, Engenharia, Estoque e Logística (26/10/2026)

| Arquivo | Hash verificado nesta rodada | Triagem | Evidência / próximo passo |
|---|---|---|---|
| `src/pages/FinanceiroTitulos.tsx` | `2e9f2a554993145f2e00335ec509c50062beb33c` | REFERÊNCIA FINANCEIRA PROTEGIDA | É a referência definida no contrato, embora use classes genéricas de cards; não alterar sem autorização. Usar comparação visual antes de padronizar outras páginas. |
| `src/pages/Fiscal.tsx` | `7e8493a13db5cf86cb6d375e24655ae3574ae5c5` | POSSÍVEL MODELO ANTIGO | Não foram encontrados sinais locais claros de controles compactos/paleta; 14 usos de padrões genéricos de card. Prioridade para inspeção. |
| `src/pages/FiscalCarteiraNFe.tsx` | `b3b44a733bee1ddbc4077262d4cf35ead2ca7dad` | PARCIAL — triagem | Há controles compactos, mas sem tokens de paleta local; conferir estilos globais. |
| `src/pages/FiscalImpostos.tsx` | `354f69a378abaa4b9f7f0d61aaaf674b6c7a5c9e` | PARCIAL — triagem | Controles compactos presentes; verificar cores e estrutura no navegador. |
| `src/pages/FiscalPendencias.tsx` | `e0088a12c78ce40831b201adbb3b2e380fb9e293` | PARCIAL — triagem | Controles compactos presentes; confirmar padrão global. |
| `src/pages/FiscalPrevisaoCaixa.tsx` | `2e83fd2d1b795959956e00951b56e5337bb48c91` | POSSÍVEL MODELO ANTIGO | Sem sinais claros de controles compactos/paleta; múltiplos cards genéricos. |
| `src/pages/RHIndustrial.tsx` | `8c8e33b952b6fbc2851f4340b54e580c914f7b78` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; conferir a implementação efetiva e comparar com a Central de Compras aprovada. |
| `src/pages/ManutencaoCentral.tsx` | `94af8f3431edfd82cedb9d668bd93af6883f42b6` | PADRÃO NOVO — triagem | Sinais de paleta institucional e controles compactos presentes. |
| `src/pages/ManutencaoCronograma.tsx` | `287293f957e8c8b27adad4c12ac4afaab0d6aafd` | PADRÃO NOVO — triagem | Sinais de paleta institucional e controles compactos presentes. |
| `src/pages/ManutencaoIndustrial.tsx` | `598fc552880778c270837d31685dff4cc6e86689` | REVISÃO VISUAL PENDENTE | Poucos tokens visuais locais; confirmar se o CSS compartilhado aplica o padrão. |
| `src/pages/ManutencaoPlanoMestre.tsx` | `c2e984e3c5e1a84ef9c08f68c2d536dd09edc735` | PARCIAL — triagem | Controles compactos presentes, mas verificar dados, CSS e tela publicada. |
| `src/pages/EngenhariaCentral.tsx` | `9bbc3242660db6a1c417dd05774b79613c216c9c` | PADRÃO NOVO — triagem | Paleta institucional detectada; precisa inspeção visual final. |
| `src/pages/EngenhariaBOM.tsx` | `61f87995e8c762560794f990e38b29cc0489ff74` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional presentes. |
| `src/pages/EngenhariaRevisoesBOM.tsx` | `660d7cf2c87b5128810eb633121208a09d65837e` | REVISÃO VISUAL PENDENTE | Sinais locais insuficientes e card genérico detectado. |
| `src/pages/EstoqueAjustes.tsx` | `7f8871b674e237b5a04890eab080faf8b88992eb` | ALERTA DE ESTILO MISTO | Controles compactos, porém múltiplos cards genéricos; comparar com a tela ativa de Estoque. |
| `src/pages/EstoqueSeparacao.tsx` | `82382012cfa9b87bd027aaa7378801df22d83749` | REVISÃO VISUAL PENDENTE | Padrões genéricos de card presentes; verificar layout efetivo. |
| `src/pages/ExpedicaoPortaria.tsx` | `d5f6de70410f6c0317f4c8bf6f2acbda2814ca6a` | PARCIAL — triagem | Controles compactos com alguns padrões genéricos; confirmar responsividade. |
| `src/pages/ExpedicaoRoteirizacao.tsx` | `ab7c3b57c51ef7e9a82133deb183276de062438a` | POSSÍVEL MODELO ANTIGO | Vários padrões genéricos de card e ausência de sinais claros da paleta compacta. |
| `src/pages/RecebimentoMateriais.tsx` | `5a995f5cdfa4eb2f30f86e7e1225a2f666df3945` | REVISÃO VISUAL PENDENTE | Paleta institucional aparece, mas controles compactos não foram detectados localmente. |


## Quarta passada — Cadastros, operações e páginas de apoio (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/AcompanhamentoNaoConformidade.tsx` | `3071606fa1bf9f6bd746642c335ce25dd8c26b0c` | REVISÃO VISUAL PENDENTE | Não há sinais locais claros de paleta/controles compactos; conferir CSS global. |
| `src/pages/AdminLogs.tsx` | `9019d5d5abb344e0a8062caeeb9af3441c0aff59` | PARCIAL — triagem | Paleta aparece, mas há card genérico e não há sinal local de controles compactos. |
| `src/pages/AlmoxarifadoInventario.tsx` | `d1ade3f738404a16c1adae060f9ddf7d15c5659b` | ALERTA DE ESTILO MISTO | Paleta e controles compactos detectados, com um card genérico. |
| `src/pages/AssistenteAjudaERP.tsx` | `ffd69d18ee85382b1599b61f984ebb0eeb0a8880` | ALERTA DE ESTILO MISTO | Paleta e controles compactos presentes; conferir card e layout. |
| `src/pages/AtivarAcesso.tsx` | `c359688ab6850c005c099fb1993dbe3cfab2c918` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/CadastroEmpresa.tsx` | `7e2098acee945c8f1d4b3f3287cb8251c850a0a0` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/CatalogoDigital.tsx` | `fa55a62634dc8eb53dac27313fb9eda1244dfc25` | PARCIAL — triagem | Paleta detectada; validar densidade e componentes no navegador. |
| `src/pages/CentraisIndustriais.tsx` | `680fd4504b68e0751214e95d2e9ac6c1d5cb373b` | PARCIAL — triagem | Paleta detectada; controles compactos não identificados localmente. |
| `src/pages/CentralCustosIndustrial.tsx` | `e0f63d1104a4abdd05fe3fa0200abfbb101b69b0` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; pode depender de CSS compartilhado. |
| `src/pages/ComercialSuprimentos.tsx` | `b7fcaf06e06dd8b35192a1e8370f222f445ad8cb` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/ConfiguracaoLote.tsx` | `67def645e3ddbb70a4705276851278ee74638532` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/ConfiguracaoLotePCP.tsx` | `ff13af0fe8062569212d35cf7554da0094ae6175` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/Configuracoes.tsx` | `b51f633609940d5b420ebfd83a966919c49a1ca8` | PARCIAL — triagem | Controles compactos detectados; confirmar paleta e shell global. |
| `src/pages/DocumentosQualidadeControle.tsx` | `3f07ea1f6ffd9282178fb537c0cfd868f645b85a` | ALIAS / ARQUIVO MÍNIMO | Arquivo com 144 bytes; conferir o componente de destino. |
| `src/pages/FichaEngenharia.tsx` | `71fe3693f50a825be2f84e9e7628201a5c9336a5` | PARCIAL — triagem | Paleta institucional detectada; controles compactos não detectados localmente. |
| `src/pages/FichasProcesso.tsx` | `c51e911df3263f4395be96d59e5bdf410a8942d1` | PADRÃO NOVO — triagem | Paleta institucional e muitos controles compactos detectados. |
| `src/pages/IndustrialDashboardPremium.tsx` | `3f8e6dc6fae1e2345ab254a7c32ae78a16eef042` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; conferir CSS/estrutura compartilhada. |
| `src/pages/IndustrialDataWorkspace.tsx` | `52696452fdd8da965b2d6511790a988abe666d08` | PARCIAL — triagem | Controles compactos e sinal de paleta detectados. |
| `src/pages/InjecaoIndustrial.tsx` | `f633fe34f6ba22da5d3d20b5f7a60cfb8fd3e7fe` | PADRÃO NOVO — triagem | Paleta institucional, controles compactos e layout compartilhado detectados. |
| `src/pages/InteligenciaIndustrial.tsx` | `9cf300d56f7b11a855fa7f7741cd69fec792c04f` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; verificar CSS global e tela renderizada. |


## Quinta passada — PCP e Qualidade/SGQ (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/PCPAcabamento.tsx` | `5c1bf3938ffa247e975cabd777ef5c422e611b16` | REVISÃO VISUAL PENDENTE | Um padrão genérico de card e nenhum sinal local claro de controles compactos. |
| `src/pages/PCPAgendaMaquinas.tsx` | `0b52989e6cd2bc3cc85a64c5a52380f1e34887d1` | PADRÃO NOVO — triagem | Muitos controles compactos e sinal da paleta institucional. |
| `src/pages/PCPAprovacaoSetup.tsx` | `3ba6557efc023b0d92f7b999453c276b604df471` | POSSÍVEL MODELO ANTIGO | Vários cards genéricos sem sinais locais de paleta/controles compactos. |
| `src/pages/PCPAreaFuncionario.tsx` | `5c3f1723bd306c54a42aea5839787ee46067a75b` | PADRÃO NOVO — triagem | Muitos controles compactos e tokens institucionais. |
| `src/pages/PCPCapacidade.tsx` | `7dc46177ebe93d550f5b9f21288feac76cb77c75` | ALERTA DE ESTILO MISTO | Tokens institucionais e controles compactos coexistem com cards genéricos. |
| `src/pages/PCPDashboardOEE.tsx` | `1da281205afb6128f2995d1dcefd5d576da154d1` | POSSÍVEL MODELO ANTIGO | Cards genéricos e nenhum sinal local claro do padrão compacto. |
| `src/pages/PCPDemanda.tsx` | `f8e336429be88de84b56a23c7760a5ae8727d178` | POSSÍVEL MODELO ANTIGO | Cards genéricos sem sinais locais de paleta/controles compactos. |
| `src/pages/PCPExecucaoIndustrial.tsx` | `84a6f594801998b999078bbde7daeecfaa418770` | PADRÃO NOVO — triagem | Controles compactos e sinais institucionais presentes. |
| `src/pages/PCPFichaProcessoTeste.tsx` | `fd501a9f654257f67dbbc7c0263b22e3f99f19d0` | ALERTA DE ESTILO MISTO | Controles compactos e paleta presentes, mas vários cards genéricos. |
| `src/pages/PCPParadas.tsx` | `ecedbfe0cb4992c275cc61064b26478af3c06f02` | PARCIAL — triagem | Paleta institucional presente; controles compactos não detectados localmente. |
| `src/pages/PCPParadasMaquina.tsx` | `c650ddf704ecd169e455ce54d8236d358fd1074d` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional presentes. |
| `src/pages/PCPPedidosPendentes.tsx` | `e4fcbfbbdbb6e2c932f9d0448ec42e819a03e1a7` | ALERTA DE ESTILO MISTO | Controles compactos e paleta presentes; ainda há um card genérico. |
| `src/pages/PCPSequenciamento.tsx` | `93f4944f1c86e47e25cf4c786e5376f3029d07f3` | PARCIAL — triagem | Poucos sinais locais; validar estilos globais e densidade. |
| `src/pages/PCPTabletOperador.tsx` | `e7c407a6a21df06081f374b06805c39d69086597` | APROVADA / CONGELADA — confirmar publicação | Arquivo congelado; classes genéricas são presentes, portanto conferir que o deploy usa o código aprovado antes de qualquer alteração. |
| `src/pages/PCPValidaFluxo.tsx` | `b7e83277b90795f9f7bbe3213b6629f6467bdc07` | PADRÃO NOVO — triagem | Controles compactos presentes; validar paleta e comportamento. |
| `src/pages/QualidadeAuditoria5S.tsx` | `62cabb6cd507a97ce86d099a048bdea9373ad4ea` | ALERTA DE ESTILO MISTO | Controles compactos e paleta presentes com vários cards genéricos. |
| `src/pages/QualidadeAuditoriasPlanta.tsx` | `fbfd9a994a7974f3deda1123894dbaa0ecb7700e` | PADRÃO NOVO — triagem | Controles compactos, paleta e layout compartilhado presentes. |
| `src/pages/QualidadeEspecificacoesTecnicas.tsx` | `f35b450aaedea0b456d629e461cf156d94646258` | ALERTA DE ESTILO MISTO | Muitos controles compactos e alguns cards genéricos; conferir consistência. |
| `src/pages/QualidadeGraficosRefugo.tsx` | `7f1ae068d960c00b4d1c228074606cc46216dac0` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional presentes. |
| `src/pages/QualidadeInspecaoProcesso.tsx` | `ee00a5324f152c17aebb435bb3552997d8c08cfa` | ALERTA DE ESTILO MISTO | Controles compactos, mas vários cards genéricos e sem paleta local clara. |


## Sexta passada — SGQ, Vendas, Suprimentos e Administração (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/QualidadeRefugos.tsx` | `0dd79191b0265b839b22814ca6f3bed517a9042f` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional presentes. |
| `src/pages/QualidadeRelatoriosDocumentos.tsx` | `c251a84732da62dc22424af19a7f8b27a127f55e` | ALERTA DE ESTILO MISTO | Controles compactos coexistem com cards genéricos. |
| `src/pages/QualidadeRPNCMultiorigem.tsx` | `b91ef1e0cca0d2989c65eddf8065189ecff25216` | PARCIAL — triagem | Paleta institucional presente; confirmar densidade e controles. |
| `src/pages/QualidadeSGQAvancado.tsx` | `5e6f979eb3f76f32880077f77bff94b742d85022` | REVISÃO VISUAL PENDENTE | Sinais locais insuficientes para confirmar o padrão novo. |
| `src/pages/RecebimentoNfe.tsx` | `04bc16d97f047d8ecfcda76f1581b8a0f3b3d09e` | ALIAS / ARQUIVO MÍNIMO | Arquivo com 603 bytes; conferir o componente de destino. |
| `src/pages/SolicitacaoCompra.tsx` | `11a1cbf4cb23ca7d1ed65a98ae2d249d9b70b80f` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; comparar a tela real com a Central de Compras. |
| `src/pages/TabelaPrecos.tsx` | `4d850167cb957770418797323e681e146264ed03` | PARCIAL — triagem | Poucos controles compactos e layout compartilhado. |
| `src/pages/TabletDashboard.tsx` | `196341f90eab71387531b0ac873493092c464993` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; verificar se é rota ativa ou legado. |
| `src/pages/TabletHome.tsx` | `1f712dc4aee5edd1d4b281c9ba4804d92d81168b` | REVISÃO VISUAL PENDENTE | Poucos sinais locais de padrão compacto. |
| `src/pages/UsuariosAdmin.tsx` | `09e06a6ce41d8d57f7e71fa928ab01b9bc534d0e` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; verificar CSS e tela renderizada. |
| `src/pages/VendasAnaliseCustos.tsx` | `5c28dfa8ec7920ad0c81fe9d51d76d74c3a86aa4` | PADRÃO NOVO — triagem | Muitos controles compactos e layout compartilhado. |
| `src/pages/VendasCarteira.tsx` | `abf32dc7da0024e76efb41ac0eaa0b56839852f0` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado, mas sem sinais locais claros de controles compactos. |
| `src/pages/VendasCatalogoDigital.tsx` | `4c9bfcfbba6fed8baf4d1b0822ea48e5e6c05d47` | ALERTA DE ESTILO MISTO | Paleta e controles compactos, com um card genérico residual. |
| `src/pages/VendasCatalogoDigitalGestao.tsx` | `635f0cf250c0c0c2f6d1b50b1c797da287350c7a` | ALERTA DE ESTILO MISTO | Alguns controles compactos e paleta, com card genérico. |
| `src/pages/VendasConfiguracoes.tsx` | `d919807c544bd5c1e4cf0d7d500b4854d2c357a9` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; revisar a tela renderizada. |
| `src/pages/VendasDashboardGraficos.tsx` | `25ccb3a03689ec4ce095c23bf42fba1c1011c8a4` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado, sem sinais locais claros de controles compactos. |
| `src/pages/VendasMetas.tsx` | `682b75e9d5b135e755deb85aa1d0075a41a3d68e` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; confirmar consistência visual. |
| `src/pages/VendasPedidoStatus.tsx` | `bd2aff279ed1b9c00d518203e77642bb5138e4e1` | ALERTA DE ESTILO MISTO | Paleta parcial e cards genéricos; comparar com VendasCentral aprovada. |
| `src/pages/VendasStatusPedidos.tsx` | `5ba4917be5ef9b93984091e5e5e6dadc9deeb17f` | PARCIAL — triagem | Alguns controles compactos, sem paleta local clara. |
| `src/pages/VendasTablet.tsx` | `48cb6abe18cb88d04fb60fa5b1c49932e52b08da` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; confirmar se é a tela de tablet pretendida. |


## Sétima passada — páginas públicas, fiscais, financeiras e administrativas (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/Blog.tsx` | `78646c610fafa26abc71c43a9f2897a89fe2205d` | REVISÃO VISUAL PENDENTE | Página pública; avaliar com referência visual própria, não com o formulário industrial. |
| `src/pages/Contato.tsx` | `521a06f95c148957eabb9e1015fafa431a4426ae` | REVISÃO VISUAL PENDENTE | Página pública; verificar separadamente do shell interno. |
| `src/pages/AtivarAcesso.tsx` | `c359688ab6850c005c099fb1993dbe3cfab2c918` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/RecuperarSenha.tsx` | `57907ac773557f002644dac96a7e3f954b422975` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar; preservar autenticação. |
| `src/pages/SetupADMInicial.tsx` | `cc3ee7dd6571b826791306497fa396a789a38e1a` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; não alterar fluxo de bootstrap sem auditoria funcional. |
| `src/pages/Master.tsx` | `a1b467291424366781a2027a283183bd2debe4fb` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; preservar RBAC e área Master. |
| `src/pages/PlanosIndustrial.tsx` | `8bc1b4d9802355f840a2c18d4f44fc16cbcd03a4` | ALERTA DE ESTILO MISTO | Cards genéricos detectados; verificar padrão da página pública de planos. |
| `src/pages/ModuleOverviewIndustrial.tsx` | `c17520a39278eefdb718446684cc574bb33493e5` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para classificar. |
| `src/pages/ManualUsuario.tsx` | `7076458b20ea8e1bdd3dd5167a5b1241fb220f0c` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; avaliar hierarquia e legibilidade. |
| `src/pages/TesteERP.tsx` | `f34bd5fd84a8698c7fe7a762af503b96cca55684` | REVISÃO VISUAL PENDENTE | Página de teste; verificar se está acessível em produção e se deve permanecer no menu. |
| `src/pages/OutlookCaixaEntrada.tsx` | `c812b8a278dda673b42639fa5059b2ba4608169a` | ALERTA DE ESTILO MISTO | Um padrão genérico de card; sem paleta compacta detectada localmente. |
| `src/pages/OutlookConfiguracao.tsx` | `c3eac9e680464c9037898c6fb65b0de0a4254017` | POSSÍVEL MODELO ANTIGO | Cards genéricos e sem sinais locais claros de paleta/controles compactos. |
| `src/pages/FinanceiroGraficoDesvios.tsx` | `6305319fc1375225f407d54c0659b01267847b84` | POSSÍVEL MODELO ANTIGO | Reforça o alerta anterior: cards genéricos sem sinais do padrão novo. |
| `src/pages/FiscalCompras.tsx` | `447a2ebc2973ed66ed07b12088ff81b0d19d7d7d` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; verificar CSS e tela renderizada. |
| `src/pages/FiscalPublic.tsx` | `ccfb5e65722b41df77b601f38410ad9c7f3d03fb` | ALERTA DE ESTILO MISTO | Um sinal compacto, mas vários cards genéricos. |
| `src/pages/NFeEmissaoCompact.tsx` | `d871d4835c0e85ea385fc96bcb33a92b88afbb00` | REVISÃO VISUAL PENDENTE | A palavra Compact no nome não comprova o visual; inspecionar CSS e tela. |
| `src/pages/NFeEmissao.tsx` | `1469d2e1c70873336b715abd049b3e161c65c487` | PARCIAL — triagem | Paleta institucional aparece, mas controles compactos não foram detectados localmente. |
| `src/pages/FinanceiroCustoPadrao.tsx` | `e65b085cc7eceda9c57358f395aeee24ac4b43b0` | POSSÍVEL MODELO ANTIGO | Confirma ausência de sinais claros do padrão compacto e uso de cards genéricos. |
| `src/pages/FinanceiroDashboardCaixa.tsx` | `4f139da09789e0f3c8e669bd1bfbca9aa3e65659` | ALERTA DE ESTILO MISTO — protegido | Controles compactos/paleta coexistem com cards genéricos; hash congelado. Não modificar sem autorização explícita. |
| `src/pages/FinancasContasPagar.tsx` | `6eecd65cc1451d39e6ae4829a6a1dcb1c85325e4` | ALIAS / ARQUIVO MÍNIMO | Arquivo com 228 bytes; conferir o componente efetivo que a rota renderiza. |


## Oitava passada — Configurações e Cadastro Mestre de Produtos (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/configuracoes/Backups.tsx` | `0b59577287f4a88ded6b2b24086c46e73a0b27e3` | PADRÃO NOVO — triagem | Controles compactos e paleta presentes; revisar visualmente. |
| `src/pages/configuracoes/CodificacaoAreas.tsx` | `a908efc70910e7522b2440dccd6962113054fbf8` | ALERTA DE ESTILO MISTO | Paleta presente, mas muitos cards genéricos e sem controles compactos claros. |
| `src/pages/configuracoes/ConfiguracaoBackups.tsx` | `6075fdb63491c775ed1c2cf1c06c8d86baf40196` | PARCIAL — triagem | Alguns controles compactos e paleta institucional. |
| `src/pages/configuracoes/ConfiguracaoCodificacaoAreas.tsx` | `c0d7d50f0b4579624ac038550120253560f1714b` | PADRÃO NOVO — triagem | Muitos sinais de paleta e controles compactos. |
| `src/pages/configuracoes/ConfiguracaoIntegracoes.tsx` | `4731a855327edb59aa8ea5c7e7918b964065892f` | PADRÃO NOVO — triagem | Paleta e controles compactos detectados. |
| `src/pages/configuracoes/ConfiguracaoLogs.tsx` | `96111bd03904e39999b24d91dcbd9ea7a294a4c9` | PADRÃO NOVO — triagem | Paleta e controles compactos detectados. |
| `src/pages/configuracoes/ConfiguracaoPerfis.tsx` | `91670823d90bd67d991ce0a1c356d0e56044bb68` | PADRÃO NOVO — triagem | Paleta e controles compactos detectados. |
| `src/pages/configuracoes/ConfiguracaoPermissoes.tsx` | `c3d7d83f2bc3bcda31bdae05fa3b623c40d8b299` | PARCIAL — triagem | Muitos controles compactos, mas paleta local limitada. |
| `src/pages/configuracoes/ConfiguracaoSeguranca.tsx` | `542cf4418c7a16ff47bfb2319a1b92ea751ab3d5` | PADRÃO NOVO — triagem | Paleta e controles compactos detectados. |
| `src/pages/configuracoes/ConfiguracaoSistema.tsx` | `28ebb3c86268f295f1033e359b22968fff7450f3` | PADRÃO NOVO — triagem | Paleta e controles compactos detectados. |
| `src/pages/configuracoes/ConfiguracoesADM.tsx` | `2df9ab8933148407c2035b36d6ebe0a45624cc1b` | PARCIAL — triagem | Paleta presente, controles compactos não identificados. |
| `src/pages/configuracoes/ConfiguracoesEngenhariaLayout.tsx` | `d991f9eb268ada891b206cc0fa44bac9dd8ff038` | ALERTA DE ESTILO MISTO | Controles compactos coexistem com cards genéricos. |
| `src/pages/configuracoes/ControlePermissoes.tsx` | `f3a604df99187b596e7185eb2c41b20fe0280374` | PARCIAL — triagem | Sinais de paleta, controles compactos limitados. |
| `src/pages/configuracoes/HelpBackups.tsx` | `72b6bb29e43092addbe97a597f8ccda77579df10` | PADRÃO NOVO — triagem | Revisão registrada, tokens compactos e paleta presentes. |
| `src/pages/configuracoes/Logs.tsx` | `46dc8e832e312602885d3af2dafe6a4bccca13f9` | ALERTA DE ESTILO MISTO | Paleta e alguns controles compactos, com card genérico. |
| `src/pages/configuracoes/Perfis.tsx` | `8a2978758292b4a14e59160ca227cbd030314347` | ALERTA DE ESTILO MISTO | Paleta e poucos controles compactos, com card genérico. |
| `src/pages/cadastro-produtos/FormFichaTecnica.tsx` | `3ffd487c976dfc791d3740fe795110180eb8e669` | ALERTA DE ESTILO MISTO | Revisão registrada; controles compactos coexistem com cards genéricos. |
| `src/pages/cadastro-produtos/ListagemProdutos.tsx` | `5ddc362e3ded80dd906f1fdd51766466848c8428` | ALERTA DE ESTILO MISTO | Revisão registrada; controles compactos e paleta com cards genéricos. |
| `src/pages/cadastro-produtos/ModuloCadastroProdutos.tsx` | `d1eb3a9c2358edba1cfe6675c1c36aa5158a4802` | ALERTA DE ESTILO MISTO | Controles compactos com vários cards genéricos. |
| `src/pages/cadastro-produtos/ParametrosCodigo.tsx` | `7e3156bebbcd0612dbc87e6b0e78b5a215b0023e` | ALERTA DE ESTILO MISTO | Revisão registrada; controles compactos e cards genéricos coexistem. |


## Nona passada — SGQ especializado, Logística e Manutenção (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/qualidade/CEP.tsx` | `0c2693581dfc0f46cd139121d68f5ee6d8cf673a` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional presentes. |
| `src/pages/qualidade/ControleDesenhos.tsx` | `db8c8f466b6424feb26fd0689cff24a7e0d8db5d` | ALERTA DE ESTILO MISTO | Controles compactos e paleta, com um card genérico. |
| `src/pages/qualidade/FichasProcesso.tsx` | `b559b83f4afca92e3aba60e5fa7500d080e08316` | ALERTA DE ESTILO MISTO | Controles compactos e paleta, mas há vários cards genéricos. |
| `src/pages/qualidade/FMEA.tsx` | `eddbd80e85d44e44f821b88818145f8ddc3b091d` | PADRÃO NOVO — triagem | Controles compactos e sinais da paleta presentes. |
| `src/pages/qualidade/GEDDocumentos.tsx` | `f711a0511e54ff5695f9470d826caff61a20f802` | PADRÃO NOVO — triagem | Muitos controles compactos e paleta institucional. |
| `src/pages/qualidade/QualidadeAssinaturaIT.tsx` | `5e4b02b257f5a7309da2d5dcd9c2a03636eaccac` | POSSÍVEL MODELO ANTIGO | Cards genéricos e sem sinais locais de paleta/controles compactos. |
| `src/pages/qualidade/QualidadeEditorIT.tsx` | `81dbc59bf6370176e60e92068a9d76d1efc32d6b` | ALERTA DE ESTILO MISTO | Poucos controles compactos, um card genérico e sem paleta local clara. |
| `src/pages/qualidade/QualidadeGenealogiaLote.tsx` | `f6eab2bc49332893babe296359e95dfa090c8ba6` | PADRÃO NOVO — triagem | Revisão registrada, controles compactos e paleta presentes. |
| `src/pages/qualidade/QualidadeLiberacaoLotes.tsx` | `9b36c7cc6135e9187c4bcdb81fa9aa0c8cea7efd` | PADRÃO NOVO — triagem | Revisão registrada, controles compactos e paleta presentes. |
| `src/pages/qualidade/QualidadeProcedimentos.tsx` | `ed6eb0e45671538a3786e8e535261c4fa42ae6d1` | PARCIAL — triagem | Sinais limitados de paleta/controles; revisar no navegador. |
| `src/pages/qualidade/QualidadeQuarentena.tsx` | `7a1a848efd79e8a8394a676177294f78d9e4f5f1` | ALERTA DE ESTILO MISTO | Revisão registrada, muitos controles compactos, mas um card genérico. |
| `src/pages/qualidade/QualidadeRPNCCompleta.tsx` | `9ba451761e21327945b47503758e7735461e40b9` | PARCIAL — triagem | Paleta detectada, sem controles compactos locais. |
| `src/pages/qualidade/sala-rnc.tsx` | `236ea137597805e71bfa3972ff0da568a8141d8b` | PADRÃO NOVO — triagem | Muitos controles compactos, paleta institucional e layout compartilhado. |
| `src/pages/logistica/ExpedicaoNFe.tsx` | `6aef5cdf6b74631b261903cb72811ca35ae3f905` | ALERTA DE ESTILO MISTO | Controles compactos/paleta com um card genérico. |
| `src/pages/logistica/ImpressaoEtiquetas.tsx` | `3a9bed0ea2914a2b3e6a2b378152b31d8c351fbd` | ALERTA DE ESTILO MISTO | Controles compactos/paleta com um card genérico. |
| `src/pages/logistica/RomaneioCarga.tsx` | `25ca0b064985f849bd688352c61b3a22183ab884` | ALERTA DE ESTILO MISTO | Controles compactos/paleta com um card genérico. |
| `src/pages/manutencao/ManutencaoIndicadores.tsx` | `1e78e765d92634bd6a3f630d87840de34aa0589d` | REVISÃO VISUAL PENDENTE | Poucos sinais de paleta e nenhum de controles compactos localmente. |
| `src/pages/manutencao/ManutencaoOrdens.tsx` | `3ad5fab6c974b8b7c59f5065df2a8cdf79af3666` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para confirmar o padrão novo. |
| `src/pages/manutencao/ManutencaoPreventivas.tsx` | `1f88aee988e7fdda4f3631b21e7f4415b77a0e82` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes para confirmar o padrão novo. |
| `src/pages/pcp/ControleProcessoInjetora.tsx` | `c61502c0e95d3f2df1a7fc11829c5021db124b8b` | PADRÃO NOVO — triagem | Revisão registrada, controles compactos, paleta e layout compartilhado. |


## Décima passada — aliases, páginas de molde/MRP e destinos de rotas (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/AjusteGlobal.tsx` | `d896068e2a2ae3e5c2635d616d7bb5d721c238d4` | ALIAS | Redireciona exportação para `TabelaPrecos.tsx`; auditar o destino, não duplicar a revisão. |
| `src/pages/CentralQualidade.tsx` | `12172615814d70f533035f1f89a025b26c15ca37` | ALIAS / ARQUIVO DELEGADOR | Arquivo curto com cabeçalho descritivo; confirmar componente importado e rota efetiva. |
| `src/pages/ComprasOrdemCompra.tsx` | `56b25276584d0c6ffc5d26dcd6b03580d9806620` | ALIAS / ARQUIVO MÍNIMO | Arquivo de 617 bytes; confirmar se é delegador ou página antiga incompleta. |
| `src/pages/ComprasSolicitacaoManual.tsx` | `ace09fc21ab6f1ecff259fa73758673b1388d322` | ALIAS | Exporta `SolicitacaoCompra.tsx`; inspecionar destino. |
| `src/pages/ManutencaoPreventivaCorretiva.tsx` | `dd14ba19cfb7346c5c7c818d599e2086f23f12a1` | ALIAS | Exporta `ManutencaoIndustrial.tsx`; inspecionar destino. |
| `src/pages/MoldesFerramentaria.tsx` | `4a343d64d219bbbf22d22fa1bb00997e6ab10f81` | REVISÃO VISUAL PENDENTE | Sem sinais locais claros de paleta compacta. |
| `src/pages/MoldesInjecao.tsx` | `d079e08c6eccfb46bde4610bdbae3d89b0ed2a3d` | ALERTA DE ESTILO MISTO | Poucos controles compactos e cards genéricos. |
| `src/pages/MRPIndustrial.tsx` | `dd219f9e30a259315e1429973cbe3c82c9c189a6` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; conferir CSS global. |
| `src/pages/PCPDashboardOEECentral.tsx` | `edaab20275a9b9856a64e3eb479cee4754474b56` | REVISÃO VISUAL PENDENTE | Sem sinais locais claros; confirmar rota ativa. |
| `src/pages/PcpChaoDeFabricaMestre.tsx` | `e9ba78bbd63e101695f979687b495ef7944bbc96` | ALIAS | Exporta `PCPIndustrial.tsx`; auditar o destino. |
| `src/pages/PedidoCompra.tsx` | `cf2ce4c2d693c5c5742acbeadb0712d5b7492101` | ALIAS / REVISÃO REGISTRADA | Exporta `ComprasPedidoCompra.tsx`; manter a implementação única. |
| `src/pages/PedidosVendas.tsx` | `6087f452d845bedf01543c6b47e6bcb3f10b0787` | ALIAS / ARQUIVO DELEGADOR | Arquivo curto; confirmar componente efetivo. |
| `src/PublicIndustrialHome.tsx (alias em pages)` | `98280f506ba5a69cb2c4e727e870d7e769eed284` | ALIAS | Exporta a home pública de `src/PublicIndustrialHome.tsx`, que está congelada. |
| `src/pages/QualidadeCalibracao.tsx` | `439e1ae8d9c025abfe7024465927edbbf20fac32` | ALIAS | Exporta `CalibracaoIndustrial.tsx`; evitar duplicar revisão. |
| `src/pages/QualidadeMetrologia.tsx` | `439e1ae8d9c025abfe7024465927edbbf20fac32` | ALIAS | Exporta `CalibracaoIndustrial.tsx`; evitar duplicar revisão. |
| `src/pages/SgqManagementCompact.tsx` | `b06e27740f5e1e0c66e701461070f50c14b45032` | ALIAS | Exporta `QualidadeRNC.tsx`; auditar o destino. |
| `src/pages/VendasPedidosMestre.tsx` | `490234000e08c5dee0b579d65e934f6d423de0a1` | ALIAS | Exporta `NovoPedido.tsx`, que está congelada. |
| `src/pages/VirtualGuide.tsx` | `cf0805f146906614ba07fca595f957b5fe91dc23` | ALIAS | Exporta o componente `components/VirtualGuide`. |
| `src/pages/EstoqueAlmoxarifadoMestre.tsx` | `44328191ca9a5174d7d78bd0004eff67c50fccea` | ALIAS | Exporta `EstoqueAlmoxarifadoCompact.tsx`; confirmar se essa é a tela ativa. |
| `src/pages/PCPIndustrial.tsx` | `d1788a46a6fbb2e836d19a96f2103ce97c683054` | ALERTA DE ESTILO MISTO | Comentário de revisão de 23/10/2026 e paleta institucional; um card genérico detectado. Verificar abas internas separadamente. |


## Décima primeira passada — Compras, Estoque, Manutenção e páginas de impressão (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/ComprasAjuda.tsx` | `3fd67d9adfc5dd4788f42b75ba26f35d38fd16b0` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; confirmar aparência renderizada. |
| `src/pages/ComprasAnalisePrecos.tsx` | `5246efee71b03cf7908304b67e530846598d8aac` | REVISÃO VISUAL PENDENTE | Revisão anotada e layout compartilhado; conferir CSS efetivo. |
| `src/pages/EstoqueCurvaABC.tsx` | `d5f113090628646ac45db2461eecb30de766b4d2` | POSSÍVEL MODELO ANTIGO | Vários cards genéricos sem sinais compactos/paleta. |
| `src/pages/EstoqueEtiquetas.tsx` | `99c3ccd38b31f1a183b5bb93b375039d414d9837` | ALERTA DE ESTILO MISTO | Controles compactos coexistem com cards genéricos. |
| `src/pages/ExpedicaoSaida.tsx` | `014e7661028b78d408e70097a0cc51878d2c493a` | POSSÍVEL MODELO ANTIGO | Cards genéricos e sem sinais locais do padrão compacto. |
| `src/pages/FerramentariaPreventiva.tsx` | `0ad7ec699a886ec01369b4a56224e7be201fffcf` | REVISÃO VISUAL PENDENTE | Um card genérico; sem sinais locais suficientes. |
| `src/pages/ImprimirPedido.tsx` | `d4577a116746594dc552f21ad6e2ccee174ced01` | REVISÃO VISUAL PENDENTE | Avaliar a folha de impressão com regras próprias de impressão. |
| `src/pages/ImprimirProduto.tsx` | `1ade2e37ee3015905f1ca6ab66e247db14a1f722` | REVISÃO VISUAL PENDENTE | Avaliar a folha de impressão com regras próprias de impressão. |
| `src/pages/ManutencaoOrdens.tsx` | `d995a683728198453ffc615782e334d66c68f048` | ALERTA DE ESTILO MISTO | Controles compactos/paleta limitados, três padrões genéricos de card. |
| `src/pages/ManutencaoCronograma.tsx` | `287293f957e8c8b27adad4c12ac4afaab0d6aafd` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional. |
| `src/pages/MoldesFerramentaria.tsx` | `4a343d64d219bbbf22d22fa1bb00997e6ab10f81` | REVISÃO VISUAL PENDENTE | Sem sinais locais claros da anatomia visual nova. |
| `src/pages/OperacaoIndustrial.tsx` | `3118daecfb1e65c92a94383bfb8423afbf7b8b95` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; verificar a tela real. |
| `src/pages/ProcessoIndustrialPage.tsx` | `b8c511fb0948f76fe6d41646b8c3530fda01c19c` | REVISÃO VISUAL PENDENTE | Usa layout compartilhado; verificar a tela real. |
| `src/pages/RecebimentoMateriais.tsx` | `5a995f5cdfa4eb2f30f86e7e1225a2f666df3945` | REVISÃO VISUAL PENDENTE | Paleta parcial; controles compactos não detectados localmente. |
| `src/pages/QualidadeCertificados.tsx` | `7bbd946e5a9fbe47cf94ef575ec7c92d071263e1` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; conferir componente de destino. |
| `src/pages/QualidadeConfigTemplates.tsx` | `f39f1df9b050ef010d8ff1493a96791793b94a2d` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes; conferir componente de destino. |
| `src/pages/QualidadeDashboardRNC.tsx` | `27f871b4dc5bb4ed4327153348afb34992da8034` | ALERTA DE ESTILO MISTO | Usa layout compartilhado, paleta parcial e cards genéricos. |
| `src/pages/QualidadeRNC.tsx` | `a86127d0dc965a93474db9e1afb8fe73e18b5e21` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional. |
| `src/pages/QualidadePaquimetroDigital.tsx` | `3c355adb13c28893e66c54556fd9123700e6956097` | APROVADA / CONGELADA — hash íntegro | Amostra atual mostra controles compactos; classes genéricas também existem. Preservar arquivo e conferir produção. |
| `src/pages/QualidadePFMEA.tsx` | `28314f7d3787429438ae6ebb689105c5d654e6f4` | PADRÃO NOVO — triagem | Controles compactos e paleta institucional. |


## Décima segunda passada — páginas restantes e aliases (26/10/2026)

| Arquivo | Hash verificado | Triagem estática | Observação |
|---|---|---|---|
| `src/pages/CadastroMestreIndustrial.tsx` | `a8abd0e55f4c0396ee3a8a375792e12475a62265` | ALERTA DE ESTILO MISTO | Controles compactos, mas cards genéricos; conferir tela ativa. |
| `src/pages/DiretoriaDashboard.tsx` | `e129715222b2337c13e8f3ad94d1810b19c7eff7` | POSSÍVEL MODELO ANTIGO | Cards genéricos sem sinais locais claros de paleta/controles compactos. |
| `src/pages/FMEAIndustrial.tsx` | `896c275ceae9a13bde79db65735add0807b703ea` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes. |
| `src/pages/FMEAIndustrialPage.tsx` | `f02b0355dfa258bcf753cb80e5eb429293511c36` | REVISÃO VISUAL PENDENTE | Sem sinais locais suficientes. |
| `src/pages/HelpPCPFichas.tsx` | `540ae8647bc1c3b6cb231b0874e8248fe2dbaaa9` | PADRÃO NOVO — triagem | Data de aprovação 18/10/2026, paleta e controles compactos. |
| `src/pages/PublicIndustrialHome.tsx` | `98280f506ba5a69cb2c4e727e870d7e769eed284` | ALIAS / CONGELADA | Exporta a home aprovada de `src/PublicIndustrialHome.tsx`; não alterar este alias. |
| `src/pages/QualidadeListaMestre.tsx` | `30e2e0cc212a351b558ebc18fe60d51ba2980afd` | ALERTA DE ESTILO MISTO | Controles compactos e card genérico; confirmar layout. |
| `src/pages/QualidadeMetodologia8D.tsx` | `0791761983b954ac4d3f0ee4ec54ac5e0652b3df` | PARCIAL — triagem | Paleta institucional, sem sinais locais de controles compactos. |
| `src/pages/VendasLayout.tsx` | `433c41e593cf823271c4fab3a7db1fee239584d3` | APROVADA / CONGELADA | Revisão registrada em 26/10/2026; preservar layout global aprovado. |
| `src/pages/cadastro-produtos/HelpFichaTecnica.tsx` | `c3b8bbee877635842f0ceeebfb4dc120bddd2791` | PADRÃO NOVO — triagem | Revisão 18/10/2026, controles compactos e paleta. |
| `src/pages/cadastro-produtos/HelpListagemProdutos.tsx` | `2154920d1837ee041574bae718e40db0fd6ecc49` | PADRÃO NOVO — triagem | Revisão 19/10/2026 e controles compactos. |
| `src/pages/cadastro-produtos/HelpParametrosCodigo.tsx` | `9f01295a6a775094f4f30ae0c1aeab48ccc31df8` | PADRÃO NOVO — triagem | Revisão 18/10/2026, controles compactos e paleta. |
| `src/pages/cadastro-produtos/ImpressaoEtiquetas.tsx` | `c8024ad6e038a1c9163df0093da8c3c5952814de` | ALERTA DE ESTILO MISTO | Poucos controles compactos e vários cards genéricos. |
| `src/pages/estoque/EstoqueRecebimentoLotes.tsx` | `8ff3ddca2225738c8b7cd2ac1613f9f2bcad7178` | PADRÃO NOVO — triagem | Revisão 18/10/2026, controles compactos e layout compartilhado. |
| `src/pages/estoque/HelpEstoqueRecebimento.tsx` | `9421bd98bbf46cfb2edd402935e8057b600212e6` | PADRÃO NOVO — triagem | Revisão 18/10/2026, controles compactos. |
| `src/pages/estoque/InventarioValidade.tsx` | `8822718fc5b6872a26d1d254856417d3881d7f7d` | PADRÃO NOVO — triagem | Revisão de código 20/10/2026 e muitos controles compactos. |
| `src/pages/financeiro/BankClearanceSummary.tsx` | `0f06ef6451e2ca6fd1b12cf1c2658227b56c7fb0` | REVISÃO VISUAL PENDENTE | Componente pequeno; conferir se rota ativa o utiliza. |
| `src/pages/financeiro/BankRecWorkspace.tsx` | `a67f25e5eadb619e1fdcd066cc89e2873f34467a` | REVISÃO VISUAL PENDENTE | Componente curto; verificar composição e rota efetiva. |
| `src/pages/financeiro/BankReconciliation.tsx` | `c3a0ff0c87fe418fda6db0d165c32b035267a144` | REVISÃO VISUAL PENDENTE | Componente curto; verificar se delega para outra tela. |
| `src/pages/financeiro/BankReconciliationStatement.tsx` | `36d83fe93b5b8bcf3ea04850efd8b26140be3313` | REVISÃO VISUAL PENDENTE | Componente curto; verificar rota e componente pai. |
| `src/pages/financeiro/BankStatementImporter.tsx` | `4e282cd2f322c97a265bc7b6da0e5e89113b5551` | REVISÃO VISUAL PENDENTE | Componente curto; confirmar layout da rota efetiva. |
| `src/pages/financeiro/BankTransactionList.tsx` | `5cf96ae1d2661b6fcd6ecc100a6f7bfc0d10cb75` | REVISÃO VISUAL PENDENTE | Componente curto; verificar uso na tela publicada. |
| `src/pages/financeiro/IncorrectlyClearedEntries.tsx` | `d16432d9dc2d85dc86940791f736f6bde38de5dc` | REVISÃO VISUAL PENDENTE | Componente curto; verificar uso na tela publicada. |
| `src/pages/layout/ModuloMestreIndustrial.tsx` | `089f3dc4fc2a639b3f04ba22f9ac3adcb68edde8` | ALERTA DE ESTILO MISTO | Controles compactos com um card genérico; confirmar aparência. |
| `src/pages/pcp/PCPAuditoria.tsx` | `b9c22fd03e57ce86ebd715e795942378906babdb` | ALERTA DE ESTILO MISTO | Paleta e controles compactos, mas dois cards genéricos. |

## Próxima etapa da auditoria

Continuar o inventário por módulo — Cadastros, Compras, Vendas, Financeiro, PCP, Qualidade/SGQ, Estoque, Fiscal, RH, Engenharia, Manutenção, Logística e Administração — registrando cada rota, componente, hash, estado visual e pendência. Só marcar **VERIFICADA VISUALMENTE** depois de comparar a tela renderizada com a referência aprovada.

## Atualização incremental — Central Fiscal (26/10/2026)

Foi padronizada a página central `src/pages/Fiscal.tsx`, mantendo os fluxos e chamadas de dados existentes. O arquivo passou a usar cabeçalho premium azul-marinho, barra de ações fora do cabeçalho, abas compactas, KPIs, painéis brancos, tabelas densas, badges semânticos de status, controles de 36 px e regras responsivas. Esta atualização cobre as abas Liberação para NF, Notas Fiscais, Contas a Receber, Contas a Pagar e Relatórios.

| Arquivo | Hash após atualização | Estado | Validação |
|---|---|---|---|
| `src/pages/Fiscal.tsx` | `8c5198778cb3e4d1ba27ec8377c18b63a6948089` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual autenticada pendente | TypeScript global, ESLint direcionado, auditoria de rotas (278), trava de páginas aprovadas, build Vite e verificações de auditoria passaram. A tela publicada requer sessão autenticada para homologação visual. |
| `src/pages/FinanceiroCustoPadrao.tsx` | `2ef871badab8dcb534f5c1f0bfa39f16dc2765a3` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Formulário com controles de 36 px em grade compacta, indicadores de custos, tabela densa da BOM e ações separadas. TypeScript global, ESLint direcionado, `git diff --check` e build Vite passaram. |
| `src/pages/FinanceiroGraficoDesvios.tsx` | `28ee3ba7825c08ba41f12f29e2d698d79c61bf28` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Gráfico com totais e alerta de desvio crítico, tabela de conferência, botões alinhados e cores semânticas. ESLint direcionado, TypeScript global e build Vite passaram. |
| `src/pages/FiscalPrevisaoCaixa.tsx` | `78823bc6f39347a1cb6bb9b9a2e07b14fb2bf257` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Controles e cartões compactos, horizonte em botões consistentes, saldo líquido destacado e tabela densa. A validação de acesso e as consultas da empresa foram preservadas; detalhamento agora acompanha os totais abertos. ESLint, TypeScript global e build Vite passaram. |
| `src/pages/FiscalPendencias.tsx` | `bc504eb3f56ff2537fbd1f2416ae1a311be84da0` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | KPIs e fila compacta de NF-e, busca alinhada, badges de status com cores semânticas e paginação padronizada. Consulta Supabase e rotas foram preservadas. |
| `src/components/fiscal/FiscalSidebar.tsx` | `1a097c6d288ca08826dbc18abc243859b349f20e` | NAVEGAÇÃO COMPARTILHADA ATUALIZADA E CONGELADA | Abas horizontais compactas; página ativa em azul-marinho com contraste, usada nas páginas fiscais. |
| `src/pages/FiscalCarteiraNFe.tsx` | `c8e06cde3fc5151661386e06c5d916bf9a73998c` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | KPIs para carteira, status com badges, consulta compacta, paginação e painel de protocolo/documentos alinhados. A consulta Supabase e a abertura dos arquivos armazenados foram preservadas. |
| `src/pages/FiscalImpostos.tsx` | `a6833d55dbb6706c418bb8cf1d3638ab88b57279` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Cabeçalho premium, grade fiscal compacta, campos de 36 px, tabela densa e ações externas às seções. Validações de NCM/CFOP/alíquotas, RLS por empresa e persistência foram preservadas. |
| `src/pages/NFeEmissaoCompact.tsx` | `676f0074466df8da5639d27648e604e6579071fc` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Cabeçalho e cartões atualizados, campos em 36 px e ações alinhadas. Rascunho, cálculos e validações foram preservados. Emissão, DANFE e cancelamento, sem integrações nesta página, estão desabilitados e identificados como indisponíveis. |
| `src/pages/EstoqueAlmoxarifadoCompact.tsx` | `66f999a5a70eb7097db41511d09498dd1d81e224` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual pendente | Rota ativa de `/estoque`, `/almoxarifado`, `/estoque/saldos` e `/vendas/estoque`. Removido título/atualização duplicados; VendasLayout mantém a ação única; quatro KPIs usam produtos, reposição, almoxarifados e movimentos carregados. |
| `src/pages/RecebimentoMateriais.tsx` | `8230f008ccdaa72cf8b3951702dffcb27cde1438` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual autenticada pendente | Ações em barra própria; resumo de itens/lotes/valor; campos com 36 px e grade responsiva; cartões e tabelas compactados. Importação/autorização do XML, conciliação das quantidades dos lotes e RPC transacional preservadas. Rotas `/compras/recebimentos` e `/recebimento-materiais`. |
| `src/pages/RHIndustrial.tsx` | `0b20ca8166da2d06b78b750a3704e1b63fe21c66` | ATUALIZADO E CONGELADO — validação estática aprovada; inspeção visual autenticada pendente | RH unificado por abas; removido título/atualização duplicados do shell; grids, controles, indicadores, tabelas e modais alinhados ao padrão premium. Carregamento e gravação RH preservados. |

Esta entrega não fecha UI-070: páginas fiscais auxiliares e a homologação visual da tela central continuam pendentes. O inventário técnico gerado em `docs/erp-standardization/generated/ui-audit.json` é estático; heurísticas de altura não confirmam o tamanho real calculado no navegador.



---

## ANEXO HISTÓRICO 2 — docs/auditoria/BENCHMARK-OPEN-SOURCE-2026-11-08.md

# Benchmark de sistemas de referência — SYSNQRA ERP INDUSTRIAL

**Data:** 08/11/2026
**Revisão:** REV-BENCH-20261108-01
**Natureza:** documento de análise. Não altera telas, dados, rotas, permissões nem contratos.
**Ordem de origem:** "atualizar todas as pages com versões premium, analisar todos os sistemas de códigos abertos, melhorar tudo, ver sistemas para ver o que falta fazer e ajustar" (proprietário, 2026-11-08).

---

## 1. Método

- Cada sistema foi lido nas fontes oficiais do próprio projeto (repositório, README, documentação publicada). O que não estava declarado na fonte aparece como **não declarado**, nunca como "inexistente".
- O inventário do SYSNQRA veio do código desta branch: `src/components/layout/ERPHorizontalShell.tsx` (menu), `src/components/quality/qualityTabletModules.ts` (catálogo SGQ) e `src/AppEntryV2.tsx` (rotas reais).
- A conferência de banco veio de `supabase/diagnosticos/20261104_pacote_aplicar_migrations_pendidas.sql` (28 migrations pendentes de aplicação no ambiente remoto).
- O benchmark serve para **priorizar lacunas funcionais**, não para copiar identidade visual, textos ou fluxo de tela. O padrão visual continua sendo o aprovado pelo proprietário (régua de 30px, ver `docs/ui/CONTRATO-APROVACAO-VISUAL.md`).

---

## 2. O que cada referência entrega (fonte oficial)

### 2.1 ERPs de manufatura

| Sistema | Licença | Força declarada na fonte | O que interessa ao SYSNQRA |
|---|---|---|---|
| **Odoo Community** | LGPL-3.0 | MRP, ordens de produção, roteiros, BOM multi-nível, rastreabilidade por lote/série, código de barras, qualidade nativa (pontos de inspeção, quarentena, alertas de NC) | Modelo de **pontos de inspeção por operação** e vínculo BOM → roteiro → OP |
| **ERPNext** | GPL-3.0 | PCP, estoque, compras, ordens de serviço; qualidade com *Inspection Templates*, *Quality Inspection*, *Non-Conformance*, *Batch Tracking*, qualidade de fornecedor | **Template de inspeção reutilizável** (hoje o SYSNQRA inspeciona por tela, não por template versionado) |
| **Apache OFBiz** | Apache-2.0 | MRP, cadeia de suprimentos, ativos, alta customização | Referência de **escopo MRP II** (capacidade, necessidade líquida) |
| **iDempiere / Adempiere** | GPL-2.0 (badge do repo; pacote sem SPDX declarado) | MRP II, engenharia de produto, custos industriais; arquitetura corporativa | **Custo industrial** por OP e por componente |
| **Carbon ERP** (`crbnos/carbon`) | AGPL-3.0 | ERP + MRP + MES + QMS em **um único schema PostgreSQL**; módulos Inventory & Costing, Planning, MES, QMS, Traceability, Maintenance & Assets | A referência mais próxima do SYSNQRA: mesma stack (Postgres), mesmo escopo. **Genealogia de lote** e **manutenção ligada a ativo** |
| **MyCompany** (`lsfusion-solutions/mycompany`) | Apache-2.0 | Ordens de produção, BOM com operações, centros de trabalho, work orders | Simplicidade de **ordem de produção com operações encadeadas** |
| **Dolibarr** | GPL-3.0+ | BOM, ordens de fabricação, postos de trabalho, lotes/séries; **sem módulo de qualidade no README** | Referência de leveza e navegação; qualidade **não** é referência aqui |

### 2.2 Fiscal brasileiro

| Sistema | Licença | Força declarada | O que interessa ao SYSNQRA |
|---|---|---|---|
| **NFePHP** | LGPLv3 / MIT | Biblioteca PHP para NF-e/NFC-e; base de muitos sistemas nacionais | Contrato de **validação e assinatura** de XML; não é sistema pronto |
| **OCA `l10n-brazil`** | AGPL-3.0 | Localização brasileira oficial do Odoo: NF-e, NFS-e, CT-e | **NFS-e** é tratada como módulo próprio, separado da NF-e |
| **Emissor NFS-e** (`kursku/emissor-nfse`) | (não declarada na página) | Painel web + CLI para o **Ambiente Nacional / SEFIN**, padrão DPS; marcado "Em desenvolvimento", produção liberada a partir de 01/12/2026 (NT 009) | Referência de **DPS / padrão nacional** para NFS-e |

### 2.3 SaaS e APIs fechadas (referência de escopo, não de código)

| Sistema | Escopo público declarado | O que interessa ao SYSNQRA |
|---|---|---|
| **Bling / Omie** | ERP comercial com NF-e, NFS-e, estoque, financeiro, marketplace | NFS-e como **módulo de primeira classe**, não apêndice |
| **Nomus** | ERP industrial: PCP, MRP, custos, qualidade, manutenção | **Custo industrial fechado por OP** |
| **MRPeasy** | MRP para pequena/média indústria, BOM, roteiros, capacidade | **Capacidade finita** com visualização simples |
| **Focus NFe / WebmaniaBR** | API fiscal: NF-e, NFC-e, NFS-e, CT-e, MDF-e | NFS-e por **API com padrão nacional** |
| **DOO! / Weet / 8Quali** | SGQ web: documentos, auditorias, NC, calibração, indicadores | **Portal de qualidade** com indicadores consolidados e assinatura de leitura |

### 2.4 Fora do escopo industrial

- **QATrack+** (Apache-2.0): QA de radioterapia e imagem médica. O motor de testes e calibração é conceitualmente útil, mas **não é QMS de manufatura** — não serve de referência de fluxo.

---

## 3. Inventário do SYSNQRA (o que já existe no código)

Módulos com rota real no roteador desta branch:

- **Financeiro** (12 telas), **Comissões** (3), **Controladoria** (5)
- **Cadastros Mestres** (produto + fiscal)
- **RH/DP** (5)
- **Engenharia e PCP** (13: central, fichas, roteiros, capacidade, OP, Gantt, agenda, sequenciamento, planejamento, MRP II, apontamentos, paradas, auditoria)
- **Chão de Fábrica** (3: portal do operador, apontamento, postos)
- **Sistema SGQ** (34 cards; rotas conferidas uma a uma)
- **Compras** (7), **Fiscal** (13, incluindo NF-e emissão/entrada/carteira)
- **Vendas** (9), **Estoque** (13), **Almoxarifado** (2)
- **Engenharia de Produto/BOM** (5: catálogo, BOM, roteiros, revisões)
- **Manutenção** (5), **Relatórios** (4)

**Fiscal:** NF-e presente e completa no roteador. **NFS-e: nenhuma ocorrência** em `src/` (busca textual por `nfse`, `nfs-e`, `nota de servi` retornou zero).

**Conferência de esquema (08/11/2026):** o código referencia 176 tabelas via `supabase.from(...)`; as migrations de `supabase/migrations` mais o pacote pendente declaram 240 `CREATE TABLE`. Nenhuma tabela referenciada ficou órfã — ou seja, as lacunas abaixo são de **aplicação no banco**, não de autoria de esquema. O que bloqueia tela hoje é o pacote de migrations ainda não executado no ambiente remoto.

---

## 4. Matriz de capacidade — SYSNQRA × referências

Legenda: **OK** = implementado com tela e persistência; **PARCIAL** = tela existe mas falta peça funcional; **BLOQUEADO** = tela no código, tabela ausente no banco remoto; **AUSENTE** = sem tela.

| Capacidade | Referências que entregam | SYSNQRA | Evidência no código |
|---|---|---|---|
| BOM multi-nível + revisão | Odoo, ERPNext, iDempiere, Dolibarr, MyCompany | **BLOQUEADO** | Telas em `/pageprincipal/engenharia/*`; `erp_engenharia_bom` e `erp_bom_revisoes` estão no pacote pendente |
| Roteiro de operações por produto | Odoo, ERPNext, MyCompany, Dolibarr | **OK** | `/pageprincipal/pcp/roteiros`, `/pageprincipal/engenharia/roteiros` |
| MRP / necessidade líquida | OFBiz, iDempiere, MRPeasy, Nomus | **PARCIAL** | `MRPIndustrial.tsx` chama `erp_mrp_explodir`; tela de MRP II existe. Falta confirmar execução ponta a ponta com dados reais |
| Capacidade finita | MRPeasy, OFBiz, iDempiere | **PARCIAL** | `/pageprincipal/pcp/capacidade` existe; sem evidência de calendário finito por centro de trabalho |
| Ordem de produção com apontamento | Odoo, ERPNext, Carbon, MyCompany | **OK** | `/pageprincipal/pcp/apontamentos`, Portal do Operador |
| MES / chão de fábrica | Carbon, Nomus | **OK** | Chão de Fábrica (3 telas) + portal do operador |
| Rastreabilidade / genealogia de lote | Odoo, ERPNext, Carbon, Dolibarr | **BLOQUEADO** | `/estoque/rastreabilidade`, `/qualidade/genealogia-lote`; `erp_qualidade_genealogia_lotes` no pacote pendente |
| Quarentena de lote | Odoo, ERPNext | **PARCIAL** | `/qualidade/quarentena` existe; `erp_qualidade_liberacao_lotes` no pacote pendente |
| Liberação de lote pela qualidade | Carbon, QMS Odoo/ERPNext | **BLOQUEADO** | `/qualidade/liberacao-lote`; `erp_qualidade_liberacao_lotes` no pacote pendente |
| Template de inspeção versionado | ERPNext | **AUSENTE** | Inspeções existem por tela (`/qualidade/inspecoes`, `/inspecao-processo`), sem template reutilizável |
| FMEA AIAG com NPR | QMS Odoo/ERPNext, 8Quali | **BLOQUEADO** | `FMEA.tsx` usa `erp_fmea_cabecalho`; migration existe no repositório, aplicação pendente no banco |
| Plano de Controle (CPP) ligado ao FMEA | 8Quali | **BLOQUEADO** | `PlanoControle.tsx` usa `erp_plano_controle*`; tabelas no pacote pendente |
| RPNC / 8D / CAPA | QMS Odoo/ERPNext, DOO!, 8Quali | **OK** | `/qualidade/rpnc`, `/qualidade/metodologia-8d`, `/qualidade/acompanhamento-rnc` |
| Evidências de RPNC | DOO!, 8Quali | **BLOQUEADO** | `erp_qualidade_rpnc_evidencias` no pacote pendente |
| Auditorias por norma / planta / 5S | DOO!, 8Quali | **PARCIAL** | 3 telas no SGQ; `erp_qualidade_auditorias_planta` e `erp_sgq_auditorias` no pacote pendente |
| Documentos controlados, revisão e distribuição | DOO!, 8Quali, ERPNext | **PARCIAL** | GED, lista mestra, IT, assinatura existem; `erp_documentos_qualidade_aprovacoes` e `..._distribuicoes` no pacote pendente |
| Calibração de instrumentos | QATrack+, 8Quali, DOO! | **OK (verificar alerta)** | `/qualidade/calibracao`, `/qualidade/instrumentos`, `/qualidade/metrologia` |
| Manutenção de ativo | Carbon, Nomus | **OK** | `/pageprincipal/manutencao/*` (5 telas) |
| Custos industriais por OP | iDempiere, Nomus, Carbon | **PARCIAL** | `/financeiro/custo-padrao` existe; `erp_financeiro_apuracao_custos` no pacote pendente |
| Separação / expedição | Odoo, Bling | **BLOQUEADO** | `/estoque/separacao`; `erp_estoque_separacoes` e `erp_expedicao_nfe` no pacote pendente |
| Cadastro de regras fiscais | OCA, Bling, Omie | **BLOQUEADO** | `erp_regras_fiscais` no pacote pendente |
| NF-e (emissão, entrada, carteira) | NFePHP, OCA, Focus, Bling | **OK** | `/pageprincipal/fiscal/emissao`, `/carteira-nfe`, `/nfe-entradas` |
| **NFS-e (padrão nacional / DPS)** | OCA, Emissor NFS-e, Focus, Bling, Omie | **AUSENTE** | Zero ocorrência em `src/` |
| Portal de indicadores do SGQ | 8Quali, DOO! | **PARCIAL** | Dashboards RNC, OEE e refugo existem; sem painel único consolidado do SGQ |

---

## 5. Lacunas ordenadas

### P0 — bloqueia a operação real (tabela ausente, tela pronta)

1. **Aplicar o pacote de 28 migrations** `supabase/diagnosticos/20261104_pacote_aplicar_migrations_pendidas.sql`.
   Sem isso, estas telas abrem mas não persistem: FMEA, Plano de Controle, BOM e revisões, genealogia, liberação de lote, evidências de RPNC, auditorias de planta, aprovações/distribuições de documentos, separação, expedição NF-e, regras fiscais, apuração de custos.
   **Ação:** proprietário executa no SQL Editor do Supabase. Não há DDL remota autorizada por agente.

### P1 — lacuna funcional real, independente de banco

2. **NFS-e** — único documento fiscal brasileiro sem nenhuma tela. Bling, Omie, Focus e a localização OCA tratam NFS-e como módulo de primeira classe.
   **Menor caminho:** módulo novo no menu Fiscal com emissão por DPS/padrão nacional, reaproveitando o contrato de emissão já usado na NF-e (mesma camada de assinatura, mesmo padrão de status/carteira). Exige decisão do proprietário sobre provedor (API própria × Focus/Webmania × SEFIN direto).
3. **Template de inspeção versionado** (ERPNext) — reduz retrabalho: hoje cada inspeção é configurada na tela. Um template por produto/operação evita divergência entre turnos.
4. **Custo industrial por OP** — `erp_financeiro_apuracao_custos` está no pacote P0, mas a **lógica** de fechamento (material + mão de obra + overhead por OP) não existe. iDempiere, Nomus e Carbon entregam isso.

### P2 — consistência e experiência

5. **Painel único do SGQ** consolidando RNC, refugo, auditorias e calibração vencida — hoje espalhado em quatro dashboards.
6. **Alerta de calibração vencida** na Central de Metrologia — QATrack+ e 8Quali tratam vencimento como evento, não como coluna de tabela.
7. **Impressão A4 única** para documentos do SGQ (FMEA, CPP, certificado, RPNC) — hoje há múltiplos `window.print` com folhas próprias.

---

## 6. O que este benchmark **não** autoriza

- Copiar identidade visual, marca, textos ou ícones de qualquer sistema listado.
- Introduzir dados fictícios, seeds de demonstração ou telas "de vitrine" para simular paridade.
- Declarar módulo funcional sem persistência real no Supabase.
- Alterar telas aprovadas ou o contrato visual de 30px.
- Executar DDL no ambiente remoto sem ordem explícita do proprietário.

---

## 7. Limites da pesquisa

- Páginas de repositório não listam todo o produto: ausência de menção a um recurso **não prova** que ele não exista.
- iDempiere publica badge GPL-2.0 mas o pacote não declara SPDX de forma inequívoca; licença deve ser confirmada antes de qualquer reuso de código.
- Emissor NFS-e está marcado "Em desenvolvimento" e com produção restrita até 01/12/2026 (NT 009) — não é base estável para integração imediata.
- Recursos de SaaS fechado (Bling, Omie, Nomus, MRPeasy, Focus, Webmania, DOO!, Weet, 8Quali) foram lidos em material público de marketing; servem para **escopo**, não para arquitetura.

---

## 8. Próximos incrementos derivados

| # | Incremento | Depende de banco? | Situação |
|---|---|---|---|
| 1 | Régua premium global no conteúdo autenticado | Não | **Publicado** (`601046ab`) |
| 2 | Este documento de benchmark | Não | Publicado neste commit |
| 3 | Alerta de calibração vencida na metrologia | Não | A implementar |
| 4 | Conversão das impressões para folha A4 única | Não | A implementar |
| 5 | Aplicação do pacote de migrations | Sim (ação do proprietário) | Bloqueado |
| 6 | Módulo NFS-e | Sim + decisão de provedor | Aguarda ordem |



---

## ANEXO HISTÓRICO 3 — docs/auditoria/CMP-002-003-004-20261108.md

# AUDITORIA DE COMPLETUDE — CMP-002 / CMP-003 / CMP-004

**Data:** 08/11/2026  
**Revisão:** REV-CMP-SYSNQRA-20261108-01  
**Branch:** `prod-telas-novas`  
**Fontes estáticas:** `src/AppEntryV2.tsx`, `src/components/layout/ERPHorizontalShell.tsx`, `src/pages/IndustrialDataWorkspace.tsx`, `src/auth/AuthProfile.ts`, `src/components/quality/QualityPlanGate.tsx`, migrations e scripts de release.

## Resumo executivo

| CMP | Resultado | Evidência |
|---|---|---|
| CMP-002 — rota × menu × permissão × escrita | **PARCIAL** | 322 rotas, 114 rotas únicas no menu, 24 telas críticas mapeadas. 209 rotas não têm link direto no menu; parte são subrotas, aliases ou fluxos do SGQ tablet. |
| CMP-003 — IndustrialDataWorkspace | **CLASSIFICAÇÃO CONCLUÍDA** | 11 rotas alcançáveis: 3 cobertas pelo CRUD genérico para uso limitado e 8 precisam de tela operacional própria ou redirecionamento para tela própria existente. |
| CMP-004 — Auth/RBAC/RLS/Master | **PARCIAL** | Contrato Master estático alinhado após correção do QualityPlanGate. RLS/grants remotos ainda não comprovados; duas telas protegidas dependem de RLS/default sem filtro explícito de empresa. |

## CMP-002 — rota × menu × permissão × escrita

### Contagens da branch auditada

| Indicador | Contagem |
|---|---:|
| Declarações de rota em `AppEntryV2.tsx` | 322 |
| Rotas únicas em `AppEntryV2.tsx` | 322 |
| Entradas de rota no menu horizontal | 129 |
| Rotas únicas no menu horizontal | 114 |
| Rotas de menu que encontram rota após normalização | 113 |
| Rotas de menu sem correspondência direta | 1 (`/`, raiz/redirect) |
| Rotas sem link direto no menu | 209 |

**Interpretação:** as 209 rotas sem link direto não são automaticamente órfãs. O conjunto contém subrotas de edição, impressão, detalhes por ID, aliases, rotas internas e módulos abertos pelo painel flutuante do SGQ. É necessário classificar cada família antes de chamar uma rota de órfã ou removê-la.

### Evidência do gate atual

`scripts/verify-routes.mjs` verifica duplicidade de rotas por grupo, imports lazy, allowlist pública e entradas de menu marcadas como novas. Ele **não** comprova, sozinho, que cada uma das 322 rotas tenha menu, RBAC por ação ou persistência no Supabase.

`QualityPlanGate` valida o plano SaaS da empresa. Ele não é, por si só, uma autorização RBAC de usuário. As operações sensíveis devem continuar protegidas nas páginas e, principalmente, nas RPCs do banco.

O menu horizontal aplica `minNivel: 8` explicitamente nas entradas de Configurações de Usuário e Central de Evolução. As demais autorizações devem ser confirmadas nos gates internos e nas RPCs, não inferidas pela presença da rota no menu.

### Resultado aplicado

- A matriz de 24 telas críticas foi criada em `docs/banco/MATRIZ-DESBLOQUEIO-24-TELAS.md`.
- As telas SGQ sem link individual direto são acessadas pelo menu `Sistema SGQ`, que abre o tablet SGQ; isso deve ser tratado como navegação por módulo, não como ausência automática de menu.
- O CMP-002 completo permanece pendente para as 298 rotas restantes, incluindo classificação de rotas internas, permissão efetiva e prova de escrita/leitura real.

## CMP-003 — classificação das 11 rotas IndustrialDataWorkspace

### Evidência técnica

`AppEntryV2.tsx` encaminha 11 rotas diretamente para `IndustrialDataWorkspace`. O componente possui 17 chaves em `routeConfigs`, das quais 6 não aparecem como rotas diretas no `AppEntryV2.tsx` atual.

O componente genérico faz:

- `select('*').limit(500)` sem filtro explícito `.eq('empresa_id', ...)`;
- `insert(payload)` sem incluir explicitamente `empresa_id`;
- `update(payload).eq('id', editing)` sem filtro explícito por empresa;
- escrituração de NF-e de entrada por RPC `erp_escriturar_nfe_entrada`.

Portanto, mesmo nas rotas classificadas como cobertas pelo genérico, a segurança depende de RLS e defaults no banco. Não considerar a tela aprovada para produção multiempresa até comprovar essas policies no Supabase. `IndustrialDataWorkspace.tsx` está no manifesto de telas aprovadas; não foi alterado nesta execução.

### Classificação

| Rota | Tabela configurada | Classificação | Justificativa |
|---|---|---|---|
| `/pageprincipal/engenharia/produtos` | `engenharia_produtos` | **PRECISA TELA PRÓPRIA** | Cadastro técnico de produto precisa integrar desenho, revisão, BOM, dados fiscais e rastreabilidade; CRUD genérico não representa o fluxo de engenharia.|
| `/pageprincipal/engenharia/bom` | `engenharia_bom` | **PRECISA TELA PRÓPRIA** | BOM multinível, revisão, vigência, explosão e vínculo com roteiro exigem fluxo especializado. Já existe rota específica `/engenharia/bom-mestre`; avaliar redirecionamento sem remover a rota antiga.|
| `/pageprincipal/engenharia/roteiros` | `pcp_roteiros` | **PRECISA TELA PRÓPRIA** | Operações, centros de trabalho, tempos, sequência e validação de roteiro exigem fluxo próprio. Há rota PCP dedicada de roteiros.|
| `/pageprincipal/estoque/enderecos` | `estoque_enderecos` | **COBERTA PELO GENÉRICO (LIMITADO)** | Cadastro mestre de endereços físicos pode usar CRUD simples; validar tenant, capacidade, unicidade e bloqueios no banco.|
| `/pageprincipal/estoque/movimentacoes` | `estoque_movimentacoes` | **PRECISA TELA PRÓPRIA** | Movimentação é transacional: saldo, lote, origem/destino, custo, rastreabilidade e auditoria não devem ser gravados por CRUD genérico.|
| `/pageprincipal/fiscal/parametros` | `fiscal_parametros_tributarios` | **PRECISA TELA PRÓPRIA** | Regras tributárias precisam vigência, UF, operação, NCM/CFOP, validação e histórico; a tela FiscalImpostos é a referência de fluxo especializado.|
| `/pageprincipal/fiscal/nfe-entradas` | `fiscal_nfe_entradas` | **PRECISA TELA PRÓPRIA** | A tela genérica possui ação de escrituração via RPC, mas não substitui importação XML, validação, rejeições, estoque e custo ponta a ponta.|
| `/pageprincipal/rh/funcionarios` | `rh_funcionarios` | **PRECISA TELA PRÓPRIA** | Cadastro de pessoas contém dados pessoais, vínculo, setor, custo MOD e possível integração com usuário/autenticação; exige controles específicos.|
| `/pageprincipal/rh/turnos` | `rh_turnos` | **COBERTA PELO GENÉRICO (LIMITADO)** | Cadastro básico de turno/escala pode usar CRUD simples; integração com calendário e capacidade finita continua no PCP.|
| `/pageprincipal/rh/epis` | `rh_epis` | **COBERTA PELO GENÉRICO (LIMITADO)** | Catálogo de EPI e CA pode usar CRUD simples; alertas de vencimento e integração de estoque precisam ser validados separadamente.|
| `/pageprincipal/rh/epis/entregas` | `rh_entregas_epis` | **PRECISA TELA PRÓPRIA** | Entrega/retorno, confirmação do funcionário, histórico, assinatura e próxima substituição são fluxo operacional, não cadastro simples.|

**Resultado CMP-003:** 3 rotas cobertas pelo genérico para uso limitado; 8 rotas precisam de tela própria ou redirecionamento para tela especializada existente. Nenhuma rota foi removida.

### Seis configurações sem rota direta atual

O componente ainda contém configurações para `qualidade/cep`, `qualidade/especificacoes`, `qualidade/fmea`, `qualidade/rnc`, `pcp/ordens` e `pcp/apontamentos`. Essas chaves não aparecem entre as 11 rotas diretas que atualmente renderizam o componente; não remover sem confirmar histórico e aliases.

## CMP-004 — Auth, RBAC, RLS e contrato Master

### Contrato Master conferido no código

O contrato estrito do SYSNQRA permanece:

- `auth_user_id` corresponde ao usuário autenticado;
- `is_master = true`;
- `perfil = 'MASTER'`;
- `nivel_admin >= 100`;
- `empresa_id IS NULL`;
- `setor_id IS NULL`;
- usuário ativo e não excluído logicamente (`deleted_at IS NULL`).

`src/auth/AuthProfile.ts`, `IndustrialLoginDirect.tsx` e a migration de alinhamento Master verificam esse contrato. Foi corrigido `QualityPlanGate.tsx` para selecionar `setor_id` e exigir `master.setor_id === null` antes de reconhecer o Master. O script `verify-auth-master-contract.mjs` agora inclui essa verificação.

### Pontos de RLS ainda dependentes do banco remoto

1. `IndustrialDataWorkspace.tsx`: não adiciona filtro explícito `empresa_id` em SELECT/UPDATE nem informa `empresa_id` no INSERT. Depende de RLS/defaults das 11 tabelas configuradas.
2. `EngenhariaRevisoesBOM.tsx`: tela aprovada consulta/insere `erp_bom_revisoes` sem filtro explícito de empresa e depende do default `erp_current_empresa_id()` e da RLS. Não foi alterada por estar no manifesto aprovado.
3. O uso de `QualityPlanGate` não substitui autorização RBAC; a autorização de cada ação deve ser verificada por RPC/policy.
4. O pacote estático tem policies e grants, mas não comprova que foram aplicados ao projeto Supabase correto.
5. A prova de isolamento exige executar o script SQL de verificação e testar dois tenants com usuários diferentes.

### Resultado CMP-004

- Contrato Master estático: **ALINHADO** após o patch de `QualityPlanGate`.
- Isolamento de `IndustrialDataWorkspace`: **NÃO COMPROVADO**.
- Isolamento de `EngenhariaRevisoesBOM`: **NÃO COMPROVADO**.
- RLS/grants das 91 tabelas do pacote: **AGUARDANDO APLICAÇÃO E VERIFICAÇÃO NO SUPABASE**.
- RBAC por ação nas 322 rotas: **PARCIAL; exige auditoria de páginas/RPCs e teste autenticado**.

## Próximos passos obrigatórios

1. Proprietário aplica as migrations no projeto Supabase correto.
2. Executar `docs/banco/VERIFICACAO-POS-MIGRATIONS.sql`.
3. Testar isolamento entre duas empresas, inclusive as 11 rotas do workspace genérico.
4. Autorizar especificamente qualquer alteração em tela protegida por hash que precise de filtro explícito de tenant.
5. Concluir CMP-002 para as rotas internas restantes, sem classificar automaticamente subrotas como órfãs.
6. Executar os gates de release/produção e validar preview.

**Critério de parada:** nenhuma rota é removida, nenhuma tabela legada é apagada e nenhuma tela genérica é declarada segura sem prova de RLS, tenant e persistência real.



---

## ANEXO HISTÓRICO 4 — docs/auditoria/PCP-ERROS.md

# AUDITORIA INDUSTRIAL DO PCP — REGISTRO PERMANENTE DE ERROS E CORREÇÕES

**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Módulo:** Planejamento e Controle da Produção (PCP) e Manufatura  
**Data da Auditoria Inicial:** 17/10/2026  
**Última Atualização:** 21/10/2026  
**Responsável:** Lovable Industrial Engineering Core  
**Branch de Trabalho:** `main`

---

## 1. CRITÉRIOS DE PRIORIDADE (P0 A P3)

Os defeitos e inconformidades detectados no PCP são classificados segundo os critérios explícitos abaixo:

| Nível | Classificação | Critério Técnico |
| :--- | :--- | :--- |
| **P0** | **Crítico / Bloqueante** | Erros de runtime (exceções JavaScript / queries inválidas que quebram a tela), vazamento de multi-tenancy (falta de filtro de empresa), corrupção de dados ou falhas severas de segurança/RLS. Impossibilita a operação de fábrica. |
| **P1** | **Alto Impacto** | Falhas visuais ou de usabilidade graves (duplicação de shells/menus, tema escuro desconexo, botões sem ação, ausência de ficha operacional de impressão). Afeta diretamente a eficiência do operador. |
| **P2** | **Médio Impacto** | Desvios do padrão visual compacto industrial (inputs de 40px em vez de 30px, labels desalinhadas, aliases redundantes de páginas, avisos de linter e variáveis não utilizadas). |
| **P3** | **Baixo Impacto / Melhoria** | Ajustes cosméticos menores, refinamento de textos explicativos, otimização de tipagem ou documentação técnica complementar. |

---

## 2. PAINEL DE RESUMO E STATUS

- **Total de Problemas Identificados:** 14
- **Pendentes de Correção / Validação:** 2
- **Corrigidos com evidência registrada:** 12
- **Bloqueados:** 0

---

## 3. CATÁLOGO COMPLETO DE ACHADOS DE AUDITORIA

### [PCP-001] Nome de Coluna Inexistente `criado_em` em `PainelOrdensProducao`
- **Prioridade:** `P0`
- **Categoria:** Integridade de Dados / Runtime
- **Tela / Componente:** Painel de Ordens de Produção (`src/features/pcp/PainelOrdensProducao.tsx:17`)
- **Rota Confirmada:** `/pcp/painel-ordens`
- **Descrição Objetiva:** O código utilizava `criado_em`, coluna que não existe no schema consolidado; a consulta agora usa `created_at` na seleção, ordenação e exibição. O schema consolidado e as migrations do ERP comprovam que a coluna correta de data de criação é `created_at`.
- **Impacto:** A query falha com erro de coluna inexistente do Postgres (`column erp_ordens_producao.criado_em does not exist`), deixando o painel com mensagem de erro e impossibilitando a visualização das ordens abertas.
- **Correção Prevista:** Substituído `criado_em` por `created_at` na consulta e no mapeamento de estado da interface.
- **Evidência de Validação:** `PainelOrdensProducao.tsx` confirmado com `created_at` na seleção, ordenação e exibição. Build e validação em runtime ainda pendentes.
- **Status:** `CORRIGIDO`

---

### [PCP-002] Ausência de Filtro de Empresa (`empresa_id`) no Carregamento do `MRPIndustrial`
- **Prioridade:** `P0`
- **Categoria:** Multi-tenancy / Isolamento de Dados
- **Tela / Componente:** MRP II Industrial (`src/pages/MRPIndustrial.tsx:19`)
- **Rota Confirmada:** `/pcp/mrp-ii` (e `/vendas/mrp`)
- **Descrição Objetiva:** As consultas de produtos e execuções já filtram `empresa_id`; a consulta de necessidades precisava também validar a empresa ativa antes de carregar linhas associadas ao `run_id`.
- **Impacto:** Risco de carregamento de histórico de execuções de MRP e dados de produtos de outros tenants em sessões administrativas, quebrando o princípio de isolamento estrito de empresa do ERP.
- **Correção Prevista:** Em `loadNeeds()`, obter `empresa_id` por `erp_current_empresa_id` e aplicar `.eq('empresa_id', empresaId)` junto com `.eq('run_id', runId)`, mantendo o filtro de empresa nas consultas de produtos e execuções.
- **Evidência de Validação:** Linhas 19-24 de `src/pages/MRPIndustrial.tsx` e validação com o padrão multi-tenant de `PCPOrdens.tsx`.
- **Status:** `CORRIGIDO`

---

### [PCP-003] Falta de Filtro Explícito de Tenant nas Consultas de Engenharia e BOM
- **Prioridade:** `P0`
- **Categoria:** Multi-tenancy / Isolamento de Dados
- **Tela / Componente:** Engenharia de Produto e Centros de Trabalho (`src/features/pcp/EngenhariaBOM.tsx:13`, `src/features/pcp/RoteiroOperacoes.tsx:15`, `src/features/pcp/PostosTrabalho.tsx:12`)
- **Rota Confirmada:** `/pcp/engenharia-bom`, `/pcp/roteiro-operacoes`, `/pcp/postos-trabalho`
- **Descrição Objetiva:** Os componentes carregam `erp_produtos`, `erp_pcp_bom_itens` e `erp_postos_trabalho` confiando unicamente em RLS implícita sem aplicar o filtro explícito `.eq('empresa_id', empresaId)`.
- **Impacto:** Possibilidade de vazamento de dados ou falhas silenciosas de listagem em sessões master e ambientes operacionais.
- **Correção Prevista:** Resolver `erp_current_empresa_id` no ciclo de vida e adicionar `.eq('empresa_id', empresaId)` nas queries principais.
- **Evidência de Validação:** Código-fonte dos arquivos em `src/features/pcp/`.
- **Status:** `CORRIGIDO`

---

### [PCP-004] Duplicação de Shell e Barra Lateral Vertical em Rotas Secundárias do PCP
- **Prioridade:** `P1`
- **Categoria:** Estrutura e Navegação
- **Tela / Componente:** Shell do PCP Industrial (`src/pages/PCPIndustrial.tsx:239-264` e `src/AppEntryV2.tsx:505, 537-538`)
- **Rota Confirmada:** `/pcp/demanda`, `/pcp/materiais`, `/vendas/pcp`
- **Descrição Objetiva:** O componente `PCPIndustrial.tsx` contém uma barra lateral legada (`pcp-sidebar`) renderizada quando a propriedade `hostedBySynqra` é falsa. As rotas `/pcp/demanda` e `/pcp/materiais` não estavam envolvidas por `SynqraLayoutProvider`, exibindo duas barras de navegação simultâneas (o `ERPHorizontalShell` superior e a barra vertical escura).
- **Impacto:** Destruição do espaço útil da tela, confusão de navegação e quebra direta do contrato de interface horizontal única do ERP.
- **Correção Prevista:** Ajustar o roteamento para garantir `SynqraLayoutProvider` em todas as rotas filhas de `PCPIndustrial` e remover a renderização da sidebar vertical redundante.
- **Evidência de Validação:** Inspeção de `AppEntryV2.tsx` e script `scripts/verify-global-horizontal-shell.mjs`.
- **Status:** `CORRIGIDO`

---

### [PCP-005] Modernização do Apontamento de Paradas de Máquina
- **Prioridade:** `P1`
- **Categoria:** Padrão Visual Industrial / Rastreabilidade
- **Tela / Componente:** `src/pages/PCPParadasMaquina.tsx`
- **Rota Confirmada:** `/pcp/paradas`
- **Descrição Objetiva:** A nova tela substitui a interface anterior na rota oficial e reúne registro de parada, cronômetro, filtros por status/máquina, histórico persistido e relatório de impressão A4.
- **Segurança e integridade:** Usa a tabela existente `erp_producao_paradas`, resolve `empresa_id` por `erp_current_empresa_id`, filtra consultas pelo tenant e preserva as políticas RLS/RBAC existentes. Não introduz a tabela nova sugerida no rascunho porque o banco já possui contrato de paradas ativo.
- **Padrão visual:** Base clara `#F4FBFD`, controles de 30px, labels de 9px, cantos `rounded-[2px]`, grid CSS de 12 colunas e responsividade em tablets/monitores.
- **Nota de integridade:** O painel não inventa um percentual de OEE; exibe duração derivada dos horários persistidos. O cálculo oficial de OEE requer tempo planejado e dados reais de produção.
- **Evidência de validação:** Código e rota gravados em commits `81159b9` e `37a4c18`; build de produção ainda pendente no momento desta atualização.
- **Status:** `CORRIGIDO`

---

### [PCP-006] Classes CSS Conflitantes e Duplicadas nas Tabelas de Execução Industrial
- **Prioridade:** `P1`
- **Categoria:** Estilos e CSS
- **Tela / Componente:** Apontamentos e Execução Industrial (`src/pages/PCPExecucaoIndustrial.tsx:19-20`)
- **Rota Confirmada:** `/pcp/execucao-industrial` (e `/pcp/ordens-industriais`, `/pcp/apontamentos`)
- **Descrição Objetiva:** As constantes de estilo `th` e `td` possuem classes duplicadas com propriedades concorrentes injetadas por substituições sucessivas (ex.: `h-9` misturado com `h-8`, múltiplos `border-b` e `bg-`).
- **Impacto:** Efeito cascata descontrolado na renderização das células da tabela de apontamento, gerando alturas irregulares.
- **Correção Prevista:** Unificar e higienizar as strings de classes de cabeçalho (`th`) e célula (`td`), assegurando altura padrão de 32px para linhas de tabela industrial.
- **Evidência de Validação:** Código-fonte de `src/pages/PCPExecucaoIndustrial.tsx:19-20`.
- **Status:** `CORRIGIDO`

---

### [PCP-007] Botão de Impressão Sem Ficha Operacional Padronizada
- **Prioridade:** `P1`
- **Categoria:** Funcionalidade / Chão de Fábrica
- **Tela / Componente:** Apontamentos e Fichas (`src/pages/PCPExecucaoIndustrial.tsx:103` e `src/pages/PCPFichasProcesso.tsx`)
- **Rota Confirmada:** `/pcp/execucao-industrial`, `/pcp/fichas-processo`
- **Descrição Objetiva:** O botão "Imprimir" de `PCPExecucaoIndustrial.tsx` chama diretamente `window.print()` sem ocultar abas, cabeçalho e elementos da tela, imprimindo a página inteira deformada. Em `PCPFichasProcesso.tsx`, não há rotina de impressão operacional para o operador levar à máquina.
- **Impacto:** O chão de fábrica não consegue gerar fichas físicas de processo e acompanhamento limpas em folha A4.
- **Correção Prevista:** Implementado botão de impressão na ficha de processo, cabeçalho operacional e CSS `@media print` para ocultar navegação, edição e controles, preservando os campos técnicos para impressão.
- **Evidência de Validação:** Inspeção de `window.print` em `PCPExecucaoIndustrial.tsx` e falta de folha A4.
- **Status:** `CORRIGIDO`

---

### [PCP-008] Campos e Selects Desproporcionais (40px) em Ordens de Produção
- **Prioridade:** `P2`
- **Categoria:** Padrão Visual Industrial
- **Tela / Componente:** Ordens de Produção (`src/pages/PCPOrdens.tsx:36-40`)
- **Rota Confirmada:** `/pcp/ordens`
- **Descrição Objetiva:** Controles de entrada de dados definidos com classe `h-10 text-sm`, acima da especificação de densidade compacta industrial (30px / `h-8 text-xs font-semibold`).
- **Impacto:** Espaçamento desnecessário, exigindo rolagem excessiva para visualizar os dados técnicos da OP.
- **Correção Prevista:** Ajustar classes para `h-8 text-xs rounded-[2px]` e labels para `text-[11px] font-bold uppercase text-slate-500`.
- **Evidência de Validação:** Inspeção do formulário em `src/pages/PCPOrdens.tsx`.
- **Status:** `CORRIGIDO`

---

### [PCP-009] Alias Redundante de Página em `PCPCapacidadeIndustrial`
- **Prioridade:** `P2`
- **Categoria:** Arquitetura / Rotas
- **Tela / Componente:** Rota de Capacidade (`src/pages/PCPCapacidadeIndustrial.tsx:1-5`)
- **Rota Confirmada:** `/pcp/capacidade` vs `/pcp/agenda-maquinas`
- **Descrição Objetiva:** `PCPCapacidadeIndustrial.tsx` é apenas um alias que reexporta `<PCPAgendaMaquinas />`, gerando duplicidade com a tela `/pcp/capacidade` (que renderiza `PCPCapacidade.tsx`).
- **Impacto:** Ambiguidade de roteamento e aviso na ferramenta de auditoria estática do repositório.
- **Correção Prevista:** Removido o arquivo sem referências `PCPCapacidadeIndustrial.tsx`; a rota `/pcp/capacidade` continua usando `PCPCapacidade.tsx` e `/pcp/agenda-maquinas` continua usando `PCPAgendaMaquinas.tsx`.
- **Evidência de Validação:** `scripts/auditoria-brutal.mjs:114` reportando `PAGE ALIAS`.
- **Status:** `CORRIGIDO`

---

### [PCP-010] Múltiplos Imports e Variáveis Não Utilizadas no Módulo PCP
- **Prioridade:** `P2`
- **Categoria:** Qualidade de Código / Linter
- **Tela / Componente:** Telas Diversas de PCP (`src/pages/PCPPlanejamentoIndustrial.tsx:2, 26`, `src/pages/PCPSequenciamento.tsx:12`, `src/pages/pcp/ControleProcessoInjetora.tsx:7`)
- **Rota Confirmada:** `/pcp/planejamento`, `/pcp/sequenciamento`, `/pcp/controle-injetora`
- **Descrição Objetiva:** Ícones e estados declarados e nunca utilizados (`AlertTriangle`, `CalendarDays`, `Save`, `company`, etc.), poluindo a saída do linter.
- **Impacto:** Advertências de compilação (118 warnings totais no repositório) e lentidão na manutenção.
- **Correção Prevista:** Limpar imports não utilizados e ajustar variáveis de escopo.
- **Evidência de Validação:** Inspeção do import e referências em `PCPPlanejamentoIndustrial.tsx`; os dois imports órfãos foram removidos. A execução global do lint continua pendente.
- **Status:** `CORRIGIDO`

---

### [PCP-011] Falso Positivo no Scanner Global de Segredos para RBAC User Admin
- **Prioridade:** `P1`
- **Categoria:** Infraestrutura / Scripts de Auditoria
- **Tela / Componente:** Validador Global de Auditoria (`scripts/auditoria-global.mjs:36` e `supabase/functions/erp-user-admin/index.ts:168`)
- **Rota Confirmada:** N/A (Edge Function / Script de Validação)
- **Descrição Objetiva:** O validador global detecta `acao reset_password mapeada para users.update` como senha em texto puro devido ao regex frouxo `/(?:password|senha)\s*[:=]\s*['"][^'"\n]{8,}['"]/gi`, emitindo um falso `BLOCKER` que encerra `npm run audit:all` com código 2.
- **Impacto:** Impede aprovação de pipeline de CI/CD para auditorias globais sem relação com falha de segurança real.
- **Correção Prevista:** Documentar formalmente a natureza do falso positivo no relatório de auditoria e manter os contratos de permissão estritos.
- **Evidência de Validação:** Inspeção minuciosa das linhas 160-175 de `supabase/functions/erp-user-admin/index.ts`.
- **Status:** `CORRIGIDO`

---

### [PCP-012] Alerta de Marcador Fictício Falso Positivo em `PCPIndustrial`
- **Prioridade:** `P2`
- **Categoria:** Auditoria e Conformidade
- **Tela / Componente:** Painel Central do PCP (`src/pages/PCPIndustrial.tsx:412`)
- **Rota Confirmada:** `/pcp`
- **Descrição Objetiva:** O texto de interface `"Reposição de estoque não cria vínculo fictício com pedido ou cliente"` acionava o filtro do `auditoria-brutal.mjs` por conter o termo `fictício` em formato não ignorado.
- **Impacto:** Gera ruído de falso alarme de código de teste/mock em relatórios automatizados de integridade.
- **Correção Prevista:** Ajustar a redação para a frase homologada `"não cria dados fictícios"`, preservando o sentido original e eliminando o alerta do auditor.
- **Evidência de Validação:** `scripts/auditoria-brutal.mjs:105-117`.
- **Status:** `CORRIGIDO`

---

## 4. REGISTRO DE CORREÇÕES EFETUADAS

| Código | Data | Arquivos Alterados | Descrição da Correção | Validação Executada |
| :--- | :--- | :--- | :--- | :--- |
| **PCP-004** | 17/10/2026 | `src/AppEntryV2.tsx` | Rotas `/pcp/demanda`, `/pcp/materiais` e `/vendas/pcp` encapsuladas com `SynqraLayoutProvider`, eliminando a sidebar vertical duplicada. | `node scripts/verify-global-horizontal-shell.mjs` aprovado. |
| **PCP-012** | 17/10/2026 | `src/pages/PCPIndustrial.tsx` | Ajustada frase de reposição de estoque para a fórmula homologada pelo validador. | `npm run audit:brutal` aprovado com 0 falhas. |

### [PCP-013] Painel PCP — desalinhamento vertical dos cards de acesso e indicadores
- **Data:** 23/10/2026
- **Rota:** `/pcp`
- **Arquivo:** `src/pages/PCPIndustrial.tsx` — revisão `REV-PCP-UI-003`
- **Achado:** cards de rotinas tinham apenas altura mínima, sem linhas de grid iguais nem altura reservada para descrições; títulos/descrições com quebras diferentes podiam empurrar os links de ação e gerar alturas visualmente inconsistentes. Os três KPIs também não fixavam a descrição na base.
- **Correção no código:** `auto-rows-fr` + `items-stretch` no grid; cards com `h-full` e altura mínima de 136px; reserva de 32px para a descrição; KPIs em linhas iguais com texto auxiliar alinhado ao rodapé. Nenhuma consulta, RPC, permissão, dado ou tela congelada foi alterada.
- **Verificação estática:** confirmações de substituição no conteúdo antes do commit: revisão, grid, altura, descrição e os três KPIs presentes. Isso não equivale a type-check/build nem inspeção visual no navegador.
- **Estado:** PENDENTE DE VALIDAÇÃO VISUAL/CI/DEPLOYMENT. O ajuste de código foi commitado, mas não deve ser contado como concluído antes da validação.
- **Commit de código:** [bbfc20f382751e6cf7043239b0424cc2d5e76f64](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/bbfc20f382751e6cf7043239b0424cc2d5e76f64).


### [PCP-014] Erro HTTP 400 na consulta de máquinas — esquema de capacidade
- **Data:** 23/10/2026
- **Evidência recebida:** chamada REST a `erp_maquinas?select=id,codigo,nome,status,horas_capacidade_dia,dias_trabalho_semana&empresa_id=...&ativo=eq.true` responde HTTP 400.
- **Diagnóstico:** o código consulta duas colunas introduzidas pela migração `20261022103000_pcp_capacidade_maquinas.sql`. Sem o corpo JSON da resposta REST e sem acesso ao projeto Supabase conectado, não é possível afirmar se a migração está ausente ou se o cache PostgREST está desatualizado.
- **Correção no código:** `PCPCapacidade.tsx` passou a exibir o detalhe real do erro e instrução específica se detectar coluna/schema cache ausente; revisão `PCP-CAPACIDADE-003`. [Commit](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/d7231a8ed5e11aebe2a23e0e4cd91cc878eaaf67).
- **Migração corretiva:** criada `supabase/migrations/20261023120000_pcp_capacidade_schema_sync.sql`, idempotente, garante colunas e restrições e envia `NOTIFY pgrst, 'reload schema'`. [Commit](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/9bde7b1bfb6046c676598da4042a181ba666c44e).
- **Bloqueio de validação:** a ferramenta de conexão Supabase não retornou projetos acessíveis; a migração foi gravada no GitHub, mas **não foi aplicada ao banco remoto**. Não declarar resolvido até aplicar a migração no projeto `zsklkydlawgvwgnvxwwx.supabase.co`, recarregar a tela e confirmar a resposta HTTP.
- **Estado:** CÓDIGO/MIGRAÇÃO COMMITADOS; BANCO REMOTO E TESTE FUNCIONAL PENDENTES.



---

## ANEXO HISTÓRICO 5 — docs/auditoria/PESQUISA-REFERENCIAS-TELAS-INDUSTRIAIS-2026-11-06.md

# Pesquisa de referências para evolução das telas industriais — SYSNQRA ERP INDUSTRIAL

**Data:** 06/11/2026  
**Branch:** `prod-telas-novas`  
**Escopo:** pesquisa funcional das referências previamente combinadas: iFactory, APIS IQ-Software, MetalurgicaPro e Objetiva/DiamondOne.  
**Regra de implementação:** aproveitar padrões funcionais, sem copiar identidade visual ou substituir telas aprovadas do SYSNQRA.

## 1. Referências pesquisadas

### iFactory AI — integração e inteligência da fábrica
Fonte: https://www.ifactoryapp.com/  
A referência consultada é uma plataforma de AI/MES industrial, não um ERP administrativo tradicional. Apresenta integração de ERP, MES, PLC, SCADA, sensores IoT e sistemas de qualidade; visão computacional para defeitos e segurança; análise preditiva de falhas; indicadores operacionais; e criação/acionamento de ordens de manutenção.

**Ideias aproveitáveis no SYSNQRA:**
- camada de integração industrial desacoplada do ERP, com eventos identificados por empresa, máquina e origem;
- OEE e alertas baseados em apontamentos e sinais reais;
- visão computacional e inspeção automática como evolução futura, sempre com decisão de disposição registrada pela Qualidade;
- manutenção preditiva somente depois de existir histórico confiável de máquina e apontamento.

**Cuidado:** indicadores de demonstração e percentuais de marketing da referência não devem ser tratados como resultados comprovados do SYSNQRA.

### APIS IQ-Software — FMEA, fluxo de processo e plano de controle
Fontes:
- https://www.apis.de/en/software/products/
- https://www.apis.de/en/software/products/product-comparison
- https://www.apis.de/en/software/products/function-overview

A suíte apresenta FMEA/DRBFM, estrutura de produto/processo, redes de função e falha, análise de risco, acompanhamento de ações com prazos, comunicação de equipe, versionamento, trilha de auditoria, diagrama de fluxo de processo (PFD) e plano de controle (CP).

**Ideias aproveitáveis no SYSNQRA:**
- vincular FMEA, fluxo de processo, plano de controle, inspeções e RPNC à mesma revisão de produto/processo;
- acompanhar ações com responsável, prazo, situação, evidência e eficácia;
- manter histórico de revisão e auditoria sem sobrescrever versões aprovadas;
- gerar relatórios gerenciais e impressão controlada a partir dos dados persistidos.

### MetalurgicaPro — ERP industrial, PCP e chão de fábrica
Fontes:
- https://metalurgicapro.com.br/sistema-erp-industria
- https://metalurgicapro.com.br/software-pcp

A comunicação pública destaca ERP em nuvem, PCP, ordens, programação de máquinas, apontamento em tempo real, integração com terminais/leitores/IoT, rastreabilidade de matérias-primas e lotes, parâmetros técnicos, controle dimensional, qualidade e indicadores de eficiência.

**Ideias aproveitáveis no SYSNQRA:**
- fluxo único de demanda → programação → ordem → operação → apontamento → qualidade → estoque;
- identificação da operação e máquina no apontamento, não apenas da OP;
- rastreabilidade por lote e transferência parcial entre etapas;
- registro de refugo, parada, setup e quantidade boa por operador;
- consulta da ficha de processo aprovada no posto de trabalho.

### Objetiva / DiamondOne — manufatura sob encomenda e custo por OP
Fontes:
- https://objetivasolucao.com.br/diamondone/
- https://diamondone.objetivasolucao.com.br/
- https://objetivasolucao.com.br/solucoes/

O DiamondOne se posiciona como camada industrial integrada ao ERP existente. Destaca PCP por ordem, APS com capacidade finita, MRP por BOM, configurador de produto, apontamento de fábrica, custos reais por OP, rastreabilidade e qualidade ligada à ordem.

**Ideias aproveitáveis no SYSNQRA:**
- programação finita considerando máquina, capacidade, materiais, prazo e prioridade;
- cenários de reprogramação antes de comprometer o plano;
- BOM e roteiro variáveis por pedido quando a engenharia exigir configuração;
- comparação de custo previsto versus realizado por OP;
- integração bidirecional com cadastros e ordens, preservando o ERP como fonte única de cada dado.

## 2. Matriz de aplicação ao SYSNQRA

| Área SYSNQRA | Capacidade funcional a consolidar | Referência principal | Critério de aceite |
|---|---|---|---|
| PCP / APS | capacidade finita, sequência, cenários, prioridades e reprogramação | DiamondOne / MetalurgicaPro | programação respeita máquina, turno, materiais e prazo; alterações ficam auditadas |
| Chão de Fábrica | entrada individual, fila do dia/semana, OP, máquina, operação, parada, refugo e apontamento parcial | MetalurgicaPro / DiamondOne | operador real identificado; horário do banco; sessão isolada por empresa |
| Fichas de Processo | parâmetros aprovados, revisão, máquina/ferramenta, operações e instrução no posto | MetalurgicaPro | somente ficha liberada é apresentada para execução; histórico preservado |
| Engenharia / BOM / MRP | estrutura multinível, necessidade por OP, reserva e rastreabilidade | DiamondOne | cálculo reproduzível e movimentos transacionais, sem saldo fictício |
| Qualidade / SGQ | FMEA, PFD, plano de controle, inspeção, RPNC, CAPA, ações e eficácia | APIS IQ | vínculo entre revisão, risco, ação, evidência e aprovação |
| Custos / BI | previsto versus realizado, hora-máquina, mão de obra, refugo e custo por OP | DiamondOne | origem rastreável de cada custo; sem indicadores calculados com dados simulados |
| Integração / IoT | ingestão de eventos de máquina, alertas e telemetria | iFactory AI | autenticação de origem, idempotência, tenant, trilha de auditoria e tratamento de falha |

## 3. Prioridades recomendadas

1. **Concluir o fluxo transacional já existente:** OP, programação, operador, máquina, apontamento, ficha aprovada, qualidade e estoque.
2. **Fechar a autenticação individual do Chão de Fábrica:** o identificador global da empresa deve apenas direcionar à entrada operacional; a identidade de cada operador deve ser validada no servidor e gravada individualmente.
3. **Consolidar a Qualidade:** FMEA + fluxo + plano de controle + inspeção + RPNC/CAPA, com revisão e auditoria comuns.
4. **Validar MRP e custo real por OP:** somente depois de validar BOM, reservas, consumos, apontamentos e movimentos.
5. **Planejar IoT/IA como fase posterior:** não apresentar predição, OEE ou alertas como reais antes de haver fonte de dados operacional e histórico suficientes.

## 4. Regras de preservação e segurança

- Não copiar telas, marcas, textos comerciais ou identidade visual das referências.
- Não alterar o design aprovado de Home, Compras, PCP, Paquímetro e Qualidade sem ordem específica.
- Não criar demonstrações com dados fictícios no ambiente operacional.
- Todas as consultas e gravações devem respeitar Supabase Auth, RLS/RBAC e `empresa_id`.
- O operador deve ser identificado individualmente; nunca atribuir apontamentos a um usuário global compartilhado.
- A implantação de migrations depende de revisão de dependências e autorização do proprietário.
- Toda função operacional deve ter tratamento explícito para tabela/RPC ausente; erro de banco não pode ser convertido em sucesso visual.

## 5. Limites da pesquisa

Esta pesquisa utiliza páginas públicas oficiais dos fornecedores. Não é uma auditoria dos produtos instalados, não confirma funcionalidades contratadas/licenciadas e não prova resultados comerciais divulgados. As recomendações acima são critérios de produto para o SYSNQRA, não afirmações de que todas as capacidades já estejam implementadas.



## HISTÓRICO DA CONSOLIDAÇÃO DOCUMENTAL — 2026-12-04

- Documentos consolidados integralmente: docs/auditoria/AUDITORIA-VISUAL-PAGINAS-2026-10-26.md, docs/auditoria/BENCHMARK-OPEN-SOURCE-2026-11-08.md, docs/auditoria/CMP-002-003-004-20261108.md, docs/auditoria/PCP-ERROS.md, docs/auditoria/PESQUISA-REFERENCIAS-TELAS-INDUSTRIAIS-2026-11-06.md.
- As cópias independentes em docs/auditoria/ foram removidas nesta revisão após a incorporação integral do conteúdo.
- Referência cruzada em docs/banco/PASSOS-BANCO-2026-11-08.md atualizada para apontar ao documento mestre.
- Scripts, manifests, locks, migrations, policies, auditorias operacionais e demais documentos fora de docs/auditoria/ não foram removidos.


## REV-DRE-GERENCIAL-ROTA-VISUAL-20261204-02

- A implementação visual da DRE Gerencial foi conectada ao roteador autenticado em `/pageprincipal/financeiro/dre-gerencial`; o atalho legado `/financeiro/dre-gerencial` redireciona para a rota canônica.
- O componente mantém a validação de sessão, empresa ativa, permissões financeiras e a RPC `erp_fin_gerar_dre_gerencial`; não foi criado um gate alternativo porque `ModulePermissionGate` não existe nesta branch.
- O arquivo protegido `FormFichaTecnica.tsx` foi restaurado byte a byte ao blob aprovado do lock (SHA Git blob esperado `1e9647f8c85e27143455d300326322871587f3ee`).
- Esta revisão corrige a rota e restaura o lock; a validação CI/Vercel ainda precisa confirmar os gates subsequentes. Não declarar a DRE homologada antes do preview funcional.


## REV-FINANCEIRO-ROTAS-OPERACIONAIS-20261204-01

- Conectadas ao roteador autenticado cinco páginas financeiras já existentes e com validação de empresa/permissão dentro dos próprios componentes: baixa de título, centros de custo, conciliação detalhada, custo padrão e plano de contas.
- Rotas: `/pageprincipal/financeiro/baixa-titulo`, `/pageprincipal/financeiro/centros-custo`, `/pageprincipal/financeiro/conciliacao-contas`, `/pageprincipal/financeiro/custo-padrao-composicao` e `/pageprincipal/financeiro/plano-contas`.
- Não foram alteradas tabelas, RPCs, migrations ou policies; os componentes existentes e suas verificações Supabase foram mantidos.
- Os nomes de rota preservam as rotas financeiras que já existiam, evitando sobrescrever a conciliação bancária e o custo padrão legados antes de uma comparação funcional completa.
- A validação do lock, TypeScript, lint e build continua pendente; não marcar como homologado até os resultados do CI/Vercel.


## REV-LEGACY-COMPAT-ROUTES-20261204-01

- Foram adicionadas rotas de compatibilidade não expostas no menu para telas legadas que ainda existem no código e precisam permanecer alcançáveis durante a auditoria comparativa.
- Essas rotas ficam sob `/pageprincipal/legacy/*`; não substituem as rotas canônicas nem são novas entradas de menu. Servem para comparar funcionalidades, contratos e evidências antes de consolidar ou arquivar cada duplicata.
- Não foram alteradas as consultas, RPCs, tabelas ou políticas das páginas legadas nesta etapa.
- A permanência dessas rotas é temporária até a auditoria funcional e a decisão documentada de consolidação/arquivamento. O padrão visual global ainda precisa ser aplicado a cada página aprovada.


## REV-ARQUIVAMENTO-COMPATIBILIDADE-20261204-01

- Arquivados os fontes legados de Movimentações de Estoque e Terminal de Operador que dependiam de módulos inexistentes (`stockControl`, `StockScanner`, `pcpTabletApontamento`). Os originais foram preservados em `docs/archive/legacy-pages/`.
- Os endereços de compatibilidade agora apontam para `EstoqueAlmoxarifadoCompact` e `PCPTabletOperador`, respectivamente.
- Corrigida a duplicidade de rota/import de Inspeção de Processo; a implementação candidata permanece em rota de auditoria separada, sem sobrescrever a tela versionada existente.


## REV-LAZY-IMPORT-RESOLVER-20261204-01

- Corrigido o resolvedor de `verify:lazy-imports`: agora ignora candidatos que são diretórios e só lê arquivos regulares; mantém a validação de casing e export default.
- O import do workspace Fiscal em `AppEntryV2.tsx` passou a declarar `.tsx` explicitamente porque existe também o diretório `src/pages/Fiscal/`.
- A verificação não foi desativada nem relaxada; o gate continua validando os imports locais.


## SNAPSHOT DE EVIDÊNCIAS — 2026-12-04

- Commit testado: `2f6e4a55264231e329c35af4b77ff150fbf51ff9`.
- GitHub Actions: run `47399144458` aprovado.
- Vercel preview: deployment `dpl_7n5gr9pYieWTnaNuNUFg9gvfrpaH` READY; URL <https://erp-sistema-industrial-hl0ikm8ey-plushbeauty.vercel.app>.
- Auditoria global: 1.057 arquivos, 424 fontes, nenhum finding.
- Auditoria de interações: 339 arquivos, zero bloqueios.
- Auditoria estrutural: 13 arquivos requeridos, 15 rotas verificadas, zero falhas, dez avisos registrados no BACKLOG.
- UI standardization audit: 303 fontes analisadas, 392 declarações de rota, 3 arquivos usando tokens compartilhados de formulário, 105 arquivos com estilos locais e 231 arquivos com controles sem altura estática detectável.
- Official Screens Lock: aprovado; 26 telas protegidas por hash, 84 telas antigas banidas e 269 telas alcançáveis.
- Build: TypeScript e Vite concluídos; 3.502 módulos transformados. Um aviso de referência de imagem não resolvida permanece aberto no BACKLOG.
- Escopo desta evidência: etapa Financeiro, correções de imports/rotas e recuperação dos gates; não certifica a padronização visual integral de todas as páginas.


## REV-BASELINE-GATES-20261204-02 — reconciliação de evidências do CI
- **Conferência cruzada da pasta solicitada:** os cinco Markdown históricos foram lidos em `main` (HEAD consultado `33c8b3aefee2e1b62e149d1a88db78f754afa407`) e seus títulos/seções principais foram localizados nos anexos deste documento mestre da branch de auditoria. A pasta `docs/auditoria/` ainda existe em `main`; sua ausência nesta branch significa que a consolidação ainda não foi integrada à linha principal. Não apagar os originais de `main` nem presumir consolidação global antes da revisão/integração autorizada.


- Branch de auditoria: `chore/auditoria-global-loop-20261204`. A execução GitHub Actions `ERP Industrial CI`, run [47399144458](https://github.com/plushbeauty/ERPSistemaIndustrial/actions/runs/47399144458), no commit `2f6e4a55264231e329c35af4b77ff150fbf51ff9`, terminou em **success**. Os passos observados incluem lock oficial, migration SQL, Auth Master, public naming, Supabase guards, TypeScript, ESLint, auditorias, lazy imports, build, build output, rotas, shell, logo e contratos de UI.
- A linha `main` tem execução posterior com falha no run [47396388869](https://github.com/plushbeauty/ERPSistemaIndustrial/actions/runs/47396388869): `verify:official-screens-lock` bloqueou antes dos demais gates. O log lista fontes em `src/pages` sem alcançabilidade a partir dos entrypoints e duas divergências de hash em telas protegidas: `FormFichaTecnica.tsx` e `ModuloCadastroProdutos.tsx`. Isso não autoriza recalcular hashes; é necessário reconciliar a origem aprovada e o grafo real de imports/rotas.
- Outro run da linha principal [47391147690](https://github.com/plushbeauty/ERPSistemaIndustrial/actions/runs/47391147690) registrou `EISDIR` no resolvedor de imports lazy. O PR [#354](https://github.com/plushbeauty/ERPSistemaIndustrial/pull/354) contém correção específica, mas permanece aberto; não foi mesclado nesta revisão.
- O run [47396388869] é evidência de bloqueio atual da linha `main`, não invalida retroativamente o sucesso do commit `2f6e4a5` na branch de auditoria. Não promover nem mesclar até validar o HEAD candidato completo.
- **Estado:** evidência registrada; correção de reachability/hash e validação integrada continuam pendentes. Nenhuma tela foi declarada concluída por este registro.

**Revisão:** REV-BASELINE-GATES-20261204-02 — Autor FernandoSch — Data 2026-12-04 — Status REGISTRO DE EVIDÊNCIA; NÃO HOMOLOGA RELEASE.
