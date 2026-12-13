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
## PRIORIDADE 0 — ATUALIZAÇÃO DO SHELL PRINCIPAL (`src/components/layout/ERPHorizontalShell.tsx`)
Antes de alterar qualquer tela interna, inspecione `src/components/layout/ERPHorizontalShell.tsx` e `src/pages/PagePrincipal.tsx` e aplique o layout oficial do SYSNQRA ERP Industrial:

1. **Barra Superior (`bg-[#123B50] text-white h-[54px]`):**
   - **Esquerda:** Logotipo/Marca `SYSNQRA ERP INDUSTRIAL` + divisor vertical (`border-white/20`) + Nome Fantasia da empresa ativa carregada de `erp_empresas` (ex.: `Plastibor`).
   - **Centro:** Slogan institucional (`Gestão integrada. Produção mais eficiente.`) e campo de busca rápida no menu/módulos (`Pesquisar no sistema...`).
   - **Direita:** Sino de notificações reais, avatar com iniciais, nome completo e cargo/perfil do usuário carregado de `erp_usuarios`.

2. **Menu Lateral Fixo (`bg-[#123B50] text-slate-200 w-[235px]`):**
   - Navegação completa por módulos (`Início`, `Cadastros`, `Produtos`, `Vendas`, `Compras`, `PCP`, `Produção`, `Estoque`, `Fiscal`, `Financeiro`, `RH`, `Qualidade`, `Relatórios`, `Configurações`) usando ícones `lucide-react` e submenus expansíveis.
   - Item ativo destacado com `bg-[#087F9D] text-white font-bold`.
   - **Rodapé Fixo da Sidebar:** Card escuro (`bg-[#0D2B3B] border border-white/10 rounded-[4px] p-2.5`) exibindo ponto verde de status, Razão Social/Nome da Empresa, CNPJ formatado (`erp_empresas.cnpj`) e `Ambiente: Produção`.
   - **Responsividade:** Recolhível em telas menores/tablet sem perder acesso às rotas.

3. **Preservação de Segurança e Rotas:**
   - Manter 100% dos links canônicos `/pageprincipal/...` já mapeados em `src/AppEntryV2.tsx` e o isolamento por `empresa_id`.
   - Não alterar telas públicas (`PublicIndustrialHome.tsx`, `IndustrialLoginDirect.tsx`).
[MODO DE EXECUÇÃO AUTÔNOMA — ZERO CONVERSA FIADA]
ORDEM DE EXECUÇÃO — PADRONIZAÇÃO VISUAL E FUNCIONAL GLOBAL DO SYSNQRA ERP INDUSTRIAL
Repositório: plushbeauty/ERPSistemaIndustrial | Projeto Supabase: zsklkydlawgvwgnvxwwx

Aja exclusivamente como engenheiro executor. Não escreva introduções, resumos teóricos ou pedidos de confirmação. Execute, valide com os comandos reais do repositório e comite em lotes atômicos por módulo.

## 1. REFERÊNCIAS HOMOLOGADAS (MOLDE OFICIAL DO SISTEMA)
Os três arquivos abaixo representam o **padrão visual, estrutural e funcional oficial** do SYSNQRA ERP Industrial e devem servir como molde obrigatório para todo o sistema:
- `src/AppIndustrialV7.tsx` (Abertura do Painel Industrial com breadcrumb, cabeçalho `border-top: 3px solid #123b50`, atalhos rápidos e workspace)
- `src/pages/QualidadeListaMestre.tsx` (Abas `role="tablist"`, árvore lateral GED, barra de filtros compacta, tabela com cabeçalho `#123B50`, badges em pílula e rodapé fixo)
- `src/pages/qualidade/QualidadeEditorIT.tsx` (Formulário compacto `h-[30px]`, seções com barra lateral `#2D8DB8`, ações consolidadas e relatório A4 controlado)

