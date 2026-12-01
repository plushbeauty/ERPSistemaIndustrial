import { readFileSync } from 'node:fs'

const page = readFileSync('src/pages/ComprasRFQ.tsx', 'utf8')
const analysisPage = readFileSync('src/pages/ComprasAnalisePrecos.tsx', 'utf8')
const purchaseOrder = readFileSync('src/pages/ComprasPedidoForm.tsx', 'utf8')
const workspace = readFileSync('src/pages/ComprasWorkspace.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')

const requiredPageMarkers = [
  '@REVISAO: REV-RFQ-MAPA-20261201-02',
  'title="Mapa de Cotação de Preços"',
  'titleActions=',
  'lowestNetCost',
  'quickestLeadTime',
  "supabase.rpc('erp_current_empresa_id')",
  "supabase.rpc('erp_compras_criar_rfq_atomica')",
  ".from('erp_rfq_respostas')",
  'Limite atual do banco',
  'IQF não cadastrado no schema atual',
  'rounded-lg',
  'h-9',
]
const requiredAnalysisMarkers = [
  'Mapa comparativo real de propostas RFQ para decisão de suprimentos',
  'supabase.rpc(\'erp_current_empresa_id\')',
  ".from('erp_rfq')",
  'CircleDollarSign',
  'ClipboardCheck',
  'RefreshCw',
  'Registrar escolha do fornecedor',
  'compras-analise-card',
]
const requiredPurchaseOrderMarkers = [
  'COMPRAS-PEDIDO-RPC-SCHEMA-REAL-20261110',
  'erp_compras_salvar_pedido',
  'centro_custo',
  'local_entrega',
  'referencia_cotacao',
  'especificacao_tecnica',
]
const missing = [
  ...requiredPageMarkers.filter(marker => !page.includes(marker)).map(marker => `RFQ: marcador ausente — ${marker}`),
  ...requiredAnalysisMarkers.filter(marker => !analysisPage.includes(marker)).map(marker => `Análise de preços: marcador ausente — ${marker}`),
  ...requiredPurchaseOrderMarkers.filter(marker => !purchaseOrder.includes(marker)).map(marker => `Pedido de compra: marcador ausente — ${marker}`),
]
if (/<style\s*>/i.test(page)) missing.push('RFQ: CSS inline legado não deve ser necessário no mapa de cotação')
if (page.includes('border-radius:3px') || page.includes('rounded-md')) missing.push('RFQ: geometria quadrada/compacta antiga detectada')
if (page.includes('Fornecedor A') || page.includes('R$ 11.850,00') || page.includes('IQF: 97,5%')) missing.push('RFQ: exemplo demonstrativo não pode ser apresentado como dado real')
if (!workspace.includes("import ComprasPedidoForm from './ComprasPedidoForm'")) missing.push('ComprasWorkspace: formulário real de pedido de compra não está integrado')
if (!app.includes('path="compras/pedido"') || !app.includes('path="compras/rfq"')) missing.push('Rotas canônicas de Compras não estão registradas')

if (missing.length > 0) {
  process.stderr.write(`FAIL — contrato RFQ/Compras: ${missing.join('; ')}\n`)
  process.exit(1)
}
process.stdout.write('PASS — RFQ global sem dados fictícios, análise comparativa e formulário transacional de pedido presentes.\n')
