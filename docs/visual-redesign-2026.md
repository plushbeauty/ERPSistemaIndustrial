---
AUTOR: FernandoSch
DATA_REVISAO_APROVACAO: 2026-12-07
REVISAO: REV-PADRAO-VISUAL-SYSNQRA-OURO-2026-03
STATUS_APROVACAO: PADRAO VISUAL DE REFERENCIA — PRESERVAR
---

# Padrão Visual Ouro 2026 — SYSNQRA ERP Industrial

Este é o documento visual que deve permanecer como referência visual única do produto. Aplica-se ao ERP autenticado, tablets por setor e experiência pública, respeitando as exceções de cada contexto e as telas homologadas.

## 1. Identidade e paleta

- Produto e marca visível: **SYSNQRA ERP INDUSTRIAL**. Não exibir nomes de organização, repositório, branch, deploy ou identificadores internos como marca.
- Base estrutural: navy `#0d1f2d`; teal institucional `#0e7c86`; superfícies claras e neutras.
- Ações operacionais: azul/teal com texto branco, hierarquia consistente e estados hover/focus/disabled. Não usar laranja como cor padrão de botão operacional.
- Destaque laranja `#F97316` é reservado a realce específico de navegação/menu quando já aprovado, não para substituir a cor das ações.
- Garantir contraste WCAG 2.2 AA, foco visível e estados sem depender apenas de cor.

## 2. Geometria e densidade

- Shell superior autenticado: referência de 64 px; manter título e contexto sem duplicar cabeçalho dentro da página.
- Barra inferior estilo Windows 11: referência de 36 px, com Ajuda, notificações/sino, data e usuário em uma única faixa. Não esconder por CSS nem duplicar controles em outras barras.
- Campos padrão: 32 px (h-8), com exceções justificadas por toque, acessibilidade ou conteúdo.
- Botões operacionais compactos: 32 px por padrão; alvos touch devem respeitar área acessível no tablet.
- Cantos: raio de 8 px nos controles e superfícies interativas, salvo componente legado homologado ou contrato específico.
- Tipografia compacta e legível: 11–12 px para rótulos, metadados e dados densos; títulos com hierarquia clara. Não reduzir texto essencial abaixo do legível.
- Grids responsivos com `min-width: 0`, colunas dimensionadas pelo conteúdo e sem sobreposição/corte horizontal acidental.
- Espaçamento consistente; evitar cartões decorativos que empurrem formulários, tabelas ou ações para fora da primeira área útil.

## 3. Formulários, tabelas e ações

- Labels alinhados, consistentes e associados aos respectivos controles.
- Código, quantidade, data, unidade, valor, descrição e observação devem ter larguras adequadas à função; não igualar larguras de campos semanticamente diferentes.
- Lookups/lupas ficam acoplados ao campo correspondente e alinhados na mesma linha.
- Tabelas devem priorizar leitura, densidade, cabeçalho claro, ações previsíveis, paginação/filtros reais e estados de vazio/erro/carregamento.
- Ações primárias, secundárias e destrutivas devem ser distinguíveis; confirmar operações irreversíveis e preservar trilha de auditoria.
- Modais flutuantes devem ter foco inicial, fechamento por Esc, retorno de foco, bloqueio de scroll de fundo, backdrop e comportamento responsivo.
- Não alterar contratos Supabase, autenticação, RLS, permissões, cálculos, validações ou regras fiscais em tarefa exclusivamente visual.

## 4. Navegação e shell

- Preservar shell horizontal aprovado; não reintroduzir sidebar antiga, menu legado ou cabeçalho duplicado.
- Uma única faixa superior e uma única barra inferior; Ajuda e notificações permanecem na barra inferior.
- Menu deve indicar módulo/rota atual, manter hierarquia compacta e evitar destinos duplicados.
- Não ocultar barra inferior, Ajuda, sino, data ou usuário com regras globais como `display:none!important`.
- Todo item de menu deve apontar para rota existente e autorizada; testar URL direta, refresh e retorno após login.

## 5. Experiência pública

