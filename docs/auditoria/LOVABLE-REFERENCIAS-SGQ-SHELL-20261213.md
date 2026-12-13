# Auditoria das referências Lovable — Qualidade e shell principal

**Data:** 2026-12-13  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Branch:** `feat/lovable-sgq-reference-20261213`  
**Referências originais preservadas:** `docs/references/lovable/`

## 1. Arquivos recebidos e decisão

Foram recebidos dois arquivos de telas internas:
- `ControleDocumentosListaMestra.tsx`
- `QualidadeEditorIT.tsx`

Os dois originais foram preservados integralmente em `docs/references/lovable/`. Não foram adicionados como novas rotas de produção, para evitar duplicar as telas oficiais. Os recursos úteis foram integrados às páginas oficiais depois de comparar seus contratos com as migrations do SYSNQRA.

Não foi recebido o layout geral da Lovable com menu principal, cabeçalho e usuário. A comparação visual do shell com Lovable permanece pendente até o proprietário enviar o arquivo equivalente (App/Layout/Sidebar/Header) ou captura de tela.

## 2. Organização canônica

As três páginas ativas do fluxo foram movidas para `src/modules/qualidade/`:
- `ControleDocumentosListaMestra.tsx`
- `QualidadeEditorIT.tsx`
- `EditorDocumentoSGQ.tsx`

As rotas não mudaram:
- `/pageprincipal/qualidade/lista-mestre`
- `/pageprincipal/qualidade/editor-it`

O editor continua aceitando `?codigo=...` para abrir documento existente. As duas rotas permanecem envolvidas por `QualityPlanGate`. Os imports do roteador e o manifesto oficial foram atualizados. Os arquivos antigos em `src/pages/qualidade/` foram removidos somente após verificar as novas versões e apontar o roteador para o módulo.

Não foi encontrada uma pasta de Qualidade com alternativas de telas em `docs/archive/pending-pages/`. Portanto, não havia versão arquivada equivalente para substituir.

## 3. Integração da Lista Mestra

### Recursos de referência aproveitados
- Árvore GED por setor e tipo.
- Abas de lista, árvore, anexos e atalhos para rotinas internas.
- Filtros, visualização de documento, edição e impressão.
- Contador e estado vazio.

### Correções de integridade
- A consulta anterior usava limite fixo de 2.000 registros. Agora documentos e anexos usam `fetchAllPages` com contagem exata e intervalos.
- A empresa ativa vem de `erp_current_empresa_id()`; as consultas mantêm `empresa_id`.
- A listagem apresenta 25 registros por página e mantém filtros por texto, setor e status.
- O nome da empresa é obtido do cadastro real em `erp_empresas`.
- O texto “ISO 9001:2015 Homologado” foi removido: a UI não deve afirmar certificação/homologação sem evidência formal.
- Controles principais alinhados ao alvo global de 34px e azul de ação `#2D8DB8`.
- As ações de visualizar, editar, imprimir e a rota da Lista Mestra A4 foram preservadas.

## 4. Integração do Editor IT

### Recursos de referência aproveitados
- Cabeçalho controlado do documento.
- Seções estruturadas do procedimento.
- Fluxograma/anexos e logotipo.
- Histórico de revisões, aprovação, cópia local e impressão A4.
- Formatação do conteúdo e duplicação do documento.

### Correções de integridade
- A empresa ativa é obtida por `erp_current_empresa_id()`.
- A rota sem parâmetro `codigo` agora abre um documento novo em branco. Antes, a ausência do parâmetro podia carregar o documento mais recente da empresa e induzir edição acidental.
- A rota com `codigo` carrega apenas o documento daquele código e empresa.
- O histórico de revisões usa `fetchAllPages`, sem limite fixo de 100.
- O nome da empresa/unidade é dinâmico; o valor fixo “Plastibor · Matriz” foi removido.
- A função de salvar recebe os oito argumentos da RPC existente `erp_salvar_revisao_documento`.
- Foi incluído o campo “Motivo da alteração”, ligado a `p_motivo` e à coluna `motivo_alteracao`, para que o histórico não dependa de texto genérico.
- A duplicação gera um código inicial exclusivo e verifica colisão antes de salvar.
- Limites de upload no cliente: logotipo 5 MB; fluxograma/evidência 20 MB.
- Os prazos “2 anos” e “treinamento anual” da referência foram removidos como regras fixas: as migrations consultadas não estabelecem essas periodicidades. A vigência permanece dependente da aprovação SGQ.
- O cabeçalho de impressão não contém a marca antiga Plastibor.
- Controles principais ajustados a 34px.

## 5. Contratos de banco e segurança conferidos

