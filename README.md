# ERP Sistema Industrial

ERP web para gestão integrada de operações industriais, desenvolvido para centralizar processos administrativos, comerciais, produtivos, logísticos, fiscais e de qualidade em uma aplicação única, com foco em rastreabilidade, segurança por empresa e padronização dos fluxos de trabalho.

- **Repositório:** [plushbeauty/ERPSistemaIndustrial](https://github.com/plushbeauty/ERPSistemaIndustrial)
- **Aplicação publicada:** [erp-sistema-industrial.vercel.app](https://erp-sistema-industrial.vercel.app/)
- **Branch principal:** `main`
- **Stack:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Supabase e Vercel.
- **Runtime definido no projeto:** Node.js 24.x.

> **Importante sobre o estado do produto:** este README descreve o escopo funcional e a arquitetura pretendida do ERP. A presença de um módulo nesta documentação não garante, por si só, que todas as telas, permissões, integrações ou operações estejam concluídas e validadas em produção. Consulte os testes, verificações de CI e implementação do módulo antes de considerar uma funcionalidade pronta para uso operacional.

## Sumário

- [Visão geral](#visão-geral)
- [Objetivos](#objetivos)
- [Áreas funcionais](#áreas-funcionais)
- [Fluxos industriais integrados](#fluxos-industriais-integrados)
- [Tecnologias e arquitetura](#tecnologias-e-arquitetura)
- [Segurança, autenticação e multiempresa](#segurança-autenticação-e-multiempresa)
- [Qualidade e documentos controlados](#qualidade-e-documentos-controlados)
- [Fiscal e notas fiscais](#fiscal-e-notas-fiscais)
- [Interface e experiência de uso](#interface-e-experiência-de-uso)
- [Desenvolvimento local](#desenvolvimento-local)
- [Verificações e qualidade de entrega](#verificações-e-qualidade-de-entrega)
- [Configuração e variáveis de ambiente](#configuração-e-variáveis-de-ambiente)
- [Implantação](#implantação)
- [Diretrizes de contribuição](#diretrizes-de-contribuição)
- [Limites e transparência](#limites-e-transparência)

## Visão geral

O ERP Sistema Industrial tem como objetivo conectar as áreas da empresa em uma base operacional consistente: cadastros alimentam compras e vendas; materiais e engenharia subsidiam o planejamento; o PCP acompanha a produção; estoque e almoxarifado controlam movimentações; qualidade mantém inspeções e registros; e os processos fiscais apoiam a conferência e o tratamento documental.

A aplicação é voltada a operações industriais que precisam organizar dados, acompanhar o andamento dos processos, reduzir retrabalho e manter histórico das atividades. O desenho contempla uso em estações de trabalho e fluxos específicos para tablet.

## Objetivos

- Centralizar cadastros e operações em um sistema integrado.
- Manter separação de dados por empresa/organização.
- Aplicar autenticação, autorização por perfil e políticas de acesso no banco.
- Padronizar formulários, tabelas, navegação, ações e mensagens de validação.
- Dar suporte à rastreabilidade de materiais, lotes, inspeções e documentos.
- Disponibilizar relatórios, consultas e impressões focadas no documento ou processo.
- Validar código, rotas, configuração e build antes de publicar alterações.

## Áreas funcionais

O escopo do ERP abrange as seguintes áreas. O nível de conclusão deve ser confirmado no código e nos ambientes de teste para cada funcionalidade.

### Administração e cadastros
- Administração do sistema, usuários, perfis e permissões.
- Cadastros gerais necessários aos processos empresariais.
- Empresas/organizações e parâmetros de operação.
- Cadastros de clientes, fornecedores, materiais e produtos, conforme as telas e entidades disponíveis.

### Vendas
- Fluxos de pedidos e acompanhamento de status.
- Consulta de clientes e itens relacionados ao pedido.
- Relatórios e consultas comerciais.
- Validação de campos obrigatórios e ações de criar, consultar, editar e salvar conforme permissões.

### Compras
- Processos de compras e consulta de fornecedores e materiais.
- Apoio à cotação e à solicitação de preços.
- Consulta por código, descrição e grupo quando disponível na tela.
- Integração pretendida com recebimento e estoque.

### Estoque e almoxarifado
- Consultas de saldo e movimentações de materiais.
- Organização por empresa, material, lote e localização quando suportado pelos dados existentes.
- Recebimento, conferência e liberação conforme os fluxos implementados.
- Tratamento de materiais bloqueados ou em quarentena quando acionado pelas regras de qualidade configuradas.

### Engenharia e estrutura de produtos
- Informações técnicas de materiais e produtos.
- Estrutura de produto/lista de materiais (BOM) e componentes, conforme implementação.
- Relação entre produto, especificação técnica e documentos controlados.
- Integração planejada com planejamento da produção e necessidades de materiais.

### Planejamento e Controle da Produção (PCP)
- Acompanhamento de ordens e apontamentos de produção conforme telas disponíveis.
- Planejamento de necessidades de materiais e recursos.
- Visibilidade de carga, capacidade e agenda de máquinas, quando implementadas.
- Impressão de fichas e documentos de produção específicos, sem depender da impressão integral da tela.

### Qualidade — SGQ
- Inspeções e registros da qualidade.
- Especificações técnicas e documentos controlados.
- Não conformidades e ações corretivas/preventivas (RNC/CAPA), quando implementadas.
- Análise de risco e ferramentas de qualidade previstas no escopo, como FMEA, 5W2H, Ishikawa/6M, CEP e indicadores de capacidade de processo.
- Registros auditáveis e apoio à rastreabilidade de decisões.
- Central de acesso por tablet para os módulos de qualidade, conforme a experiência definida para a aplicação.

### GED — Gestão Eletrônica de Documentos
- Organização e consulta de documentos técnicos e da qualidade.
- Controle documental por identificação, revisão, data e vínculo com materiais/produtos, quando suportado pelo modelo de dados.
- Relação entre documento controlado e especificação técnica.
- Acesso ao documento adequado para o processo, respeitando permissões.

### Fiscal e notas fiscais
- Fluxos de conferência e liberação de documentos fiscais conforme a implementação disponível.
- Consulta e tratamento de informações relacionadas à nota fiscal.
- Integração com estoque e custos somente conforme regras e contratos efetivamente implementados.
- Qualquer emissão, transmissão, autorização ou consulta oficial de NF-e depende das integrações fiscais necessárias e não deve ser presumida a partir da existência de uma tela.

### Recursos humanos, manutenção e outros módulos
O projeto também contempla áreas de apoio industrial, como RH e manutenção, conforme o escopo evolutivo do produto. A disponibilidade operacional de cada processo deve ser verificada na versão implantada.

## Fluxos industriais integrados

A proposta de integração inclui os seguintes encadeamentos, sujeitos às regras e integrações já implementadas:

1. **Pedido e atendimento comercial:** cadastro → pedido → acompanhamento → expedição/faturamento, conforme os módulos disponíveis.
2. **Suprimentos:** necessidade de material → cotação/compra → recebimento → conferência → estoque.
3. **Engenharia e produção:** produto/BOM → necessidade de materiais → planejamento → ordem de produção → apontamento → registro do resultado.
4. **Qualidade:** especificação aplicável → inspeção → aprovação ou reprovação → bloqueio/quarentena e não conformidade quando a regra estiver configurada.
5. **Documentação:** produto/material → especificação técnica → documento controlado → revisão e consulta.
6. **Fiscal e estoque:** conferência documental e movimentações relacionadas, de acordo com as integrações efetivamente validadas.

Esses fluxos são objetivos funcionais; não substituem testes de integração, validação de regras de negócio nem homologação com usuários.

## Tecnologias e arquitetura

| Camada | Tecnologia / responsabilidade |
| --- | --- |
| Interface | React 18 |
| Linguagem | TypeScript |
| Ferramenta de desenvolvimento e build | Vite |
| Estilos | Tailwind CSS |
| Rotas | React Router |
| Componentes e acessibilidade | Radix UI, conforme uso no código |
| Ícones | Lucide React |
| Gráficos | Recharts |
| Backend e banco | Supabase e PostgreSQL |
| Autenticação e sessão | Supabase Auth, conforme fluxo implementado |
| Arquivos/relatórios para impressão | jsPDF e react-to-print, conforme telas |
| Leitura de códigos | ZXing, conforme fluxo implementado |
| Hospedagem e integração contínua | Vercel e GitHub |

A aplicação web utiliza componentes React e rotas de navegação. O Supabase fornece os serviços de backend usados pelo projeto, incluindo banco de dados e autenticação conforme a configuração real do ambiente. As regras de negócio críticas devem ser protegidas no servidor/banco, e não apenas escondidas na interface.

## Segurança, autenticação e multiempresa

A segurança deve ser validada de ponta a ponta, incluindo:

- Autenticação real e gerenciamento correto da sessão.
- Controle de acesso por usuário, perfil e permissão.
- Isolamento entre empresas/organizações, usando o vínculo de empresa definido pelo esquema existente.
- Políticas RLS (Row Level Security) adequadas nas tabelas expostas pelo Supabase.
- Verificação de autorização também no backend/banco para operações sensíveis.
- Proteção de credenciais: segredos de servidor não devem ser incluídos no bundle do navegador nem versionados no repositório.
- Tratamento de erros de autenticação, sessão expirada e falta de permissão sem conceder acesso por padrão.

Os nomes de tabelas, funções RPC, colunas e políticas precisam corresponder ao esquema real do banco. Não se deve criar dependências em colunas ou funções presumidas sem migração revisada e validação. O papel administrativo ou de superadministrador deve ser verificado no contrato de autorização do projeto, sem confiar exclusivamente em valores enviados pelo cliente.

## Qualidade e documentos controlados

O Sistema de Gestão da Qualidade (SGQ) tem como objetivo registrar inspeções, critérios de aceitação, evidências e ações decorrentes dos resultados. O fluxo de reprovação deve, quando configurado e validado, impedir que material não conforme seja liberado indevidamente.

Os documentos técnicos devem ter identificação clara e, quando aplicável, código/sigla, nome, revisão, data de vigência, material ou produto relacionado e histórico de revisão. A aplicação deve diferenciar documento controlado de anexo informal e aplicar permissões de consulta e alteração.

Indicadores e ferramentas como FMEA, RNC/CAPA, 5W2H, Ishikawa/6M e CEP são parte do escopo funcional planejado; a disponibilidade, os cálculos e a impressão de cada ferramenta precisam ser comprovados por testes próprios.

## Fiscal e notas fiscais

As rotinas fiscais exigem cuidado especial com legislação, certificados, ambiente, regras tributárias e serviços oficiais. Uma tela de consulta ou liberação documental não significa que a emissão ou autorização de NF-e esteja integrada e homologada.

Antes de usar um fluxo fiscal em produção, valide:
- contrato de dados e campos obrigatórios;
- cálculos e regras tributárias aplicáveis;
- integração com o serviço fiscal oficial, se houver;
- tratamento de rejeições, contingência e duplicidade;
- vínculo correto entre documento fiscal, empresa, estoque e custo;
- testes em ambiente de homologação e revisão por profissional responsável.

## Interface e experiência de uso

O padrão visual pretendido é compacto e consistente, com foco em produtividade industrial:

- Navegação horizontal compartilhada entre módulos.
- Formulários com campos e botões compactos, rótulos claros e validação visível.
- Tabelas densas e legíveis para consulta operacional.
- Hierarquia visual, cores funcionais para estados e contraste adequado.
- Ações previsíveis para novo, editar, salvar, cancelar, consultar e imprimir.
- Ajuda contextual explicando o objetivo da tela, seus campos e o fluxo de uso.
- Impressão do documento operacional relevante, evitando imprimir toda a interface.
- Layouts adequados para desktop e fluxos específicos de tablet.

A padronização visual não deve alterar cálculos fiscais, permissões, regras de negócio ou comportamento funcional sem testes.

## Desenvolvimento local

### Pré-requisitos

- Node.js **24.x** (versão indicada em `package.json`).
- npm.
- Acesso a um projeto Supabase de desenvolvimento com o esquema e as políticas necessários.

### Instalação

```bash
git clone https://github.com/plushbeauty/ERPSistemaIndustrial.git
cd ERPSistemaIndustrial
npm ci --legacy-peer-deps --no-audit --no-fund
```

Configure as variáveis de ambiente exigidas pelos verificadores e pelo cliente Supabase, usando os nomes documentados nos arquivos de configuração e nos scripts do próprio repositório. Não publique valores secretos.

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

### Scripts disponíveis

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Inicia o servidor Vite de desenvolvimento. |
| `npm run type-check` | Executa a verificação de tipos TypeScript sem emitir arquivos. |
| `npm run build` | Verifica tipos e gera o build Vite. |
| `npm run lint:check` | Executa ESLint sem corrigir arquivos automaticamente. |
| `npm run audit:interactions` | Executa a auditoria de interações definida pelo projeto. |
| `npm run audit:global` | Executa a auditoria global definida pelo projeto. |
| `npm run audit:brutal` | Executa a auditoria adicional definida pelo projeto. |
| `npm run audit:all` | Executa as auditorias brutal, global e de interações. |
| `npm run verify:routes` | Verifica as rotas por meio do script do projeto. |
| `npm run verify:nfe-contract` | Verifica o contrato de NF-e definido no projeto. |
| `npm run verify:release` | Executa a sequência de verificações de release declarada no package.json. |
| `npm run build:verified` | Executa verificações, auditorias, lint e build verificado. |
| `npm run build:vercel` | Executa a verificação de produção usada pela configuração de build da Vercel. |

Use os scripts do repositório como fonte de verdade: sua composição pode mudar com a evolução do projeto. Uma verificação automatizada aprovada não substitui testes manuais, testes de integração, revisão de segurança ou homologação funcional.

## Configuração e variáveis de ambiente

A configuração deve ser obtida dos arquivos de exemplo, do cliente Supabase e dos scripts de verificação presentes no repositório. Não invente nomes de variáveis nem copie credenciais de produção para ambientes locais.

Boas práticas:
- Use projetos e credenciais separados para desenvolvimento, homologação e produção.
- Mantenha chaves privilegiadas exclusivamente em ambiente de servidor.
- Nunca versione arquivos `.env` com segredos.
- Confirme as variáveis exigidas antes do build e da implantação.
- Não desative guardas de segurança para fazer o build passar.

## Implantação

A aplicação de produção está associada ao projeto Vercel indicado acima. O fluxo de entrega deve manter:
1. alterações versionadas em branch apropriada;
2. revisão de código e escopo;
3. verificações de tipos, lint, segurança e integridade;
4. build reproduzível;
5. testes das rotas e dos fluxos alterados;
6. validação das variáveis de ambiente e das políticas do Supabase;
7. verificação do deploy e teste de fumaça no ambiente publicado.

Um commit criado ou um build iniciado não significa que o deploy terminou com sucesso. Confirme o estado final no GitHub/Vercel e teste os fluxos críticos após a publicação.

## Diretrizes de contribuição

- Respeite a arquitetura, os padrões TypeScript e os componentes compartilhados.
- Não use dados falsos ou mocks como se fossem dados operacionais reais.
- Não use `any` para contornar erros de tipagem.
- Não contorne autenticação, RLS, autorização ou verificações de produção.
- Não presuma tabelas, colunas, funções RPC ou permissões: confira o esquema e as migrações existentes.
- Evite alterações globais de CSS que afetem fluxos fiscais ou operacionais sem regressão.
- Inclua validações e testes para os caminhos de sucesso e erro.
- Registre no PR o que foi alterado, o que foi testado e o que permanece pendente.
- Atualize esta documentação quando o escopo, os comandos ou a arquitetura realmente mudarem.

## Limites e transparência

Este projeto está em evolução. A documentação apresenta a finalidade do ERP e os processos contemplados, mas não certifica que todos os módulos estejam finalizados, que todas as rotas funcionem, que as políticas de segurança estejam corretas ou que integrações fiscais estejam homologadas.

Antes de considerar o sistema pronto para uso real, é necessário verificar o estado atual do código, os resultados de CI/CD, o esquema e as políticas do Supabase, as permissões por perfil, as rotas publicadas e os fluxos de ponta a ponta de cada módulo.

## Registro de módulos e telas adicionados — 2026-12-01

Este catálogo registra as telas incluídas ou revisadas neste ciclo para que sejam apresentadas na capa principal do ERP após a auditoria e homologação. O selo laranja **NOVO / ATUALIZADO** identifica somente telas criadas ou revisadas neste ciclo; não significa, isoladamente, que o fluxo esteja homologado.

| Módulo | Tela / rota canônica | Arquivo principal | Situação registrada |
|---|---|---|---|
| Qualidade / SGQ | Auditorias da Qualidade — `/pageprincipal/qualidade/auditorias` | `src/pages/QualityAuditsList.tsx` | Integrada às tabelas reais de auditoria, RPNC, IT e ações 5W2H. Vínculo direto entre item auditado e RPNC ainda depende de relação no schema. |
| Qualidade / SGQ | Indicadores da Qualidade — `/pageprincipal/qualidade/graficos-refugo` | `src/pages/QualidadeGraficosRefugo.tsx` | Revisada para consultar apontamentos, defeitos, RPNCs, moldes, máquinas e indicadores reais. Sem kg ou classificação de destinação quando o banco não fornece esses dados. |
| Produção / Qualidade | Controle de Moagem e Reaproveitamento — `/pageprincipal/qualidade/moagem-reaproveitamento` | `src/pages/ControleMoagemReaproveitamento.tsx` | Interface e consulta inicial registradas; efetivação, genealogia e ledger dependem de contrato transacional/RPC. |
| Qualidade / Meio Ambiente | MTR e Coleta de Borracha — `/pageprincipal/qualidade/mtr-coleta-borracha` | `src/pages/ManifestoAmbientalMTR.tsx` | Interface registrada; emissão, coleta e CDF aguardam tabelas e RPCs ambientais no banco. |
| Estoque / WMS | Mapa visual de prateleiras — `/pageprincipal/estoque/mapa-enderecos` | `src/pages/EstoqueMapaEnderecos.tsx` | Consulta tenant-scoped; operações WMS adicionais ainda pendentes. |
| Estoque | Movimentação e Inventário — `/pageprincipal/estoque/movimentacao-inventario` | `src/pages/EstoqueMovimentacaoInventario.tsx` | Integração às RPCs de inventário existentes; transferência permanece pendente de RPC dedicada. |
| Chão de Fábrica / PCP | Consumo de Matéria-Prima na Máquina — `/pageprincipal/chao-de-fabrica/consumo-materia-prima` | `src/pages/PCPConsumoMateriaPrima.tsx` | Integrada à RPC de consumo por lote; validar permissões e fluxo ponta a ponta. |
| Compras / Suprimentos | Mapa de Cotação — `/pageprincipal/compras/rfq` | `src/pages/ComprasRFQ.tsx` | RFQ existente registra proposta global. Comparação por item, seleção dividida e IQF aguardam tabelas/contratos próprios; não apresentar IQF fictício. |

### Critério para a capa principal

A capa principal deverá exibir somente módulos e telas que tenham rota real, componente carregável, acesso no menu, contrato de dados confirmado e validação funcional concluída. Telas em estado parcial devem aparecer como **Em homologação**, não como módulos concluídos. O inventário será atualizado após cada ciclo de auditoria e antes da liberação final.

### Pendências de homologação deste ciclo

- Implantar o HEAD no Vercel Preview e confirmar `READY` assim que a cota diária for liberada.
- Validar a tela de Indicadores da Qualidade no navegador e conferir as consultas com usuário autenticado.
- Criar/validar, por migration aditiva e RLS, a relação auditoria-item/RPNC e as estruturas de proposta por item/IQF antes de habilitar essas funções.
- Auditar visual e funcionalmente as demais rotas, abas, modais, estados vazios, permissões e impressão. Este catálogo não declara todas as telas do ERP padronizadas.



## Novos módulos solicitados para implementação — 2026-12-01

Os itens abaixo foram especificados pelo proprietário e ficam registrados para desenvolvimento. **Não são declarados como concluídos nem devem aparecer na capa como disponíveis** até que tenham rota, menu, persistência real multiempresa, permissões, testes e implantação READY.

| Módulo solicitado | Tela/arquivo previsto | Integrações necessárias | Situação |
|---|---|---|---|
| Estoque / Almoxarifado — Modelos de Etiquetas de Caixas | `EtiquetasCaixaEstoqueScreen.tsx` | Produtos/SKU, lote, OP, recebimento, endereço, status da Qualidade, Code128/QR, ZPL e PDF A4 | Especificação recebida; schema e implementação pendentes |
| Qualidade — RPNC com recorrência histórica e pastas de ações | `RPNCControleRecorrenciaScreen.tsx` | RPNC, produto/SKU, defeito padronizado, causa raiz, ações, anexos e histórico por ano; consulta tenant-scoped | Especificação recebida; schema e implementação pendentes |
| Engenharia — Controle de Desenhos Técnicos e Revisões | `ControleDesenhosScreen.tsx` | Documentos/Storage, revisões, produto, molde e tabela 1:N de códigos derivados; publicação e obsolescência | Nova especificação recebida; implementação anterior permanece removida até reimplementação aditiva |
| Financeiro — Contas a Pagar/Receber com scanner e pareamento móvel | `ContasPagarReceberScannerScreen.tsx` | Títulos, leitura de boleto/código de barras, sessão efêmera, autenticação e canal Realtime seguro | Especificação recebida; schema, segurança e implementação pendentes |

### Regra de conclusão e capa principal

Cada item acima só poderá receber selo laranja **NOVO** no menu e ser listado como disponível na capa depois de concluir: (1) confirmação de tabelas/RPCs reais e RLS por `empresa_id`; (2) implementação da tela e rota canônica; (3) inclusão no menu do módulo; (4) Ajuda contextual; (5) testes de fluxo e responsividade; (6) lock/manifesto quando a tela for protegida; (7) CI e Vercel Preview `READY`. Antes disso, o status correto é **Planejado / Em desenvolvimento**.

### Evidência de verificação técnica — 2026-12-01

- `npm run verify:production`: PASS em sandbox isolado, com TypeScript, lint, auditorias, imports lazy, lock de telas oficiais, build de produção e verificação de rotas. Resultado: 340 rotas e 198 imports lazy; build com 3.460 módulos e 322 assets.
- Gates adicionais: `verify:logo-assets`, `verify:compras-rfq-premium-lock`, `verify:nfe-contract` e `audit:security`: PASS.
- A auditoria brutal analisou 195 páginas, sem falhas bloqueantes, mas registrou 10 avisos de padronização/markers que continuam no backlog. Lint também passou com warnings de variáveis/imports não utilizados.
- O snapshot de UI detectou 254 arquivos-fonte, 342 declarações de rota, 3 arquivos usando tokens compartilhados, 98 com estilos locais e 216 com controles sem altura estática detectada. Portanto, o sistema ainda não está visualmente padronizado em todas as telas.
- O Preview Vercel READY disponível corresponde ao commit anterior `38b6334`; o status do HEAD é `Deployment rate limited — retry in 24 hours` (quota diária de 100 deployments). Não apresentar o HEAD como implantado.
- GitHub Actions `P0 — Full Release Gate` passou no HEAD `ebec300` (run `46724793826`, 34 etapas concluídas). O status Vercel separado permanece em falha por rate limit diário, não por erro de build.

- O inventário completo das 342 declarações de rota está em `docs/erp-standardization/INVENTARIO-ROTAS-2026-12-01.md`; cada rota está marcada como revisada/laranja ou pendente de auditoria/homologação.


## Incremento comercial, fiscal e scanner mobile — 01/12/2026

Implementações versionadas na branch `feat/moagem-reaproveitamento-it-ac-001-20261201`:

- Carteira de Orçamentos & Pedidos de Venda: `/pageprincipal/vendas/carteira`, dados reais filtrados por empresa, reservas ativas e estado do MRP.
- Entrada comercial: pesquisa SKU e código de cliente por `erp_desenhos_codigos.codigo_complemento`; finalização integrada à explosão MRP e notificações setoriais.
- Scanner mobile: `/scanner-mobile/:sessao_id`; sessão de 10 minutos, token hash, leitura única, RLS e Supabase Realtime.
- Pareamento QR adicionado às rotinas de Contas a Pagar/Receber, etiquetas de estoque, Chão de Fábrica e Novo Pedido.
- Bloco K/Custo Real: tela `/pageprincipal/fiscal/bloco-k-custo-real` com consultas reais de OP, BOM, custos, apontamentos, consumos e refugos; botão Apurar Mês executa `erp_financeiro_custo_op_apurar` para OPs sem apuração real. K230/K235 em prévia técnica. K200 histórico não é exportado porque o schema atual não tem snapshot por competência.

**Limites ainda abertos:** K200 sem snapshot histórico; K250/K255 sem origem confirmada de industrialização de terceiros; crédito de moagem sem lançamento de custo vinculado à OP. TXT é prévia técnica, não homologação PVA. A separação física permanece por OP/lote e a expedição/romaneio só ocorre após NF-e autorizada. Testes TypeScript/build, teste de câmera física e homologação Vercel continuam pendentes. Não declarar release READY antes desses gates.