- Barra superior pública: gradiente azul institucional e texto branco.
- Home: usar a arte única aprovada `public/images/ImagemPrincipal/principal.png`; não introduzir carrossel ou rotação automática.
- Áreas correspondentes aos cartões da arte principal devem ser clicáveis e abrir detalhes flutuantes dos módulos, com acessibilidade por teclado e rótulos acessíveis.
- Planos devem usar tiles/imagens próprias quando os assets aprovados estiverem disponíveis; detalhes abrem em modal flutuante, com cadastro/contato em rotas reais.
- Login institucional aberto a partir da Home: modal flutuante central, sem quebrar o acesso direto por URL, returnTo, Supabase Auth ou guardas de rota.
- Blog, Planos, Home e Contato devem manter identidade pública coerente sem misturar a interface interna autenticada.

## 6. Tablets por setor

- Cada setor mantém uma entrada tablet contextual, com cartões grandes, leitura clara, alvos touch e navegação reduzida ao necessário.
- Reaproveitar componentes e contratos aprovados por setor; não transformar todas as telas em uma grade genérica.
- Preservar Qualidade/SGQ e Financeiro com o padrão tablet aprovado, sem duplicar módulos nem remover atalhos existentes.
- Validar orientação, resoluções e uso real com toque; não declarar compatibilidade apenas por CSS responsivo.

## 7. Acessibilidade, responsividade e estados

- Meta: WCAG 2.2 AA, foco visível, navegação por teclado, semântica correta e labels acessíveis.
- Respeitar `prefers-reduced-motion`; transições não podem impedir uso ou leitura.
- Desktop, tablet e celular devem ter layout funcional, sem cortar conteúdo ou esconder ações essenciais.
- Cobrir estados loading, vazio, erro, sucesso, sem permissão e offline quando aplicáveis.
- Mensagens em português, objetivas e acionáveis; nunca mostrar erros internos ou dados sensíveis ao usuário final.

## 8. Regra de aplicação

- Este documento define a referência visual, não autoriza redesenhar automaticamente telas homologadas.
- Antes de aplicar padrão em uma tela, comparar com sua referência aprovada e mapear componentes consumidores.
- Toda alteração visual deve registrar autor, data, revisão única e finalidade no cabeçalho da própria página e no registro mestre de engenharia.
- Preservar funcionalidades, rotas, dados, contratos, RBAC, RLS e isolamento por `empresa_id`.
- Se uma tela já possuir padrão superior aprovado, manter o padrão existente e registrar a exceção.

## 9. Referências de implementação

- Tokens e componentes existentes devem ser inspecionados antes de criar novos estilos.
- A referência histórica de geometria de formulários está em `src/components/industrial/forms/industrialFormStyles.ts`; sua presença não significa que todas as páginas já a utilizam.
- O shell e os estilos globais existentes devem ser tratados como componentes compartilhados com análise de impacto.
- O padrão não substitui os locks executáveis de `scripts/verify-official-screens-lock.mjs` e `scripts/verify-approved-ui-lock.mjs`.


## 10. Plano controlado de aplicação e auditoria página por página

**Data de início:** 2026-12-07  
**Revisão do plano:** REV-AUDITORIA-VISUAL-PAGINA-A-PAGINA-20261207-01  
**Responsável:** FernandoSch / Engenharia SYSNQRA  
**Estado:** EM EXECUÇÃO — nenhuma página recebe status de aprovada apenas por constar no menu ou catálogo Tablet.

### 10.1 Referência visual de trabalho

A página executiva preparada no computador, `src/pages/diretoria/painel-executivo/DiretoriaPainelExecutivo.tsx`, é referência de composição visual quando estiver presente na branch de trabalho: hierarquia de título e contexto, indicadores organizados, áreas funcionais claras e navegação objetiva. Antes de reaproveitar componentes, conferir o arquivo e sua rota na branch; não presumir que a referência existe em todos os branches.

Manter a identidade SYSNQRA definida neste documento. Não copiar dados, consultas, permissões ou regras de negócio da referência para outras telas. Indicadores devem continuar vindo das fontes reais do módulo, com distinção entre zero, vazio, carregamento e erro.

### 10.2 Ficha obrigatória em cada página alterada

