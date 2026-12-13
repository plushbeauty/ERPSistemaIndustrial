# Auditoria de implementação — Shell, imagem principal, abas azuis e impressão A4

**Produto:** SYSNQRA ERP Industrial  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Branch de implementação:** `feat/shell-bottom-taskbar-a4-20261213`  
**Branch da PR #377:** `fix/sgq-pages-tablet-db-mainline-20261213`  
**Data:** 2026-12-13  
**Status:** CI P0 Full Release Gate aprovado no commit `54c66c0d582df0666a14cad54f5ac15871db1683`; Preview Vercel pendente por limite de builds (`build-rate-limit`); teste visual pendente.

## 1. Shell global

- `src/components/layout/ERPHorizontalShell.tsx`: topbar único de 44px com marca `ERP & SGQ INDUSTRIAL`, título dinâmico, data/hora, usuário consultado em `erp_usuarios` e saída.
- Menu e pesquisa de módulos movidos para a barra inferior fixa de 42px. O painel de módulos e submenus abre para cima e conserva os dados/ações existentes de `sectorTablet`, `moduleTablet` e `pcpTablet`.
- Sino consulta `erp_notificacoes_setor` com a empresa retornada por `erp_current_empresa_id()`; não usa dados simulados nem grava alterações ao abrir.
- Ajuda IA preservada e aberta pelo botão da taskbar. O painel usa `erp_ajuda_documentos` e a função `erp-ai-help`; o gatilho flutuante foi removido.
- Empresa ativa obtida de `erp_empresas`; relógio atualiza em tempo real.
- `PageIntroCard` removido da shell; não existe renderização de segundo card na barra superior.
- `<main>` reserva `pb-24`; rodapés fixos da Lista Mestra, Editor IT e sala RNC foram elevados para `bottom-[42px]`.
- Camadas do shell ficam abaixo dos modais tablet; topbar z-30 e taskbar z-40.

## 2. Rotas, bootstrap e Home

- `src/AppIndustrialV7.tsx` permanece como dashboard da rota index de `/pageprincipal`; o handler agora preserva destinos que já começam por `/pageprincipal/` em vez de redirecioná-los para a raiz.
- `src/AppBootstrap.tsx` foi restaurado: `/` e `/home` carregam a Home pública; login, login de operador, cadastro Master e área autenticada mantêm seus caminhos e o `AccessGate`.
- `src/main.tsx` foi saneado: removido conteúdo textual solto que estava anexado após a inicialização do bootstrap.
- `src/PublicIndustrialHome.tsx` usa a imagem existente `public/images/principal.png` como hero estático; carrossel e botão flutuante de Ajuda removidos. Não foi criada pasta de referência ou pasta “Love”.
- `AppEntryV2` mantém as rotas SGQ: `qualidade/lista-mestre` renderiza `ControleDocumentosListaMestra`; `qualidade/editor-it` passa pelo wrapper `EditorDocumentoSGQ`, que renderiza `QualidadeEditorIT`.
- O catálogo `src/components/quality/qualityTabletModules.ts` já contém Lista Mestra e Instruções de Trabalho nas rotas canônicas; não foram criados cards ou rotas duplicados.

## 3. Banco de dados e segurança — leitura somente

Verificação executada no projeto Supabase `zsklkydlawgvwgnvxwwx`. Nenhuma tabela, policy, RPC, bucket, migration ou dado foi alterado.

| Objeto | RLS | Políticas / comportamento verificado |
|---|---:|---|
| `erp_documentos_qualidade` | Ativo | 4 políticas: SELECT, INSERT, UPDATE e DELETE via RBAC |
| `erp_documentos_qualidade_anexos` | Ativo | 4 políticas: SELECT, INSERT, UPDATE e DELETE via RBAC |
| `erp_qualidade_documentos_editor` | Ativo | SELECT; gravação delegada à RPC |
| `erp_qualidade_documentos_revisoes` | Ativo | SELECT; gravação delegada à RPC |
| `erp_notificacoes_setor` | Ativo | SELECT/INSERT/UPDATE tenant-scoped e setor-scoped |