## 2. PRIORIDADE 0 — SHELL PRINCIPAL E ABERTURA PÓS-LOGIN
1. **Instalar/Conferir `src/AppIndustrialV7.tsx`:** Garantir que o arquivo homologado enviado esteja ativo na rota `/pageprincipal` (`index`).
2. **Padronizar o Shell (`src/components/layout/ERPHorizontalShell.tsx` e `src/pages/PagePrincipal.tsx`):**
   - **Barra Superior (`bg-[#123B50] text-white h-[54px]`):** Marca `SYSNQRA ERP INDUSTRIAL` à esquerda, divisor vertical + Nome Fantasia da empresa ativa (`erp_empresas`), slogan central (`Gestão integrada. Produção mais eficiente.`), campo de busca global (`Pesquisar no sistema...`), notificações com contador, avatar e identificação do usuário (`Nome` + `Perfil` de `erp_usuarios`) à direita.
   - **Menu Lateral Fixo (`bg-[#123B50] text-slate-200 w-[235px]`):** Todos os módulos (`Início`, `Cadastros`, `Produtos`, `Vendas`, `Compras`, `PCP`, `Produção`, `Estoque`, `Fiscal`, `Financeiro`, `RH`, `Qualidade`, `Relatórios`, `Configurações`) com submenus expansíveis, item ativo em `bg-[#087F9D] text-white font-bold`, e **card fixo na base** exibindo ponto verde, Empresa Ativa, CNPJ (`erp_empresas.cnpj`) e `Ambiente: Produção`.
   - **Responsividade:** Menu lateral recolhível em telas menores/tablet sem perder acesso às rotas canônicas `/pageprincipal/...` de `src/AppEntryV2.tsx`.

## 3. REGRA DE OURO PARA TELAS LOVABLE E INTEGRIDADE DE DADOS
- Dos arquivos enviados da Lovable, utilize **EXCLUSIVAMENTE** a camada visual (layout, ícones, hierarquia de painéis, abas e organização de campos).
- **PROIBIDO** usar dados fictícios (`mock`), arrays estáticos ou lógica desconectada da Lovable.
- Toda leitura, filtro e CRUD deve usar **100% os contratos reais do Supabase** (`erp_current_empresa_id()`, tabelas `erp_*`, RPCs e Storage).
- Antes de alterar qualquer tela, inspecione também `docs/archive/pending-pages` e `docs/COMPARATIVO-GERAL.md` para resgatar campos ou ações faltantes.
- Nunca crie páginas duplicadas e nunca exclua um arquivo antigo sem confirmar zero dependências em `src/AppEntryV2.tsx` e backup em `docs/archive/`.

## 4. TOKENS VISUAIS OBRIGATÓRIOS
- **Paleta:** Azul institucional `#123B50`, Azul de ação `#087F9D` / `#2D8DB8`, Fundo `#F4F8FA`, Bordas `#D6E0E7` / `border-slate-300`.
- **Controles:** Altura uniforme `h-[30px]` em inputs, selects e botões de ação; `min-h-[34px]` nas abas superiores (`role="tablist"`).
- **Rodapé Fixo e Impressão:** Barra inferior fixa (`fixed inset-x-0 bottom-0`) com botão `Voltar` em pílula (`rounded-full`) à esquerda e ações/impressão A4 (`abrirRelatorio`) à direita, com `@media print` limpo.

## 5. EXECUÇÃO CONTÍNUA E PIPELINE DE VALIDAÇÃO
Percorra **módulo por módulo e tela por tela** sem interromper após uma única página. Antes de cada commit, execute obrigatoriamente:
`npm run type-check && npm run lint:check && npm run audit:all && npm run verify:lazy-imports && npm run verify-routes && npm run build`

- Corrija qualquer erro imediatamente antes de prosseguir.
- Atualize `docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md`, `docs/erp-standardization/LOOP.md` e `docs/auditoria/` com o registro de cada módulo atualizado.
- **NÃO** faça merge de PRs sem autorização expressa do proprietário.