Toda página efetivamente revisada deve registrar no cabeçalho do próprio arquivo:
- `@AUTOR: FernandoSch`
- `@DATA_REVISAO_APROVACAO: AAAA-MM-DD`
- `@REVISAO: REV-[AREA]-[TELA]-AAAAMMDD-NN`
- `@STATUS_APROVACAO: EM AUDITORIA`, `PADRAO VISUAL APLICADO — AGUARDANDO HOMOLOGAÇÃO` ou `APROVADA PELO PROPRIETÁRIO`, conforme o estado real.

A revisão deve explicar o que mudou e o que foi preservado. Não escrever “aprovada” sem homologação explícita do proprietário. Em componentes Tablet e seus catálogos, registrar a mesma revisão correlacionada e indicar a página/rota do sistema a que pertencem.

### 10.3 Sequência de auditoria por página

Para cada página, executar nesta ordem:
1. Identificar rota real, arquivo, imports, componentes compartilhados e entrada Tablet correspondente.
2. Capturar/inspecionar o estado visual atual em desktop e tablet; registrar defeitos concretos de hierarquia, densidade, contraste, overflow, campos, tabelas, modais e estados.
3. Conferir todos os itens do setor com telas e rotas reais no roteador. Não substituir itens específicos por atalhos genéricos; não criar rotas fictícias.
4. Aplicar apenas correções visuais autorizadas, preservando Supabase, RLS, RBAC, empresa_id, validações, cálculos e fluxos.
5. Registrar revisão e data na página e nos componentes Tablet alterados.
6. Executar type-check, lint, contratos, lock de telas oficiais e build aplicável.
7. Conferir novamente a renderização em desktop/tablet e navegação por teclado/toque.
8. Atualizar o quadro abaixo com evidências e estado verdadeiro; só então avançar para a próxima página.

### 10.4 Quadro mestre de execução

| Ordem | Área / página | Página do sistema | Entrada Tablet / setor | Estado |
|---|---|---|---|---|
| 01 | Referência visual executiva | `src/pages/diretoria/painel-executivo/DiretoriaPainelExecutivo.tsx` | Diretoria | Localizar na branch e validar rota; referência, não aprovação automática |
| 02 | Qualidade / SGQ | `src/pages/QualidadeCentralTablet.tsx` e páginas SGQ vinculadas | `TabletModulos/Qualidade` | Inventário iniciado; auditoria visual pendente |
| 03 | PCP | páginas `src/pages/pcp/` | `TabletModulos/PCP` | Inventário e validação visual pendentes |
| 04 | Compras | páginas `src/pages/compras/` | `TabletModulos/Compras` | Inventário e validação visual pendentes |
| 05 | Fiscal | páginas `src/pages/Fiscal/` | `TabletModulos/Fiscal` | Inventário e validação visual pendentes |
| 06 | Estoque / Almoxarifado | páginas `src/pages/estoque/` | `TabletModulos/Estoque` | Pendente |
| 07 | Financeiro | páginas `src/pages/Financeiro/` | `TabletModulos/Financeiro` | Pendente |
| 08 | Comercial / Vendas | páginas comerciais | `TabletModulos/Comercial` | Pendente |
| 09 | Engenharia / Chão de Fábrica | páginas de engenharia e MES | pastas setoriais correspondentes | Pendente |
| 10 | Manutenção, RH, Controladoria e Configurações | páginas de cada área | pastas setoriais correspondentes | Pendente |

### 10.5 Regra de entrega e distribuição Tablet

A revisão de uma página operacional deve verificar também sua entrada Tablet do setor. Quando houver uma tela Tablet própria, ela deve ser ligada à página real do sistema e à permissão correta, mantendo a navegação e o contexto de operação. Não basta adicionar um cartão ao catálogo. Se não existir uma página Tablet própria, registrar como pendência; não marcar como entregue. A conclusão da página web e da experiência Tablet deve ser evidenciada separadamente.

### 10.6 Proteção

Este plano não altera hashes nem aprova telas oficiais automaticamente. Não enfraquecer `verify:official-screens-lock`, `verify:approved-ui-lock` ou `verify:production`. Se a tela estiver protegida e a alteração exigir nova homologação/hash, parar essa tela e solicitar autorização explícita antes de alterar o manifesto.
