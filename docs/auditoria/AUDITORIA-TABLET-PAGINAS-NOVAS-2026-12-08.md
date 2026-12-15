# Auditoria de páginas novas e Tablets — SYSNQRA ERP Industrial

**Data da auditoria:** 2026-12-08  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Branch de auditoria:** `audit/tablet-modulos-paginas-20261208`  
**Base examinada:** `main` em `4df0cb065967ec478a447262aa756e159af5d92c`  
**Escopo:** solicitações de dezembro recuperáveis no contexto, histórico GitHub de dezembro, catálogo Tablet, rotas autenticadas, manifesto de telas oficiais e contratos de verificação.

## 1. Decisão sobre o bloqueio de telas oficiais

**O bloqueio NÃO deve ser removido nem enfraquecido.** A finalidade dele é impedir o retorno de páginas antigas/legadas. A regra correta é:

1. Página antiga/legada não aprovada: continua bloqueada.
2. Página nova solicitada e implementada: entra no fluxo de aprovação, recebe cabeçalho com data/revisão/escopo, rota/menu/RBAC e validação; depois é adicionada ao manifesto com hash calculado do arquivo real.
3. Página nova que ainda não tem rota, menu, RBAC ou contrato de banco confirmado: permanece registrada como pendente, sem ser apagada e sem ser apresentada como concluída.
4. O verificador deve distinguir **página nova autorizada** de **página antiga que regressou**. Não pode tratar toda página fora do manifesto como lixo.

A correção necessária é ampliar o processo de cadastro/homologação do manifesto e os testes para aceitar inclusões autorizadas, mantendo a proteção de regressões. Não alterar hashes para mascarar divergências.

## 2. Fontes examinadas e limite da recuperação das conversas

Foram confrontados:
- Contexto recuperado das conversas de 01 a 08/12/2026, incluindo as ordens sobre páginas Tablet, correção das telas e autorização de execução em ondas.
- Histórico de commits do repositório em dezembro.
- `docs/TABLET-MATRIZ-SYNQRA.md`.
- `src/pages/TabletDashboard.tsx`.
- `src/assets/synqra/icons/index.ts`.
- `src/components/layout/ModuleTabletMenuModal.tsx`.
- `src/components/quality/qualityTabletModules.ts`.
- `src/AppEntryV2.tsx`.
- `scripts/verify-quality-tablet-contract.mjs`.
- `scripts/telas-oficiais-manifest.json` e `scripts/verify-official-screens-lock.mjs`.
- `package.json`, `docs/engineering/WORK_QUEUE.md` e `docs/engineering/ERROR_QUEUE.md`.

**Limite documental:** o contexto recuperado contém resumos e decisões de conversas anteriores, não a transcrição integral de cada mensagem nem todos os blocos de código originais enviados pelo usuário. Portanto, este relatório não afirma ter reproduzido literalmente todos os códigos das conversas. O inventário abaixo é baseado em evidências verificáveis do GitHub e nos resumos de contexto disponíveis. A recuperação literal das mensagens/códigos que não aparecem no contexto continua marcada como pendência, em vez de inventar especificações.

## 3. Inventário de páginas/componentes criados em dezembro

O histórico GitHub registra uma sequência de criações em 02 e 03/12/2026. Os arquivos correspondentes estão presentes no código pesquisável do repositório:

