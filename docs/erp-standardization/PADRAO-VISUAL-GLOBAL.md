# PADRÃO VISUAL GLOBAL — SYSNQRA ERP INDUSTRIAL

**Revisão:** REV-PADRAO-VISUAL-GLOBAL-20261213-01  
**Data:** 2026-12-13  
**Escopo:** shell autenticado, navegação, abas/seleções e impressão de relatórios A4.  
**Regra de segurança:** alterações visuais não podem alterar rotas canônicas, consultas Supabase, RPCs, RLS, RBAC, isolamento por `empresa_id`, nem enfraquecer os locks oficiais.

## 1. Identidade e paleta

- Navy institucional: `#123B50`.
- Azul de estado ativo: `#087F9D`.
- Fundo de superfície: `#F4FBFD`.
- Borda: `#D3E3EA`.
- Hover inativo: `#EDF7FA`.
- Texto em estado ativo: `#FFFFFF`, peso 700.
- Laranja/amarelo/dourado é reservado a badges semânticos de alerta/aviso. Nunca usar em abas, seletores de navegação ou botões de ação.

## 2. Contrato de abas e navegação

- Ativo: fundo `#087F9D`, borda azul, texto branco, peso 700.
- Inativo: fundo branco, texto `#123B50`, borda `#D3E3EA`.
- Hover inativo: fundo `#EDF7FA`, texto navy.
- Aplicar a `[role=tab][aria-selected=true]`, Radix `data-state=active` e classes ativas dos módulos sem recolorir badges de status.
- Não aplicar regra genérica a qualquer classe `.active` sem limitar a navegação/aba.

## 3. Shell e barra de tarefas

- Barra superior única: fundo `#123B50`, texto branco; marca `ERP & SGQ INDUSTRIAL`, título derivado da rota, data/hora, usuário do cadastro `erp_usuarios` e logout.
- Barra inferior fixa: `inset-x-0 bottom-0`, 40px, navy e texto branco.
- Menu e busca de módulos ficam na barra inferior; menu abre para cima.
- Sino apresenta contadores reais das pendências `erp_alertas_sistema` para a empresa retornada por `erp_current_empresa_id()`; a leitura permanece sob RLS.
- Ajuda é acionada pelo botão da barra inferior e abre o drawer `GlobalHelp`; não há botão flutuante sobre tabelas/rodapés.
- Empresa ativa e relógio são exibidos na barra inferior.
- Área de trabalho reserva espaço inferior; rodapés de ação fixos ficam acima da barra (`bottom: 40px`).
- Não criar rotas alternativas nem alterar o mapeamento canônico de `src/AppEntryV2.tsx`.

## 4. Impressão A4

- Padrão: `@page { size: A4 portrait; margin: 12mm 14mm 12mm 14mm; }`.
- Área útil retrato: largura máxima de 182mm; container com `width:100%; max-width:182mm; margin:0 auto; box-sizing:border-box`.
- Paisagem somente em relatórios explicitamente largos; área útil horizontal máxima de 269mm, com as mesmas margens.
- Tabelas: `width:100%; table-layout:fixed; word-wrap:break-word; overflow-wrap:anywhere`.
- Evitar quebras dentro de cabeçalhos, linhas pequenas e blocos de assinatura; repetir cabeçalho de tabela.
- Ocultar shell, menus, taskbar, ajuda, botões e ações com `.no-print` / `print:hidden`.
- Forçar cores necessárias ao documento com `-webkit-print-color-adjust:exact` e `print-color-adjust:exact`.
- Etiquetas térmicas e formatos de impressora não-A4 conservam suas dimensões físicas próprias; não aplicar margens A4 a eles.

## 5. Preservação e validação

- Não usar dados fictícios, mocks, service_role no navegador ou consultas sem escopo de empresa.
- Não remover/desativar `verify:official-screens-lock`, `verify:approved-ui-lock`, `verify:production` ou gates equivalentes.
- Toda alteração em tela protegida exige atualização autorizada do manifesto/hash real e revisão correspondente; nunca inserir hash inventado.
- Pipeline obrigatório: `npm run type-check && npm run lint:check && npm run audit:all && npm run verify:lazy-imports && npm run verify-routes && npm run build`.
- Não mesclar PR sem autorização expressa do proprietário.
