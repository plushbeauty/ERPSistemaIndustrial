# Revisão individual — Qualidade / Tablet SGQ

- **Repositório:** `plushbeauty/ERPSistemaIndustrial`
- **Branch:** `fix/qualidade-tablet-catalogo-visual-20261211`
- **Data:** 2026-12-11
- **Base:** `ba29da1f405e2721db3208dd9839f1bf28228c4d`
- **Escopo:** 17 arquivos TSX em `src/pages/qualidade` (incluindo a subpasta) e 21 telas de Qualidade relacionadas que permanecem em `src/pages`.

## Resultado da central e tablet

A entrada setorial já usava `src/components/quality/qualityTabletModules.ts` por meio de `src/components/tablet/qualidade.ts`; o painel legado `src/pages/QualidadeCentralTablet.tsx` mantinha uma lista independente de 23 atalhos. A central legada foi ligada ao mesmo catálogo de 38 módulos, mantendo os indicadores reais do SGQ, filtros por categoria, badges de PCP/Retido e links desabilitados quando um item não possuir rota.

O modal setorial em `src/components/tablet/SectorTabletModal.tsx` continua sendo a entrada flutuante do shell. O CSS foi convertido para a paleta clara institucional: fundo `#F4FBFD`, painéis brancos, bordas `#D3E3EA`, texto `#123B50` e azul `#2D8DB8`. O modal mantém acessibilidade, foco, fechamento por Escape, responsividade e rolagem.

## Revisão dos 17 arquivos de `src/pages/qualidade`

| Arquivo | Conferência estática |
|---|---|
| `CEP.tsx` | Consulta com escopo `empresa_id`; relatório A4; rota de CEP registrada e protegida por `QualityPlanGate`. |
| `ControleDocumentosListaMestra.tsx` | Wrapper da Lista Mestra/Documentos; mantém abas e navegação para a tela documental compartilhada; rota protegida. |
| `EditorDocumentoSGQ.tsx` | Wrapper de `QualidadeEditorIT`; links para GED e Lista Mestra; rota protegida. |
| `FmeaPlanoControle.tsx` | Página única do trio APQP; rotas FMEA, Plano de Controle e Mapa de Processo continuam apontando para a mesma origem. |
| `GEDDocumentos.tsx` | Consultas por empresa e verificações explícitas de permissão; revisão, anexos e relatório preservados. |
| `MetrologiaIndustrial.tsx` | Composição da central de metrologia com alerta de vencimento; rota protegida. |
| `QualidadeAssinaturaIT.tsx` | Ajustada nesta revisão: sessão ERP, filtro explícito por empresa e permissão Aprovar/Liberar; gravação também filtra empresa, revisão e status. |
| `QualidadeControleDesenhos.tsx` | Consulta com escopo por empresa; rota protegida. |
| `QualidadeEditorIT.tsx` | Editor estruturado com revisão e escopo por empresa; rota protegida pelo wrapper. |
| `QualidadeGenealogiaLote.tsx` | Escopo por empresa e verificações de acesso no componente; rota protegida. |
| `QualidadeInspecaoProcessoVersionada.tsx` | Templates publicados, revisão e snapshot; consultas paginadas por empresa; rota protegida pelo lazy wrapper. |
| `QualidadeLiberacaoLotes.tsx` | Decisão por RPC, escopo por empresa e verificações de permissão; rota protegida. |
| `QualidadeProcedimentos.tsx` | Consultas por empresa e paginação; rota protegida. |
| `QualidadeQuarentena.tsx` | Consulta com escopo por empresa; rota protegida. |
| `QualidadeTemplatesInspecao.tsx` | Cadastro/versionamento com escopo por empresa e verificações de permissão; rota protegida. |
| `sala-rnc.tsx` | RPNC/RNC com consultas paginadas por empresa e relatório A4; rota protegida. |
| `inspecao-processo/QualidadeInspecaoProcesso.tsx` | Inspeção de processo com estado de empresa e permissão de edição; carimbo de revisão individual incluído. |

## Revisão das 21 telas relacionadas ainda na raiz de `src/pages`

