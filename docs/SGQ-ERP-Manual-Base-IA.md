ORDEM DE EXECUÇÃO — PADRONIZAÇÃO E EVOLUÇÃO VISUAL E FUNCIONAL DO SYSNQRA ERP INDUSTRIAL
Repositório: plushbeauty/ERPSistemaIndustrial
Produto: SYSNQRA ERP Industrial
Referências: arquivos desenvolvidos pela IA Lovable, telas atuais do SYSNQRA, versões arquivadas e benchmarks de outros ERPs.
1. ARQUIVOS DE REFERÊNCIA
Adicionar os arquivos enviados ao repositório, nos módulos e pastas corretos, depois de analisar seu conteúdo e suas dependências.
Utilizar as telas da Lovable como referência de:
•	Organização visual;
•	Menu e navegação;
•	Cabeçalho e identificação do usuário;
•	Botões, campos, tabelas e abas;
•	Janelas, modais e painéis;
•	Hierarquia das informações;
•	Densidade, espaçamento e responsividade;
•	Fluxos de cadastro, edição, consulta e impressão.
Não criar páginas duplicadas sem necessidade.
2. AUDITORIA COMPARATIVA OBRIGATÓRIA
Para cada tela do SYSNQRA:
1.	Inspecionar o código completo da versão atual.
2.	Comparar com versões em docs/archive/pending-pages.
3.	Comparar com as referências da Lovable.
4.	Comparar funcionalidades com Odoo, ERPNext, Carbon ERP e demais referências documentadas em docs/COMPARATIVO-GERAL.md.
5.	Identificar recursos, campos, ações e controles que estejam faltando.
6.	Verificar rotas, menus, permissões, RLS, empresa ativa, tabelas, RPCs e integrações.
7.	Escolher a melhor versão comprovadamente funcional.
3. REGRAS DE SUBSTITUIÇÃO E EXCLUSÃO
Somente substituir uma tela quando a alternativa for comprovadamente superior e preservar os dados, permissões, rotas e operações.
Somente excluir uma versão antiga depois de confirmar:
•	Que é duplicada ou obsoleta;
•	Que não possui funcionalidade exclusiva;
•	Que nenhuma rota ou módulo depende dela;
•	Que o manifesto e os imports foram atualizados;
•	Que a versão substituta passou pelos testes.
Preservar versões históricas em docs/archive, quando necessário.
4. PADRÃO VISUAL GLOBAL
Usar como base:
•	Azul institucional #123B50;
•	Azul de ação #2D8DB8;
•	Fundo #F4FBFD;
•	Bordas #D3E3EA;
•	Controles com alvo de 34px;
•	Interface industrial compacta, clara e profissional.
Avaliar especialmente o layout principal:
•	Menu lateral ou superior;
•	Nome e identificação do usuário;
•	Empresa ativa;
•	Cabeçalho e barra inferior;
•	Ícones e atalhos;
•	Navegação entre módulos;
•	Comportamento responsivo.
Aprimorar o visual global sem remover recursos já aprovados.
5. SEGURANÇA E INTEGRIDADE
•	Usar Supabase real.
•	Preservar empresa_id = erp_current_empresa_id().
•	Preservar RLS e RBAC.
•	Não usar dados fictícios.
•	Não expor service_role no navegador.
•	Não enfraquecer os locks ou gates oficiais.
•	Preservar as telas homologadas e seus hashes, salvo processo formal de nova aprovação.
6. ORGANIZAÇÃO DOCUMENTAL
Manter e atualizar:
•	docs/README.md
•	docs/COMPARATIVO-GERAL.md
•	docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md
•	docs/erp-standardization/LOOP.md
•	docs/auditoria/
•	docs/archive/
Registrar as comparações, decisões, lacunas, substituições e exclusões.
7. EXECUÇÃO
Executar módulo por módulo e tela por tela, sem interromper a auditoria após uma única página.
Começar pelas referências recebidas e pelo layout principal da aplicação. Depois continuar pelos módulos na ordem definida no planejamento.
Validar cada alteração com os gates oficiais, CI, rotas e Preview Vercel.
Não declarar conclusão sem evidência. Não mesclar PRs sem autorização expressa do proprietário.
OBJETIVO FINAL: entregar um SYSNQRA ERP Industrial visualmente consistente, funcionalmente completo, seguro, organizado e comparável aos melhores padrões de ERP industrial, aproveitando as melhores soluções da Lovable sem perder as funcionalidades próprias do sistema.
[MODO DE EXECUÇÃO AUTÔNOMA — REPLICAR PADRÃO HOMOLOGADO SGQ]
ORDEM DE EXECUÇÃO — PADRONIZAÇÃO GLOBAL DO SYSNQRA ERP INDUSTRIAL
Repositório: plushbeauty/ERPSistemaIndustrial | Projeto Supabase: zsklkydlawgvwgnvxwwx

