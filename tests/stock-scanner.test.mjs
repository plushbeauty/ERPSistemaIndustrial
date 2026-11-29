/*
@REVISAO: REV-SCANNER-ESTOQUE-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: protege parser compartilhado, consulta real somente leitura e reutilização no kiosk.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = fileURLToPath(new URL('..', import.meta.url))
const helperPath = path.join(root, 'src', 'lib', 'barcodeMetadata.ts')
const componentPath = path.join(root, 'src', 'components', 'StockScanner.tsx')
const stockPath = path.join(root, 'src', 'pages', 'EstoqueAlmoxarifadoCompact.tsx')
const kioskPath = path.join(root, 'src', 'components', 'KioskConsultaRapida.tsx')

const productMetadata = {
  id_registro: 'produto-1',
  codigo_varrido: '0001234567890',
  tipo_modulo: 'PCP',
  titulo_principal: 'PORCA M8',
  subtitulo_detalhe: 'Código interno: P-001',
  status_operacional: 'Online',
  arvore_rastreabilidade: [{
    id: 'produto-1',
    codigo_lote: 'P-001',
    tipo_componente: 'Produto cadastrado',
    status_inspecao: 'EM_SETUP',
    quantidade: 1,
  }],
}

const lotMetadata = {
  id_registro: 'produto-1',
  codigo_varrido: 'LOTE-0007',
  tipo_modulo: 'SUPRIMENTOS',
  titulo_principal: 'LOTE LOCALIZADO: LOTE-0007',
  subtitulo_detalhe: 'Produto: P-001 — PORCA M8',
  status_operacional: 'Online',
  arvore_rastreabilidade: [
    {
      id: 'lote-1',
      codigo_lote: 'LOTE-0007',
      tipo_componente: 'Lote de estoque',
      status_inspecao: 'APROVADO',
      quantidade: 12.5,
    },
    {
      id: 'produto-1',
      codigo_lote: 'P-001',
      tipo_componente: 'Produto',
      status_inspecao: 'EM_SETUP',
      quantidade: 1,
    },
  ],
}

test('scanner compartilha parser compatível com o RPC existente', async () => {
  assert.ok(existsSync(helperPath), 'helper de metadados ainda não existe')
  const { normalizeScanCode, parseBarcodeMetadata } = await import(pathToFileURL(helperPath).href)

  assert.equal(normalizeScanCode('  0001234567890\r'), '0001234567890')
  assert.equal(normalizeScanCode('  lote-0007  '), 'LOTE-0007')
  assert.equal(normalizeScanCode(''), null)
  assert.equal(normalizeScanCode('A'.repeat(161)), null)
  assert.equal(normalizeScanCode('ABC\nDEF'), null)

  assert.deepEqual(parseBarcodeMetadata([productMetadata]), productMetadata)
  assert.deepEqual(parseBarcodeMetadata(lotMetadata), lotMetadata)
  assert.equal(parseBarcodeMetadata(null), null)
  assert.equal(parseBarcodeMetadata({ ...productMetadata, status_operacional: 'INVALIDO' }), null)
  assert.equal(parseBarcodeMetadata({
    ...productMetadata,
    arvore_rastreabilidade: [{ ...productMetadata.arvore_rastreabilidade[0], status_inspecao: 'INVALIDO' }],
  }), null)
})

test('consulta do estoque mostra unidade, saldo, lote e endereço padrão reais', async () => {
  assert.ok(existsSync(helperPath), 'helper de metadados ainda não existe')
  const { parseBarcodeMetadata, resolveStockScanDetails } = await import(pathToFileURL(helperPath).href)

  const product = {
    id: 'produto-1',
    codigo: 'P-001',
    nome: 'PORCA M8',
    unidade: 'UN',
    estoque_atual: 42,
    codigo_barras: '0001234567890',
    localizacao_padrao_id: 'local-1',
    ativo: true,
  }
  const location = { id: 'local-1', codigo: 'A-01-02', nome: 'Prateleira A' }

  const productView = resolveStockScanDetails(parseBarcodeMetadata(productMetadata), product, location)
  assert.equal(productView.kind, 'PRODUTO')
  assert.equal(productView.productId, 'produto-1')
  assert.equal(productView.unit, 'UN')
  assert.equal(productView.productBalance, 42)
  assert.equal(productView.barcode, '0001234567890')
  assert.equal(productView.lotCode, null)
  assert.equal(productView.locationCode, 'A-01-02')
  assert.equal(productView.locationName, 'Prateleira A')

  const lotView = resolveStockScanDetails(parseBarcodeMetadata(lotMetadata), product, location)
  assert.equal(lotView.kind, 'LOTE')
  assert.equal(lotView.lotCode, 'LOTE-0007')
  assert.equal(lotView.lotBalance, 12.5)
  assert.equal(lotView.inspectionStatus, 'APROVADO')
  assert.equal(lotView.productBalance, 42)
})

test('scanner de estoque usa câmera traseira e nunca chama mutação de estoque', () => {
  assert.ok(existsSync(componentPath), 'componente de scanner ainda não existe')
  const source = readFileSync(componentPath, 'utf8')

  assert.match(source, /erp_scan_barcode_metadata/)
  assert.match(source, /decodeFromConstraints/)
  assert.match(source, /facingMode/)
  assert.match(source, /environment/)
  assert.match(source, /controls\?\.stop\(\)/)
  assert.match(source, /active = false/)
  assert.doesNotMatch(source, /erp_estoque_registrar_movimento|erp_estoque_inventario_ajustar|erp_estoque_inventario_contar/)
})

test('estoque e kiosk reutilizam o contrato compartilhado do scanner', () => {
  const stock = readFileSync(stockPath, 'utf8')
  const kiosk = readFileSync(kioskPath, 'utf8')

  assert.match(stock, /<StockScanner/)
  assert.match(stock, /companyId=\{companyId\}/)
  assert.match(kiosk, /barcodeMetadata/)
  assert.doesNotMatch(kiosk, /function parseResult/)
})