### Tabelas/RPCs
- `erp_qualidade_documentos_editor`
- `erp_qualidade_documentos_revisoes`
- `erp_documentos_qualidade`
- `erp_documentos_qualidade_anexos`
- `erp_salvar_revisao_documento`
- `erp_ativar_revisao_documento`

### Evidência nas migrations
- `20260927240000_sgq_documentos_editor_it.sql`: tabelas do editor e revisões, RLS tenant-scoped e RPC inicial.
- `20261010120000_sgq_ged_revision_lifecycle.sql`: bloqueio de sessão/empresa, usuário ERP ativo, serialização de revisão e RPC com search_path controlado.
- `20261010130000_sgq_ged_revision_approval.sql`: aprovação restrita a responsáveis de Qualidade ou administradores, com escopo de empresa.
- `20261010172051_sgq_documentos_revisao_anexos_workflow.sql`: RPC de oito argumentos, validação do prefixo dos arquivos, usuário ativo e perfil autorizado; salvar cria revisão em análise.
- `20261010172319_sgq_revision_rpcs_private_impl.sql`: implementação privada das RPCs e wrappers públicos com execução autenticada.
- `20261103111000_storage_buckets_anexos_qualidade_e_documentos_v1.sql`: bucket privado e policies de Storage com prefixo da empresa.

Nenhuma migration, policy, tabela ou RPC foi alterada nesta revisão. A tela não tenta aprovar a revisão por conta própria: a transição continua no fluxo oficial de aprovação.

## 6. Benchmark externo — o que se aplica a estas telas

### Odoo
- **Documents:** árvore de pastas e seções All, Company, My Drive, Shared with me, Recent e Trash; permissões por pasta/arquivo, busca e histórico de comunicação (chatter).
- **Quality:** pontos de controle, alertas, equipes, worksheets, relatórios e integração dos checks com Manufacturing e Inventory.

### ERPNext
- **Quality Inspection:** inspeções Incoming, Outgoing e In Process; templates com parâmetros e critérios; tamanho de amostra; responsáveis por inspeção/verificação; leituras numéricas, não numéricas e fórmulas; resultado Accepted/Rejected e configuração para bloquear ou apenas avisar quando houver rejeição.
- **Quality Management:** templates, não conformidades, rastreabilidade por lote, qualidade de fornecedores e relatórios.

### Comparação e lacunas
- A Lista Mestra SYSNQRA agora cobre árvore, pesquisa, setor/status, paginação, anexos, visualização, edição e impressão. Ainda não há evidência nesta tela de áreas pessoais/compartilhadas/Recent/Trash com permissões por pasta equivalentes ao Odoo; isso deve ser avaliado no GED completo antes de implementar.
- O Editor IT cobre revisão, conteúdo estruturado, anexos, histórico, motivo da alteração, aprovação e impressão. A aprovação permanece separada do ato de salvar, como exige o fluxo do banco.
- A integração de inspeções por recebimento, expedição e ordem de produção pertence às rotinas de inspeção/PCP/estoque, não deve ser simulada dentro do editor IT.
- A comparação acima é de capacidade funcional documentada, não afirma equivalência integral de produto.

**Fontes oficiais:**
- Odoo Documents 19.0: https://www.odoo.com/documentation/19.0/applications/productivity/documents.html
- Odoo Quality: https://www.odoo.com/app/quality-features
- Odoo Quality Alerts 18.0: https://www.odoo.com/documentation/18.0/applications/inventory_and_mrp/quality/quality_management/quality_alerts.html
- ERPNext Quality Inspection: https://docs.frappe.io/erpnext/quality-inspection
- ERPNext Quality Management: https://docs.frappe.io/erpnext/quality-management

## 7. Auditoria do layout principal SYSNQRA — referência Lovable pendente

O shell ativo é `src/components/layout/ERPHorizontalShell.tsx`, aplicado a partir do roteamento em `src/AppEntryV2.tsx`. O arquivo `src/components/layout/ERPHeader.tsx` existe separadamente, mas não é o cabeçalho renderizado pelo `ERPHorizontalShell`.

### O que o shell atual já possui
- Menu principal estilo Windows com grupos e submenus.
- Pesquisa de módulos/rotinas.
- Nome do usuário autenticado, data/hora e botão Sair.
- Filtro visual de itens conforme nível/perfil.
- Painéis flutuantes/tablets dos módulos e ajuda contextual.
- Consulta da empresa ativa por `erp_current_empresa_id()`.