- `erp_current_empresa_id()` está disponível como função SECURITY DEFINER.
- `erp_salvar_revisao_documento` recebe os oito parâmetros, incluindo `p_motivo`, e delega a `private.erp_salvar_revisao_documento_impl`.
- A implementação privada é SECURITY DEFINER e valida sessão autenticada, empresa ativa, usuário ERP ativo/não excluído e perfil de Qualidade/Admin antes de gravar; também bloqueia colisão concorrente por empresa/código.
- O bucket `erp-qualidade-anexos` existe e está privado (`public=false`).
- A política SELECT das notificações verifica empresa ativa ou Master e setor de destino; o painel apenas lê notificações, sem marcar como lidas automaticamente.

## 4. Abas e botões ativos

- `erp-active-gold-20261101.css` agora define o contrato azul SGQ: fundo `#087F9D`, hover `#0B6C86`, texto/ícones brancos e peso 700.
- Tokens de estados ativos da camada `erp-industrial-ds`, sidebar RH, FMEA e QuickAccessRail foram alinhados ao azul. O arquivo antigo mantém o caminho de importação, mas não contém mais os valores dourados.
- Novo stylesheet global é carregado depois das demais camadas para garantir a precedência do contrato ativo em telas internas e públicas.

## 5. Impressão A4

- `src/lib/report/abrirRelatorio.tsx` configura a raiz do relatório com largura 100%, máximo 182mm, margem automática e `box-sizing:border-box`.
- `src/lib/report/documento.ts` documenta a área imprimível A4 retrato de 182 × 273mm.
- Padrão retrato: `@page { size: A4 portrait; margin: 12mm 14mm; }`.
- Relatórios que já exigiam paisagem continuam A4 landscape, com a mesma margem; a largura máxima imprimível é 269mm.
- Tabelas dos contêineres de relatório usam largura 100%, `table-layout:fixed` e quebra de palavras.
- Telas revisadas: CEP, RNC/Ishikawa, Separação de Estoque, Pedido de Compras, Dashboard Comercial, Paradas de Máquina, Sala RNC, Certificado de Qualidade, Documentos de Qualidade, Produtos/Vendas Industrial, Editor IT e Controle de Processo da Injetora.
- Etiquetas térmicas preservam suas dimensões próprias; não foram convertidas para A4.

## 6. Locks e gates

- Manifesto oficial sincronizado com os hashes Git reais das telas alteradas, com revisão e data de autorização.
- Hashes estáticos das telas oficiais atualizados em `verify-official-screens-lock.mjs`; o lock não foi desativado.
- Contratos de shell, Ajuda, Home e Tablet Qualidade atualizados para exigir a nova interface e preservar rotas, autenticação, RLS/RBAC e modais.
- Nenhum gate foi removido ou transformado em sucesso artificial.

## 7. Validação ainda necessária

**P0 Full Release Gate — PASS no commit `54c66c0d582df0666a14cad54f5ac15871db1683`:** TypeScript, ESLint, auditorias global/brutal/interações, lazy imports, build de produção, rotas, regressão do Tablet Qualidade, contrato da shell, logo/assets, lock oficial da UI e política sem bypass. O lock oficial registrou 43 telas travadas, 84 antigas banidas e 236 telas alcançáveis.

**Pendente:** Preview Vercel não foi criado para esse SHA porque o check retornou `build-rate-limit`; a URL anterior não foi localizada pelo endpoint da equipe. Teste visual/autenticado de navegação, notificações, Ajuda IA, tablets e impressão ainda depende de um Preview válido.

Esta auditoria não declara o sistema globalmente concluído nem substitui a auditoria funcional de todas as páginas e pastas. Nenhum arquivo antigo foi excluído sem comparação integral de funcionalidades, rotas e dependências.
