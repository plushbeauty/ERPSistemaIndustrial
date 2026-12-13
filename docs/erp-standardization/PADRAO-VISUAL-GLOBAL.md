# Padrão Visual Global — SYSNQRA ERP Industrial

**Data de consolidação:** 2026-12-13  
**Status:** referência normativa consolidada; implementação CSS transversal ainda requer auditoria e homologação por tela.  
**Identidade:** SYSNQRA ERP Industrial.

## 1. Identidade visual
- Azul institucional principal: `#123B50`.
- Azul de ação/destaque: `#2D8DB8`.
- Fundo claro de trabalho: `#F4FBFD`.
- Bordas/superfícies secundárias: `#D3E3EA`.
- Não usar botão laranja como ação operacional padrão.
- Priorizar ergonomia compacta industrial, hierarquia clara, alto contraste e leitura rápida.

## 2. Geometria de referência
- Controles operacionais (inputs, selects, botões e ações principais): alvo padrão de **34px**, salvo exceção justificada pela função ou por uma tela aprovada/congelada.
- Tabelas: cabeçalhos compactos, texto de dados legível, valores numéricos alinhados à direita e com algarismos tabulares.
- Labels: pequenos, consistentes, com hierarquia e espaçamento uniforme.
- Campos: largura conforme conteúdo (código/quantidade estreitos; descrição/nome flexíveis); evitar corte, sobreposição e largura fixa inadequada.
- Cards e painéis: priorizar informação funcional, sem decoração que empurre campos e ações para fora da área visível.
- Modais: foco visível, rolagem interna quando necessária e ações principais sempre acessíveis.
- Responsividade: testar desktop, tablet e celular; não esconder ações críticas em larguras menores.

## 3. Shell e navegação
- Barra superior de referência: 64px no workspace autenticado, quando aplicado pelo shell aprovado.
- Barra inferior do sistema: 36px, com título/usuário/Ajuda/notificações sem duplicidade.
- Login: manter o fluxo/modal flutuante aprovado; não substituir por uma página antiga sem autorização.
- Não duplicar Ajuda, sino, usuário ou navegação entre shell e página.
- Qualquer alteração no shell compartilhado exige inventário de todas as rotas consumidoras e validação visual antes de merge.

## 4. Componentes e estados
- Botões primários: azul `#2D8DB8`, texto com contraste suficiente, estados hover/focus/disabled/loading.
- Botões secundários: superfície clara e borda azul/cinza; não competir com ação principal.
- Status: cores semânticas consistentes, sem usar cor como único meio de identificação.
- Listas: busca, filtros e paginação somente quando úteis ao volume e à função da tela.
- Estado vazio, erro, carregamento e sucesso devem ser explícitos; erro de integração nunca pode aparecer como sucesso.
- Ações CRUD só são exigidas quando fazem parte do fluxo real da tela.

## 5. Preservação e aprovação
- Telas protegidas por `verify:official-screens-lock` ou `verify:approved-ui-lock` não podem ser alteradas sem autorização explícita e atualização legítima da aprovação.
- Não atualizar hashes para mascarar alteração.
- Não aplicar CSS global sem mapear dependências e executar gates.
- A referência visual de outra tela serve para consistência; não autoriza alterar telas aprovadas.
- Exceções devem registrar arquivo, rota, motivo funcional, revisão e evidência.

## 6. Divergências encontradas na inspeção documental/código (não corrigidas neste documento)
- `docs/erp-standardization/REFERENCE.md` ainda cita 32px para botões e 30px para ações de Vendas; tratar como referência histórica, não como padrão global atual.
- `src/styles/synqra-workspace-standard.css` define campos com 34px e botões com 32px.
- `src/styles/synqra-app-shell.css` contém alturas distintas para navegação e ações e uma regra de botão de tablet laranja; requer auditoria específica antes de qualquer alteração.
- `src/styles/premium-workspaces.css` usa controles de 38–42px e radius maior em áreas específicas; validar se são exceções aprovadas ou divergências.
- A referência `docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md` era citada em outros documentos, mas não existia na árvore consultada. Este arquivo passa a cobrir essa referência documental.

## 7. Critério de aceite por tela
1. Rota e componente reais confirmados.
2. Campos, botões, tabelas, filtros, abas e impressão avaliados conforme a função.
3. Consultas e gravações reais preservadas; escopo de empresa, RLS e RBAC confirmados.
4. Comparação com referência externa registrada como funcional, sem copiar identidade visual.
5. Gates de aprovação e CI verdes no SHA exato.
6. Preview READY e conferência visual/funcional realizada; limitações de autenticação devem ser declaradas.