| Área | Página/componente encontrado | Caminho encontrado no repositório | Commit de criação |
|---|---|---|---|
| Comercial | ComercialPedidosFaturamento | `src/pages/comercial/pedidos-faturamento/ComercialPedidosFaturamento.tsx` | [eb2c370](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/eb2c3708a39988c9361f1f26a44363821a4b1b39) |
| Compras | ComprasPedidosRecebimento | `src/pages/compras/pedidos-recebimento/ComprasPedidosRecebimento.tsx` | [68b691c](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/68b691cdc6af33119a78e8c750247f21acd4c421) |
| PCP | ControleMoagemMistura | `src/pages/pcp/controle-moagem-mistura/ControleMoagemMistura.tsx` | [79c87aa](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/79c87aaa5abd7fe1f23f8153d3f7c51185ced4ca) |
| Estoque | EstoqueMovimentacaoSaldo | `src/pages/estoque/movimentacao-saldo/EstoqueMovimentacaoSaldo.tsx` | [62f54a3](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/62f54a31c64e16278dc3e739849f25cba3fc5ccc) |
| Qualidade | QualidadeInspecaoProcesso | `src/pages/qualidade/inspecao-processo/QualidadeInspecaoProcesso.tsx` | [f2ea3d1](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/f2ea3d159dde0edadd95512c6a316e7532018504) |
| PCP | PCPExplosaoMRP | `src/pages/pcp/explosao-mrp/PCPExplosaoMRP.tsx` | [c0a554f](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/c0a554fcd059da41cc997a91a1b3bc71b99ef8fb) |
| Financeiro | FinanceiroBaixaTitulo | `src/pages/Financeiro/baixa-titulo/FinanceiroBaixaTitulo.tsx` | [b39ac6a](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/b39ac6a48339e2299dbc5fdfd6e79d9b3d37a9a2) |
| Financeiro | FinanceiroCustoPadrao | `src/pages/Financeiro/custo-padrao/FinanceiroCustoPadrao.tsx` | [f783058](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/f783058b84d5b8d3aa5f7bdd1c2ec72cbfd37747) |
| Financeiro | FinanceiroCentroCustos | `src/pages/Financeiro/centro-custos/FinanceiroCentroCustos.tsx` | [7220a75](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/7220a758fa3ec8fcc48c42720ea1954abe139f43) |
| Financeiro | FinanceiroPlanoContas | `src/pages/Financeiro/plano-contas/FinanceiroPlanoContas.tsx` | [575cdc6](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/575cdc66e0cbb15e0fdbee4e9656e2ba5eac2564) |
| Financeiro | FinanceiroConciliacaoBancaria | `src/pages/Financeiro/conciliacao-bancaria/FinanceiroConciliacaoBancaria.tsx` | [3991839](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/39918398603089ee6de1518ecf96787f6c830120) |
| Financeiro | FinanceiroDREGerencial | `src/pages/Financeiro/dre-gerencial/FinanceiroDREGerencial.tsx` | [c91df6c](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/c91df6cbd7b56ce086cd1ce57023ca166d6db014) |
| Produção | ChaoFabricaMES | `src/pages/producao/chao-fabrica-mes/ChaoFabricaMES.tsx` | [a05f2e3](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/a05f2e39db2aa6e2f680ef8a789f83bd1173fbeb) |
| Produção | TerminalMaquina | `src/pages/producao/terminal-maquina/TerminalMaquina.tsx` | [ccd474e](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/ccd474ee83857a15326a25a955d02edd1499ffb9) |
| Produção/Ferramentaria | TrocaMoldeSetup | `src/pages/producao/moldes/troca-molde/TrocaMoldeSetup.tsx` | [f7ac9b1](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/f7ac9b1b48f3c550645f2f1f1fc4210346e9723b) |
| Produção/Ferramentaria | CadastroMoldesFerramentaria | `src/pages/producao/moldes/CadastroMoldesFerramentaria.tsx` | [f703892](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/f7038928ad9784e082e5d2e99a561185c1f231fd) |
| PCP | PCPOrdensProducao | `src/pages/pcp/ordens-producao/PCPOrdensProducao.tsx` | [92280aa](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/92280aa0aa35eae6ec58ba8bd56762a4291474e3) |
| Diretoria | DiretoriaPainelExecutivo | caminho a confirmar no inventário de árvore | [c2e71df](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/c2e71dffe3553953e0893f2465c76448fb246bbf) |
| Manutenção | ManutencaoOrdensServico | caminho a confirmar no inventário de árvore | [4a638d7](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/4a638d74643928297ca8cd283593b9f71972c724) |
| Controladoria | ControladoriaLucratividadeMargens | caminho a confirmar; há também variante com espaço identificada no checklist | [333aa90](https://github.com/plushbeauty/ERPSistemaIndustrial/commit/333aa90a2076a23d58a9621eb3ad1c13b48caf30) |

**Achado central:** criar o arquivo não concluiu a integração da página. Na leitura estática de `src/AppEntryV2.tsx`, os nomes de 17 dos 20 componentes acima não aparecem como import/registro direto. Há referências para `QualidadeInspecaoProcessoVersionada` e `FinanceiroCustoPadrao`, mas são nomes/caminhos distintos dos componentes recém-criados. Isso exige comparar implementação e contrato antes de decidir qual versão é canônica; não autoriza apagar nenhuma delas automaticamente.

## 4. Estado do Tablet no código atual

### 4.1 Catálogo principal

`src/assets/synqra/icons/index.ts` contém **54 entradas** em `SYNQRA_MODULES`. Sete itens do catálogo aparecem sem propriedade `route`: Agenda, Treinamentos, Segurança do Trabalho, Meio Ambiente, TI, Notificações e Aprovações. As demais entradas possuem strings de rota, mas a presença da string não prova que a rota existe, que o RBAC permite acesso ou que a página executa operação real.

### 4.2 TabletDashboard

`src/pages/TabletDashboard.tsx` consulta Supabase Auth e o perfil em `erp_usuarios`, lê permissões de `erp_role_permissions` e `erp_permissions`, e filtra os cartões por permissão. O contrato Master implementado exige `is_master`, `nivel_admin >= 100`, `perfil = MASTER` e `empresa_id = null`.

**Risco de navegação encontrado:** em `src/AppEntryV2.tsx`, a rota legada `/tablet/dashboard` redireciona para `/pageprincipal/chao-de-fabrica/portal-operador`. Assim, a página `TabletDashboard.tsx` pode existir sem ser o destino real do launcher/rota pública esperada. O destino correto precisa ser decidido e testado no fluxo autenticado, não presumido.

### 4.3 Painéis flutuantes

`ModuleTabletMenuModal.tsx` declara seis painéis: SGQ, PCP, Fiscal, Estoque, Manutenção e Configurações. O painel de Manutenção tem lista vazia. Os outros têm itens, mas cada rota precisa ser cruzada com o roteador e com o RBAC.

O catálogo SGQ em `qualityTabletModules.ts` tem **36 itens**. O arquivo documenta que cards sem rota devem ficar desabilitados, mas o teste automatizado atual valida somente um conjunto pequeno de rotas e condições.

### 4.4 Matriz de 32 módulos

`docs/TABLET-MATRIZ-SYNQRA.md` lista 32 módulos. A própria matriz registra como sem rota operacional própria: Treinamentos, Segurança do Trabalho, Meio Ambiente, TI, Notificações, Agenda e Aprovações; e marca Máquinas e Equipamentos, Projetos, Relatórios e Configurações para revisão de escopo. Essa matriz é referência útil, mas está desatualizada em relação ao catálogo de 54 entradas e precisa ser reconciliada, sem apagar a matriz histórica.

## 5. Problemas concretos que impedem considerar a entrega ponta a ponta

1. **Catálogos divergentes:** matriz de 32 módulos, catálogo principal de 54 entradas, painéis flutuantes com seis áreas e catálogo SGQ com 36 itens. Não há um inventário único que relacione módulo → tela → rota → permissão → tabela/RPC → teste.
2. **Rota do Tablet:** `/tablet/dashboard` redireciona para Portal do Operador, embora `TabletDashboard.tsx` exista. É necessário confirmar a intenção e corrigir a rota/launcher.
3. **Páginas novas sem integração demonstrada:** 17 dos 20 nomes do lote de dezembro não aparecem como import/registro em `AppEntryV2.tsx`. As duas referências semelhantes apontam para componentes com caminho/nome diferentes.
4. **Manifesto sem homologação do lote novo:** o manifesto contém 223 telas; apenas duas entradas encontradas por nome se aproximam de componentes do lote (uma versão de inspeção e uma versão de custo padrão), e não são os mesmos caminhos recém-criados. O lote precisa de cadastro formal, hash real, revisão e status, depois da validação funcional.
5. **Teste de Tablet insuficiente:** `verify:quality-tablet-contract` confere algumas strings e não percorre automaticamente todos os 54 itens, rotas, permissões e componentes. Ele também contém asserções antigas sobre a ausência da barra Windows 11 e do destaque `isUpdated`; essas regras precisam ser confrontadas com as ordens atuais antes de serem mantidas.
6. **Banco e tenant:** o código deve ser verificado por tela contra schema real, RPCs existentes, Supabase Auth, `empresa_id`, RLS e RBAC. Não declarar funcionalidade a partir de aparência ou de nomes de tabela no código.
7. **Testes de interação:** faltam evidências de navegação autenticada, ações de toque, gravação/leitura real, isolamento entre empresas, permissão negativa e responsividade Tablet/Desktop para cada tela.

## 6. Correção exigida — sequência de execução

### Onda A — Inventário canônico
- Consolidar as 32 entradas da matriz, as 54 entradas do catálogo principal, os seis painéis e os 36 itens do SGQ em uma matriz única.
- Para cada item, registrar caminho de componente, rota real, menu/launcher, permissão, tabela/RPC, empresa_id/RLS, estado e evidência.
- Não substituir páginas por wrappers vazios e não excluir duplicatas antes da comparação funcional.

### Onda B — Aplicação das páginas novas
- Comparar os 20 componentes do lote de dezembro com as páginas já existentes.
- Identificar a implementação mais completa e compatível com o schema real.
- Integrar cada tela válida ao roteador autenticado, menu correto e Tablet do módulo.
- Corrigir importações, nomes e rotas com espaço/duplicidade apenas após identificar referências e preservar a implementação superior.
- Aplicar cabeçalho de autoria, data 2026-12-08, revisão específica e finalidade a cada página nova/alterada.

### Onda C — Proteção de telas
- Manter `verify:official-screens-lock` e `verify:approved-ui-lock` ativos.
- Criar fluxo explícito de inclusão autorizada de novas telas no manifesto.
- Gerar hash SHA-1 do conteúdo real após a revisão final; nunca escrever hash estimado/manual.
- Adicionar testes que falhem quando página legada reaparecer e passem quando página nova aprovada for registrada corretamente.

### Onda D — Testes por tela e release
- `npm ci --legacy-peer-deps`
- `npm run type-check`
- `npm run lint:check`
- `npm run verify:quality-tablet-contract`
- `npm run verify:official-screens-lock`
- `npm run verify:approved-ui-lock`
- `npm run verify-routes`
- `npm run audit:all`
- `npm run build`
- `npm run build:vercel` / `npm run verify:production`
- Testes autenticados com perfis e empresas distintos, incluindo tentativa de acesso sem permissão.
- Validar cada fluxo no Preview antes de marcar como aprovado.

**Regra de commit solicitada:** executar em ondas coesas; não gerar vários commits de alterações sem validar o commit anterior. Não fazer force push, não alterar `main` diretamente e não publicar enquanto os gates estiverem falhando.

## 7. Pendências prioritárias abertas nesta auditoria

- [ ] Recuperar as transcrições literais/códigos de conversa que não vieram no contexto recuperado.
- [ ] Fechar árvore completa de arquivos para os 20 componentes e localizar os caminhos de Diretoria, Manutenção e Controladoria.
- [ ] Conferir o conteúdo integral dos 20 componentes contra o schema Supabase.
- [ ] Fazer diff funcional das variantes/duplicatas Financeiro, PCP e Produção.
- [ ] Reconciliar 32 módulos × 54 cartões × 6 painéis × 36 itens SGQ.
- [ ] Corrigir rota/launcher Tablet e validar autenticação real.
- [ ] Integrar as páginas novas aprovadas às rotas e painéis correspondentes.
- [ ] Atualizar manifesto com hashes reais e revisões 2026-12-08, preservando os bloqueios contra telas antigas.
- [ ] Executar CI completo e registrar logs/resultado de cada gate.
- [ ] Validar Preview Vercel READY para o HEAD auditado.

## 8. Resultado desta etapa

**Status: AUDITORIA INICIAL VERSIONADA — NÃO HOMOLOGADA.**

A auditoria confirma que há um lote relevante de páginas novas gravadas no histórico GitHub em 02–03/12/2026, mas a existência dos arquivos não significa que estejam conectadas ao Tablet, ao menu, às rotas autenticadas ou ao manifesto. O próximo trabalho é integrar as implementações existentes e provar seu funcionamento, não recriar telas genéricas nem apagar o bloqueio.

**Última base examinada:** `4df0cb065967ec478a447262aa756e159af5d92c`.  
**Data registrada:** 2026-12-08.