Aja exclusivamente como engenheiro executor. Não escreva introduções ou planos teóricos. Use os componentes recém-homologados `QualidadeEditorIT.tsx` e `ControleDocumentosListaMestra.tsx` como **molde oficial de UI, densidade e arquitetura** para todo o sistema.

## 1. MOLDE VISUAL OBRIGATÓRIO (EXTRAÍDO DAS TELAS HOMOLOGADAS)
Toda tela do sistema e o shell principal devem seguir rigorosamente este padrão:
- **Shell / Menu Principal (Referência Visual):**
  - **Barra Superior (`#123B50`):** Marca SYSNQRA ERP INDUSTRIAL à esquerda, divisor vertical + nome da empresa ativa (`Plastibor`), slogan central, busca global (`Pesquisar no sistema...`), sino de notificações com contador, avatar e identificação do usuário (`Nome` + `Perfil`) à direita.
  - **Menu Lateral (`#123B50`):** Largura fixa compacta, ícones Lucide à esquerda, submenu expansível com destaque ativo em `#087F9D` / `#2D8DB8` e card inferior fixo com Empresa Ativa, CNPJ e Ambiente (`Produção`).
- **Anatomia Interna das Páginas (`bg-[#F4F8FA]`, container `max-w-[1500px]`):**
  - **Breadcrumb superior:** `text-[10px] text-slate-500` com `ChevronRight`.
  - **Cabeçalho da Tela:** Ícone em caixa branca `border-slate-300 rounded-[3px] p-1.5 text-[#123B50]`, título `text-xl font-extrabold text-[#102E3E]`, subtítulo `text-xs text-slate-600` e badges de status em pílula (`rounded-full`) à direita.
  - **Abas Superiores (`role="tablist"`):** Container `rounded-[2px] border border-slate-300 bg-slate-100 p-0.5` com botões `min-h-[34px] flex-1 rounded-[2px] text-xs font-bold` (ativo: `bg-[#087F9D] text-white`; inativo: `bg-white text-[#123B50]`).
  - **Painéis e Títulos de Seção:** `rounded-[2px] border border-slate-300 bg-white` com título contendo barra lateral azul (`border-l-4 border-[#2D8DB8] pl-2`).
  - **Controles e Formulários:** Altura padrão `h-[30px]` (`rounded-[2px] border-slate-300 text-xs`), labels superiores em `text-[9px] font-bold text-slate-700`, botão primário `bg-[#087F9D] text-white` e secundário `border-slate-300 bg-white text-[#123B50]`.
  - **Tabelas / Grids:** Cabeçalho `bg-[#123B50] text-white h-[32px] text-[10px] font-bold`, linhas hover `hover:bg-sky-50`, badges de status em pílula e coluna `Ações` à direita com botões de ícone `h-7 w-7`.
  - **Rodapé Fixo de Ações (`footer.no-print`):** Fixo na base (`fixed inset-x-0 bottom-0 z-20 border-t border-slate-300 bg-white/95 backdrop-blur`), botão `Voltar` em pílula (`rounded-full bg-slate-100`) à esquerda e botões de ação/impressão/salvar à direita.
  - **Impressão (`@media print`):** Integração com `abrirRelatorio` (A4 controlado) e classes `.no-print` / `.print-only` sem cortes.

## 2. REGRA DE OURO PARA ARQUIVOS LOVABLE E DADOS REAIS
- Dos arquivos enviados da Lovable, extraia **APENAS** layout, ícones, hierarquia de painéis e organização de campos.
- **PROIBIDO** usar dados fictícios (`mock`), arrays estáticos ou lógica desconectada da Lovable.
- Preserve 100% dos contratos reais do Supabase (`erp_current_empresa_id()`, tabelas `erp_*`, RPCs e Storage) e resgate campos perdidos consultando `docs/archive/pending-pages` antes de substituir qualquer tela.

