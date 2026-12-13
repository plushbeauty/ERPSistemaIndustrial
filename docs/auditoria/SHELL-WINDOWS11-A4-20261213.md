# Auditoria de execução — Shell Windows 11, Home e A4

**Data:** 2026-12-13  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Branch:** `feat/shell-windows11-a4-20261213`  
**Status:** alterações implementadas; validação final de CI/Preview pendente.

## 1. Shell global

- `src/components/layout/ERPHorizontalShell.tsx`: topbar 44px navy com marca, título da rota, data/hora, usuário e sair; taskbar 42px fixa com Menu, pesquisa, notificações, Ajuda, empresa e relógio.
- A pesquisa e os painéis abrem acima da taskbar.
- Menu e rotas existentes mantidos; nenhuma tabela de rotas ou ação `sectorTablet`, `moduleTablet` ou `pcpTablet` foi removida.
- O nome do usuário vem de `erp_usuarios`; empresa ativa vem de `erp_current_empresa_id()` e `erp_empresas`.
- Notificações usam `erp_notificacoes_setor`, escopo por `empresa_id`, expiração e realtime. A consulta é somente leitura; não marca notificações como lidas.
- RLS do banco confirmado ativo, com policy SELECT `erp_notificacoes_setor_select_tenant_sector`, escopada por empresa e setor de destino. Nenhuma policy foi alterada.

## 2. Home e bootstrap

- `public/images/principal.png` existe na árvore do repositório.
- A imagem foi conectada a `src/PublicIndustrialHome.tsx` e `src/AppIndustrialV7.tsx`, sem criar cópia ou pasta de referências.
- O carrossel da Home pública referenciava caminhos de imagens que não constavam no repositório; foi substituído pela imagem estática aprovada.
- `AppIndustrialV7` agora encaminha destinos já canônicos `/pageprincipal/*` sem redirecioná-los para a raiz.
- `src/AppBootstrap.tsx` teve seu trecho final restaurado de uma versão íntegra anterior, preservando AccessGate e rotas públicas/autenticadas.
- `src/main.tsx` teve o texto estranho colado após a inicialização removido.

## 3. Ajuda e abas

- Removido o botão flutuante da shell, do componente `GlobalHelp.tsx` e da Home pública.
- Ajuda contextual passa a ser acionada pela taskbar.
- Estados ativos de abas, botões e links padronizados para `#087F9D`, hover `#0B6C86`, texto branco e peso 700; FMEA, PCP, RH, navegação de workspace e menu do shell alinhados.
- Regra dourada da sidebar ativa no CSS premium substituída por azul SGQ.

## 4. Rodapés e impressão

- Rodapés fixos de `QualidadeEditorIT.tsx`, `ControleDocumentosListaMestra.tsx` e `sala-rnc.tsx` ajustados para `bottom-[42px]`; áreas principais reservam `pb-24`.
- Padrão A4 portrait: margem 12mm vertical e 14mm horizontal.
- Relatórios landscape mantêm orientação explicitamente definida, com as mesmas margens.
- `SynqraRelatorioA4` suporta `orientacao: 'portrait' | 'landscape'`, pagina por área útil 182×273mm ou 269×186mm e aplica `@page` 12mm/14mm; PCP Injetora e CEP declaram landscape. Tabelas usam `table-layout:fixed` e quebra de palavras.
- Folhas A4 próprias de PCP e Fichas de Processo receberam limites de largura, box-sizing e tabelas fixas.
- Impressão térmica/etiquetas permanece fora do padrão A4.

## 5. Integridade e validação

- 30 entradas do manifesto oficial foram sincronizadas com os blobs SHA reais da branch.
- Nenhuma rota, tabela, RPC, migration, policy RLS, bucket ou dado de produção foi alterado.
- Nenhum arquivo foi excluído.
- Nenhuma pasta local de referência Lovable foi criada.
- Gates oficiais e Preview Vercel ainda precisam concluir no SHA final; não declarar homologação visual até realizar testes autenticados de Menu, pesquisa, notificação por setor, tablets, imagem e impressão.
