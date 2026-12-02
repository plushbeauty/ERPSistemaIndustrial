<!--
@REVISAO: REV-EXTERNAL-AUDIT-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: consolida a leitura efetiva de cinco repositórios de referência, licenças, módulos e recomendações.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
-->
# Auditoria de referências externas — 2026-11-29

## Escopo e método

Foram acessados **5 repositórios**, **5 links** e **5 HEADs**. A análise não se limitou a abrir páginas: foram lidos código-fonte, migrations, serviços, controladores, views e configuração. Quando `gh` não estava autenticado, foi usado clone raso público em diretório temporário, sem editar os repositórios e sem copiar código para o SYSNQRA.

| Repositório | HEAD | Licença | Evidência de código examinado | Decisão |
|---|---|---|---|---|
| [LivreOS](https://github.com/viniciusvams/LivreOS) | `fd083a945bc1e045804e411c2a60603eabcbdb08` | AGPL-3.0-only | `routes/web.php`, `routes/api.php`, migrations de produtos/pedidos, `ProdutoRequest.php`, `PedidoVendaService.php`, `PedidoVendaController.php`, plugin `compras` (`ComprasController.php`, `NfeChaveValidator.php`), financeiro, views e layout | Apenas padrões arquiteturais; não incorporar AGPL sem revisão jurídica. |
| [open-erp](https://github.com/Purple-Stock/open-erp) | `01c8bd96f0f18852f532ee826a1a71b23cabc82d` | MIT | `app/models`, `app/controllers`, `app/services`, views, routes, schema e configuração | Reimplementar padrões; não copiar. |
| [F2U ERP](https://github.com/MarcusTechs/f2u-erp) | `cebc8add95b5c3df4a5565a4f3b9f69910b74c4d` | MIT; `sped-nfe` LGPL-3.0 | `core.php`, `views.php`, `index.php`, README, Composer, ambiente e proteções de diretório; detalhes em [F2U-REUSE-REVIEW-2026-11-29.md](./F2U-REUSE-REVIEW-2026-11-29.md) | Nenhum código substancial incorporado. |
| [ERPsb](https://github.com/inematds/ERPsb) | `b3a5f084b243aa852efb96eecd6558abdb5ed544` | MIT | `src/core/tenant`, `src/core/auth`, `src/modules`, `src/integrations`, `src/app/api`, Prisma schema e template de RLS | Referência de UX/serviços; não usar como base funcional. |
| [iDempiereLBR](https://github.com/idempierelbr/idempierelbr) | `64e81dfe18aee5129b3938422c12c508745c1286` | README declara GPL v2; ausência de `LICENSE`/`COPYING`/`NOTICE` exige revisão | Módulos `.base`, `.nfe`, `.tax`, `.mdfe` e `.open-items` | Absorver padrões, não copiar. |

## Comparação funcional

- **LivreOS:** produtos completos, estoque por depósito, vendas transacionais, compras/NF-e de entrada com chave validada, custo médio e conta a pagar; financeiro robusto. Não foram encontrados NF-e de saída, lotes/genealogia, PCP, chão de fábrica, qualidade/RNC ou expedição. O saldo é campo único no produto, sem ledger; reserva é apenas flag.
- **open-erp:** produtos, estoque, compras e PCP parciais; NF-e, lotes, chão de fábrica e qualidade ausentes. Riscos de endpoints sem CSRF/autenticação, tenant não uniforme e regras hardcoded.
- **F2U:** fluxo NF-e de saída e lotes existem, mas há simulação de autorização, tributos incompletos, DANFE quebrado e más práticas de segurança. A dependência fiscal tem licença distinta.
- **ERPsb:** cobertura ampla de módulos e serviços, mas RLS apenas em template comentado, mock fiscal autorizado, webhook sem assinatura, baixa de estoque não bloqueante e numeração por corrida.
- **iDempiereLBR:** referência forte em NF-e entrada/saída, DF-e/NSU, manifestação, conciliação, notas de compra, CNAB e MDF-e; arquitetura Java/OSGi distinta do SYSNQRA.

## Matriz de melhorias para o SYSNQRA

| Prioridade | Melhoria | Origem da evidência | Restrição |
|---|---|---|---|
| P0 | Impedir qualquer estado fiscal não autorizado de disparar estoque/financeiro | ERPsb, F2U e fluxo local | Preservar RLS, RPCs e contratos. |
| P0 | Testes comportamentais de emissão, cancelamento, tenant, certificado e tributos | F2U, iDempiereLBR e contrato local | Sem simular SEFAZ; mocks só em fronteiras externas. |
| P1 | Ledger de estoque, reservas reais e movimentação transacional | LivreOS | Não inventar tabelas/colunas; depende de contrato existente. |
| P1 | Consolidar recebimento, lote, genealogia e quarentena | LivreOS e base industrial local | Validar RPC/RLS com Supabase real. |
| P1 | Avançar PCP, apontamentos, RNC/CAPA, ZPL e OEE | Lacunas das referências e força industrial local | Não alterar telas homologadas fora do escopo. |
| P2 | Manter financeiro, cadastro de produtos e importação de NF-e como referência funcional | LivreOS | Aprendizado conceitual, sem cópia AGPL. |

## Limites

A auditoria local detalhada de `EstoqueCurvaABC.tsx`, `EstoqueEtiquetas.tsx` e `EstoqueRastreabilidadeLotes.tsx` permanece em frente separada. Nenhuma recomendação acima autoriza copiar código ou alterar contratos Supabase.