### Lacunas visuais confirmadas no código
- A barra superior está definida com 48px.
- O nome da empresa é carregado, mas é usado no título do navegador e não aparece como identificação visível na barra principal.
- Em telas estreitas, o nome do usuário e o relógio são ocultados.
- Não há uma barra de tarefas inferior persistente no JSX. Isso é intencional no contrato aprovado atual: a antiga barra Windows 11 inferior foi removida e não deve ser restaurada sem uma nova autorização específica.
- A referência visual Lovable do menu/cabeçalho/usuário não foi enviada; portanto, não se deve redesenhar o shell antes de comparar com o arquivo ou screenshot correto.

### Arquivo que falta para concluir a comparação
Enviar o componente principal da Lovable (normalmente `App.tsx`, `Layout.tsx`, `Sidebar.tsx`, `Header.tsx` e CSS correspondente) ou uma captura de tela completa que mostre menu, cabeçalho, nome do usuário, empresa e navegação.

## 8. Validação e pendências

- Manifesto atualizado com hashes Git reais das duas telas oficiais.
- Rotas preservadas e imports apontados para `src/modules/qualidade/`.
- Versões antigas removidas depois da confirmação dos novos caminhos.
- Locks oficiais não foram desativados.
- Não foram feitas alterações em dados de produção.
- CI, `verify:official-screens-lock`, `verify:approved-ui-lock`, `verify:production` e Preview Vercel ainda precisam passar no commit final desta branch.
- Teste visual autenticado e fluxo real de salvar/aprovar documento permanecem pendentes; não declarar homologação funcional completa até esses testes.


## 9. Verificação somente-leitura no Supabase conectado

Projeto consultado: `ERPIndustrial-arch` (`zsklkydlawgvwgnvxwwx`), estado `ACTIVE_HEALTHY`. A introspecção foi somente leitura; nenhuma linha ou schema foi alterado.

### Estado RLS observado no banco remoto
| Tabela | RLS | FORCE RLS |
|---|---:|---:|
| `erp_documentos_qualidade` | Ativo | Ativo |
| `erp_documentos_qualidade_anexos` | Ativo | Não |
| `erp_qualidade_documentos_editor` | Ativo | Não |
| `erp_qualidade_documentos_revisoes` | Ativo | Não |

- As tabelas de Lista Mestra e anexos têm policies de SELECT/INSERT/UPDATE/DELETE que verificam empresa ativa e permissões `quality.read/create/update/approve`; a policy de DELETE usa `quality.update`, não uma permissão `quality.delete`. A Lista Mestra não expõe exclusão. Registrar essa divergência para revisão antes de criar qualquer função de exclusão.
- As tabelas do editor e histórico têm policies de SELECT limitadas à empresa ativa (ou master). Não têm policies diretas de escrita no resultado consultado; a gravação/aprovação ocorre pelas RPCs públicas que encaminham às implementações privadas.
- `public.erp_salvar_revisao_documento` tem oito argumentos e encaminha para `private.erp_salvar_revisao_documento_impl`. A implementação privada é `SECURITY DEFINER`, verifica `auth.uid()`, empresa ativa, usuário ERP ativo, perfil Qualidade/Admin e prefixo de empresa nos caminhos de logotipo/anexo; também serializa revisão por empresa/código.
- `public.erp_ativar_revisao_documento` encaminha para `private.erp_ativar_revisao_documento_impl`, também `SECURITY DEFINER`; verifica empresa, usuário ativo, perfil Qualidade/Admin, revisão mais recente e arquivo original anexado antes de marcar a revisão como vigente.
- As policies de Storage do bucket `erp-qualidade-anexos` limitam a pasta inicial à empresa ativa; INSERT/UPDATE/DELETE ainda exigem usuário ERP ativo e perfil Qualidade/Admin.
- As colunas efetivas no banco confirmam `motivo_alteracao` no editor e no histórico, além dos campos usados pelas telas.

**Condição operacional importante:** salvar cria uma revisão `EM_REVISAO`; não aprova automaticamente. A RPC de ativação exige que a revisão tenha um arquivo anexado. O usuário deve anexar o documento original antes de solicitar a aprovação no GED.

A verificação de catálogo/RLS não substitui um teste autenticado de gravação com usuário autorizado. Esse teste permanece pendente no Preview, sem escrever dados em produção.


O componente separado `src/components/layout/ERPHeader.tsx` exibe nome da empresa e usuário, mas não é importado pelo shell ativo. Antes de reutilizá-lo, revisar sua consulta direta a `erp_usuarios` para alinhá-la ao contrato atual de sessão/empresa ativa e usuário ERP ativo. O candidato principal para comparação visual com a Lovable é `src/components/layout/ERPHorizontalShell.tsx`; o arquivo de rotas que o envolve é `src/AppEntryV2.tsx`.
