# Qualidade

## Telas oficiais organizadas no módulo canônico

- `ControleDocumentosListaMestra.tsx` — Lista Mestra, árvore GED, filtros, anexos, revisões e impressão.
- `QualidadeEditorIT.tsx` — editor de Instruções de Trabalho, anexos controlados, histórico e emissão de documentos.
- `EditorDocumentoSGQ.tsx` — adaptador de rota com atalhos para Lista Mestra e GED.

## Rotas preservadas

- `/pageprincipal/qualidade/lista-mestre`
- `/pageprincipal/qualidade/editor-it`

As rotas continuam protegidas por `QualityPlanGate` em `src/AppEntryV2.tsx`. O editor continua acessível pela Lista Mestra com `?codigo=...`.

## Integração e segurança

- Supabase real e empresa obtida por `erp_current_empresa_id()`.
- Consultas de documentos, anexos e revisões usam `fetchAllPages`.
- Gravação de revisão via RPC `erp_salvar_revisao_documento` (8 argumentos), que aplica empresa, usuário ativo e perfil autorizado no banco.
- Storage privado `erp-qualidade-anexos` com prefixo da empresa e URLs assinadas temporárias.
- Aprovação permanece no fluxo de aprovação SGQ; salvar cria revisão em análise e não a declara vigente.
- As páginas oficiais permanecem registradas no manifesto de telas aprovadas.

## Referências

Os arquivos originais enviados pela Lovable estão preservados em `docs/references/lovable/` e são referências, não rotas de produção. A versão integrada remove valores fixos de Plastibor, prazos de vigência não comprovados e limites incompletos de paginação.