| Arquivo | Conferência estática |
|---|---|
| `CertificadoQualidade.tsx` | Consulta por empresa; certificado e impressão A4; rota protegida. |
| `DocumentosQualidadeControle.tsx` | Escopo por empresa, paginação completa e permissões por módulo/setor/usuário; 7 abas preservadas. |
| `QualidadeAuditoria5S.tsx` | Consultas por empresa e relatório A4; rota protegida. |
| `QualidadeAuditoriasPlanta.tsx` | Consultas paginadas por empresa; rota protegida. |
| `QualidadeDashboardRNC.tsx` | Indicadores por empresa; rota protegida. |
| `QualidadeDashboardSGQ.tsx` | Indicadores reais do SGQ por empresa; rota protegida. |
| `QualidadeEspecificacoesTecnicas.tsx` | Consultas paginadas por empresa; rota protegida. |
| `QualidadeGraficosRefugo.tsx` | Consultas paginadas por empresa; rota protegida. |
| `QualidadeIndustrial.tsx` | Consultas por empresa; rota protegida. |
| `QualidadeInspecoesIndustrial.tsx` | Consultas paginadas por empresa; rota protegida. |
| `QualidadeInstrumentosCadastro.tsx` | Consultas por empresa; rota protegida. |
| `QualidadeListaMestre.tsx` | Cabeçalho e tabela escuros alinhados ao padrão claro; consultas por empresa e impressão A4 preservadas. |
| `QualidadeMetodologia8D.tsx` | Consultas por empresa e relatório A4; rota protegida. |
| `QualidadePaquimetroDigital.tsx` | Escopo por empresa revalidado no código; rota protegida por `QualityPlanGate`. |
| `QualidadeRNC.tsx` | Componente de investigação Ishikawa/CAPA; rotas de abas preservadas sob `QualityPlanGate`. |
| `QualidadeRPNC.tsx` | Fluxo RPNC e relatório A4; componente permanece disponível no grafo de imports. |
| `QualidadeRPNCMultiorigem.tsx` | Componente de apoio RPNC com escopo por empresa e relatório A4; mantido no grafo de imports. |
| `QualidadeRPNCTratamento.tsx` | Componente de tratamento RPNC com escopo por empresa; mantido no grafo de imports. |
| `QualidadeRefugos.tsx` | Consultas paginadas por empresa; rota protegida. |
| `QualidadeRelatoriosDocumentos.tsx` | Cabeçalho e tabela escuros alinhados ao padrão claro; filtro por empresa e impressão preservados. |
| `QualidadeCentralTablet.tsx` | Lista independente de 23 atalhos removida; usa o catálogo compartilhado de 36 módulos, mantendo indicadores e categorias. |

## Rotas, aliases, abas e permissões

- Os 36 módulos do catálogo compartilhado apontam para rotas registradas no roteador autenticado ou para aliases intencionais.
- FMEA, Plano de Controle e Mapa de Processo são três rotas para a mesma página APQP com abas; não são três implementações concorrentes.
- Ishikawa e CAPA permanecem como abas da tela RNC; as rotas antigas continuam registradas.
- Fichas de Processo redireciona para o módulo canônico de PCP, sem perder o acesso.
- O catálogo inclui os dois fluxos oficiais que estavam no painel legado e não tinham card no catálogo setorial: Sala RNC (retenção de lote/8D/CAPA, fluxo distinto) e Controle de desenhos técnicos.
- Os antigos caminhos `/qualidade/rnc` e `/qualidade/sala-rnc` apontam para a mesma Sala RNC; um card canônico abre o fluxo sem duplicar atalhos. Ishikawa e CAPA continuam como rotas/abas de investigação vinculadas ao tratamento RNC; não foram recriadas telas concorrentes.
- Rotas de Qualidade visíveis na aplicação estão envolvidas por `QualityPlanGate`; o shell autenticado permanece sob o `AccessGate` global.
- As telas de dados consultam `erp_current_empresa_id`/empresa ou recebem escopo de um wrapper; RLS continua habilitada nas tabelas documentais verificadas.
- `QualidadeAssinaturaIT` aplica permissão Aprovar/Liberar na interface e filtro explícito de empresa. A migration `20261211160000_sgq_it_signature_permission.sql` substitui a policy de UPDATE da tabela `erp_qualidade_documentos_revisoes` para exigir `erp_qms_can('qualidade_documentos','aprovar')` ou `erp_qms_can('qualidade_documentos','liberar')`, mantendo `empresa_id = erp_current_empresa_id()` tanto no `USING` quanto no `WITH CHECK`. A proteção passa a existir também no banco quando a migration for aplicada.

## Limites desta validação

Esta revisão foi estática sobre o código e as migrations versionadas. Não executou uma sessão autenticada no navegador, não alterou dados do Supabase e não comprova que a migration `20261211160000_sgq_it_signature_permission.sql` já foi aplicada no projeto remoto. A migration precisa ser aplicada no Supabase antes de liberar assinatura em produção. CI, `verify:production` e Vercel devem confirmar compilação, locks, rotas e deploy antes de qualquer merge.
