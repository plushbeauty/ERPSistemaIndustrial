---
AUTOR: Engenharia SYSNQRA
DATA_REVISAO: 2026-12-06
REVISAO: REV-CENTRAL-ENGENHARIA-LOOP-DESIGN-20261206-01
STATUS: EM EXECUCAO — escopo autorizado pelo proprietário
---

# Central de Engenharia — ciclo contínuo de conclusão do SYSNQRA

## Intenção
Usar a página já existente **Central de Evolução e Conclusão** como painel operacional único para a engenharia. O proprietário pediu que o trabalho seja executado no GitHub, com as pendências visíveis no sistema, conferência individual e repetição do ciclo até que cada item esteja realmente concluído.

## Estado encontrado
- A página existe em `src/pages/CentralEvolucao.tsx`.
- A rota autenticada existe em `/pageprincipal/administracao/central-evolucao`, em `src/AppEntryV2.tsx`.
- O menu `Central de Evolução` já aponta para a rota e exige nível mínimo 8 em `src/components/layout/ERPHorizontalShell.tsx`.
- A página já consulta `erp_central_evolucao_item`, `erp_central_evolucao_evento` e RPCs de resumo/mudança de situação; registra histórico e emite relatório A4.
- A migration original é `20261106150000_erp_central_evolucao_v1.sql`.
- Portanto, não criar uma segunda página ou menu duplicado. Acrescentar o novo ciclo à central existente por migration idempotente.

## Objetivos
1. Registrar o backlog da auditoria PR #361 e das solicitações anteriores do proprietário.
2. Cada item precisa indicar origem, prioridade, módulo, arquivo/rota, dependência e evidência observável.
3. Usar os estados existentes: pendente, em andamento, concluído, bloqueado e não aplicável.
4. Só marcar concluído depois de código corrigido, teste executado, diff revisado e, quando aplicável, Preview/runtime validado.
5. Repetir o ciclo: reproduzir → corrigir causa raiz → testar → revisar regressões → atualizar o item e seu histórico.
6. Manter o registro mestre como trilha persistente e a Central de Evolução como painel operacional.

## Abordagens consideradas
- Criar uma página nova: descartada porque duplicaria a Central de Evolução, a rota e o menu já existentes.
- Usar somente um documento Markdown: descartada porque não oferece status persistido, histórico por RPC, filtros nem resumo na aplicação.
- Estender a Central de Evolução existente com uma migration idempotente de tarefas: escolhida porque reaproveita o fluxo Supabase/RLS e a interface já aprovada, com menor risco de regressão.

## Restrições
- Não alterar `main` diretamente; trabalhar em branch baseada no HEAD da PR #361, que contém mudanças ainda não integradas.
- Não fazer merge, force-push ou deploy de produção.
- Não apagar páginas, documentos, assets ou código protegido sem comprovar ausência de dependências e ausência no manifesto oficial.
- Não recalcular hashes nem enfraquecer locks oficiais.
- Não inventar dados, schema, RPCs ou status de validação.
- Produto/itens globais permanecem no escopo Master, conforme RLS existente.
- Migração remota só é considerada aplicada após evidência do Supabase.

## Critério de sucesso
A central apresenta as tarefas novas após aplicação da migration no Supabase correto; cada tarefa evolui com histórico. O projeto só é considerado concluído quando os itens aplicáveis estiverem concluídos com evidências e os gates do SHA final estiverem verdes, com Preview/runtime validado. Bloqueios externos ficam explicitamente bloqueados, nunca falsamente concluídos.
