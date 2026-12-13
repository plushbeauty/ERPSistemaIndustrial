# Referências recebidas da Lovable — SYSNQRA

**Data de recebimento:** 2026-12-13  
**Origem:** arquivos enviados pelo proprietário, desenvolvidos com IA Lovable.  
**Uso:** referência de UX/UI e recursos para evolução das telas oficiais de Qualidade.

## Arquivos preservados

- `ControleDocumentosListaMestra.tsx` — Lista Mestra, árvore GED, filtros, visualização, impressão e atalhos para revisão.
- `QualidadeEditorIT.tsx` — editor de Instrução de Trabalho, seções estruturadas, anexos, histórico, impressão e cópia local.

## Regra de uso

Estes arquivos são **referências-fonte preservadas**, não rotas de produção nem componentes importáveis diretamente. As telas oficiais permanecem nos caminhos registrados em `scripts/telas-oficiais-manifest.json`.

As melhorias devem ser incorporadas às telas oficiais após comparação com:
- schema/migrations e RPCs ativos;
- escopo de empresa, RLS e RBAC;
- rotas, gates e locks;
- referências anteriores arquivadas;
- padrão visual global do SYSNQRA.

Não copiar para produção valores fixos como unidade/empresa Plastibor, nem declarações de homologação/certificação sem evidência. Medidas históricas de 30px devem ser compatibilizadas com o padrão global atual de 34px. Consultas devem usar paginação integral quando houver possibilidade de exceder o limite REST.

## Limite atual da referência visual

Os dois arquivos recebidos são telas internas do módulo Qualidade. Não foi recebido o arquivo do layout geral Lovable com menu principal, nome do usuário, cabeçalho e navegação. A avaliação do shell atual do SYSNQRA fica registrada separadamente até receber essa referência.