## 3. AUDITORIA E EXECUÇÃO CONTÍNUA (MÓDULO POR MÓDULO)
1. **Passo 1:** Padronizar o **Layout Principal (Barra Superior + Menu Lateral + Card de Empresa Ativa)** conforme a imagem de referência.
2. **Passo 2:** Atualizar `docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md` registrando os tokens exatos de `QualidadeEditorIT.tsx` e `ControleDocumentosListaMestra.tsx` como padrão visual oficial.
3. **Passo 3:** Auditar e atualizar cada módulo (`Cadastros`, `Produtos`, `Vendas`, `Compras`, `PCP`, `Produção`, `Estoque`, `Fiscal`, `Financeiro`, `RH`, `Qualidade`, `Relatórios`, `Configurações`), verificando rotas em `src/AppEntryV2.tsx`, completude de campos (comparado a `docs/COMPARATIVO-GERAL.md`) e impressão A4.
4. **Regra de Exclusão:** Nunca apagar arquivo antigo sem confirmar zero dependências em `AppEntryV2.tsx` e backup em `docs/archive/`.

## 4. PIPELINE DE VALIDAÇÃO OBRIGATÓRIO (ANTES DE CADA COMMIT)
Rode após cada módulo concluído:
`npm run type-check && npm run lint:check && npm run audit:all && npm run verify:lazy-imports && npm run verify-routes && npm run build`

- Corrija qualquer falha imediatamente antes de avançar para o próximo módulo.
- Registre cada entrega em `docs/erp-standardization/LOOP.md` e `docs/auditoria/`.
- **NÃO** faça merge de PRs sem autorização expressa.


---

## ADENDO — SHELL WINDOWS 11 E IMPRESSÃO A4 (ORDEM EXPRESSA 2026-12-13)

Este adendo prevalece sobre as descrições anteriores de barra superior, menu lateral e rodapé fixo que forem incompatíveis com a ordem do proprietário de 2026-12-13.

### Shell global
- Topbar única com 44px, fundo `#123B50` e texto branco.
- Esquerda: somente `ERP & SGQ INDUSTRIAL`.
- Centro: título dinâmico da rota atual, resolvido por `resolvePageIntro(pathname)?.title ?? menuLeafLabel ?? 'Central de Comando Industrial'`.
- Direita: data/hora, usuário consultado em `erp_usuarios` e ação Sair.
- Não renderizar `PageIntroCard` secundário, Menu ou busca no topo.
- Taskbar fixa inferior de 42px, fundo `#123B50`, contendo Menu e pesquisa à esquerda; notificações, Ajuda, empresa ativa e relógio à direita.
- Menu, pesquisa, notificações e Ajuda abrem seus painéis para cima da taskbar.
- Notificações consultam `erp_notificacoes_setor` com a empresa ativa obtida por `erp_current_empresa_id()`; RLS/escopo setorial existentes permanecem obrigatórios.
- Não usar botões flutuantes de Ajuda. Não criar uma segunda shell nem remover rotas ou modais dos tablets.

### Abas e estados ativos
- Ativo: fundo `#087F9D`, texto/ícones brancos e peso 700.
- Hover: `#0B6C86`.
- Proibido destaque laranja, amarelo ou dourado em abas, botões selecionados e links ativos.

### Rodapés e impressão
- Rodapés internos fixos ficam em `bottom-[42px]`; o conteúdo principal deve reservar espaço com `pb-24`.
- A4 padrão: `@page { size: A4 portrait; margin: 12mm 14mm; }`.
- A4 landscape somente quando a finalidade do relatório exigir e estiver explicitamente definida.
- Área útil A4 portrait: 182mm de largura por 273mm de altura.
- Contêineres de relatório usam `width:100%; max-width:182mm; margin:0 auto; box-sizing:border-box`; tabelas usam largura total, layout fixo e quebra de palavras.
- Etiquetas térmicas e formatos que não sejam A4 permanecem com suas dimensões específicas.

### Integridade
- Preservar Supabase real, empresa ativa, RLS/RBAC, rotas, modais setoriais, locks e gates oficiais.
- O componente legado duplicado `BarraWindows11` permanece aposentado; a taskbar é parte direta de `ERPHorizontalShell.tsx`.
- A validação final de CI e Preview deve estar verde antes de declarar a revisão concluída.
