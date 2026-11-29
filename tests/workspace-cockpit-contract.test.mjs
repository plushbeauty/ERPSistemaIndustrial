/*
@REVISAO: REV-COCKPIT-TELAS-TESTES-20261129-02
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege a integração visual e funcional do Controle de Estoque e da Central PCP, incluindo classes sem estilos inline.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8')

test('Controle de Estoque integra filtros, indicadores e camada OKLCH sem criar outro shell', () => {
  const source = read('src/pages/EstoqueAlmoxarifadoCompact.tsx')
  assert.match(source, /synqra-industrial-cockpit-oklch\.css/)
  assert.match(source, /from '\.\.\/lib\/stockControl'/)
  assert.match(source, /useSearchParams/)
  assert.match(source, /filterStockProducts/)
  assert.match(source, /filterStockMovements/)
  assert.match(source, /summarizeStock/)
  assert.match(source, /resolveStockStatus/)
  assert.match(source, /localizacao_padrao_id/)
  assert.match(source, /Endereço padrão/)
  assert.match(source, /não há saldo por endereço/i)
  assert.match(source, /ic-tabs--spaced/)
  assert.match(source, /ic-kpi-value--text/)
  assert.match(source, /ic-product-option/)
  assert.doesNotMatch(source, /style=\{\{/)
  assert.doesNotMatch(source, /<main\b/)

  const styles = read('src/styles/synqra-industrial-cockpit-oklch.css')
  assert.match(styles, /\.ic-tabs--spaced\s*\{/)
  assert.match(styles, /\.ic-kpi-value--text\s*\{/)
  assert.match(styles, /\.ic-product-option\s*\{/)
  assert.ok(styles.indexOf(' .ic-kpis {') < styles.indexOf(' .ic-kpis--4 {'))
})

test('Controle de Estoque preserva todas as mutações transacionais existentes', () => {
  const source = read('src/pages/EstoqueAlmoxarifadoCompact.tsx')
  for (const rpc of [
    'erp_estoque_registrar_movimento',
    'erp_estoque_inventario_iniciar',
    'erp_estoque_inventario_contar',
    'erp_estoque_inventario_ajustar',
    'erp_estoque_inventario_encerrar',
    'erp_registrar_conferencia_producao',
  ]) assert.match(source, new RegExp(rpc))
  assert.match(source, /erp_scan_barcode_metadata|StockScanner/)
  assert.match(source, /\/pageprincipal\/recebimento-nfe/)
})

test('Central PCP corrige capacidade, reaproveita o modelo de abas e integra o cockpit', () => {
  const workspace = read('src/pages/PCPWorkspace.tsx')
  assert.match(workspace, /from '\.\.\/lib\/pcpWorkspaceModel'/)
  assert.match(workspace, /from '\.\/PCPCapacidade'/)
  assert.match(workspace, /from '\.\/CentralPCPCockpit'/)
  assert.match(workspace, /synqra-industrial-cockpit-oklch\.css/)
  assert.match(workspace, /<CentralPCPCockpit/)
  assert.match(workspace, /tab === 'capacidade' && <QualityPlanGate><PCPCapacidade/)
  assert.doesNotMatch(workspace, /tab === 'capacidade' && <QualityPlanGate><PCPOrdens/)
})

test('cockpit PCP consulta fontes reais distintas e não simula capacidade ou atraso', () => {
  const source = read('src/pages/CentralPCPCockpit.tsx')
  for (const table of [
    'erp_ordens_producao',
    'erp_maquinas',
    'erp_pcp_programacoes',
    'pcp_agenda_maquinas',
    'erp_apontamentos_processo',
    'erp_processos_industriais',
  ]) assert.match(source, new RegExp(table))
  assert.match(source, /from '\.\.\/lib\/pcpCockpit'/)
  assert.match(source, /classifyPcpOrder/)
  assert.match(source, /buildPcpCapacityRows/)
  assert.match(source, /buildPcpTimeline/)
  assert.match(source, /erp_data_servidor/)
  assert.match(source, /Programação finita/)
  assert.match(source, /Agenda de máquinas/)
  assert.doesNotMatch(source, /mock|simulad|fictíc/i)
})

