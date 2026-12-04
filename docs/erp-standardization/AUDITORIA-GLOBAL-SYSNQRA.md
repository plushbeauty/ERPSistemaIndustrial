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
