---
AUTOR: FernandoSch
DATA_REVISAO_APROVACAO: 2026-12-04
REVISAO: REV-PADRAO-VISUAL-SYSNQRA-OURO-2026-02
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
