# Documentação do SYSNQRA ERP Industrial

Este índice identifica a fonte de verdade de cada assunto, evita relatórios concorrentes e separa documentos ativos de snapshots históricos.

## Diretrizes e fontes centrais
- `ORDEM-MESTRE-SYSNQRA-ERP.md` — autoridade funcional e regras permanentes do projeto.
- `COMPARATIVO-GERAL.md` — documento único para inventário, benchmark, lacunas, prioridades e evidências por módulo.
- `erp-standardization/LOOP.md` — procedimento de auditoria contínua por tela.
- `erp-standardization/BACKLOG.md` — pendências abertas; só retirar item com evidência.
- `erp-standardization/COMPLETED.md` — histórico verificável de itens concluídos.
- `erp-standardization/REFERENCE.md` — referência histórica de UI; conferir o padrão global antes de aplicar medidas antigas.
- `erp-standardization/PADRAO-VISUAL-GLOBAL.md` — padrão visual consolidado.
- `ui/CONTRATO-APROVACAO-VISUAL.md` — escopo de telas aprovadas e regra de proteção.
- `APPROVED_UI_LOCK.md` e scripts de verificação — proteção executável das telas congeladas.
- `SGQ-ERP-Manual-Base-IA.md` — base de conhecimento do produto; descreve funcionalidades disponíveis, preparadas e integrações pendentes.

## Comparação com outros sistemas
- `auditoria/BENCHMARK-OPEN-SOURCE-2026-11-08.md` — benchmark funcional de ERPs industriais open source.
- `erp-standardization/GAP_ANALYSIS_ODOO.md` — lacunas SYSNQRA versus Odoo e ERPNext.
- `auditoria/PESQUISA-REFERENCIAS-TELAS-INDUSTRIAIS-2026-11-06.md` — iFactory AI, APIS IQ, MetalurgicaPro e DiamondOne.
- `COMPARATIVO-GERAL.md` — consolidar aqui resultados novos; não criar relatórios redundantes por módulo.

## Auditorias operacionais
- `CONSULTA-TELAS-APLICADAS-2026-11-06.md` — fotografia histórica de rotas e contratos; contagens não representam o estado atual sem nova execução.
- `ERP-CENTRAL-ERROS-PENDENCIAS.md` — pendências técnicas históricas; revalidar cada item no código e no banco antes de agir.
- `auditoria/CHECKLIST-RECUPERACAO-EXECUTIVA.md` — checklist de recuperação; conferir estado atual antes de marcar itens.
- `auditoria/GAP-ANALYSIS-VENDAS-2026-12-09.md` — diagnóstico de Vendas a reconciliar com a organização atual do módulo.

## Organização e retenção
- `archive/pending-pages/` — telas candidatas/legadas para comparação; não presumir que sejam duplicatas descartáveis.
- `archive/historico-execucao/` — snapshots antigos de execução, preservados para rastreabilidade.
- `archive/historico-auditorias/` — auditorias substituídas por medições posteriores, preservadas como histórico.
- `auditoria/`, `erp-standardization/`, `fiscal/`, `banco/`, `ui/` — documentos por especialidade.

## Regra para exclusão
Antes de excluir um documento: identificar data, branch, SHA e escopo; buscar referências internas; comparar com o documento substituto; preservar evidências exclusivas; e só então excluir cópias redundantes. Não apagar evidência de CI, aprovação, migração ou auditoria.

## Google Gemini / IA externa
Não há evidência neste repositório de uma conexão ativa com Google Gemini ou Google AI Studio. O manual registra Outlook/IA/OCR como fluxo planejado e exige diferenciar funcionalidade disponível, preparada e integração pendente. A auditoria do ERP pode comparar código, rotas, schemas e documentação com fontes públicas oficiais, mas não pode afirmar acesso à conta privada do Google nem usar IA externa como prova de funcionamento.

**Atualização:** 2026-12-13 — índice e retenção documental em revisão; contagens de auditorias antigas são históricas até reexecução.
