import { existsSync, readFileSync } from 'node:fs'

const read = path => {
  if (!existsSync(path)) throw new Error(`Arquivo obrigatório ausente: ${path}`)
  return readFileSync(path, 'utf8')
}
const failures = []
const check = (label, ok, detail = '') => {
  if (ok) console.log(`✓ ${label}`)
  else failures.push(`✗ ${label}${detail ? `: ${detail}` : ''}`)
}

const app = read('src/AppEntryV2.tsx')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')
const modal = read('src/components/TabletModulos/ModuleTabletMenuModal.tsx')
const wrapper = read('src/components/layout/ModuleTabletMenuModal.tsx')
const index = read('src/components/TabletModulos/index.ts')
const css = read('src/styles/module-tablet-panel.css')
const qualityWrapper = read('src/components/quality/qualityTabletModules.ts')

const modules = [
  { key: 'sgq', file: 'src/components/TabletModulos/Qualidade/qualityTabletModules.ts', exportName: 'qualityTabletModules', panel: 'sgq' },
  { key: 'pcp', file: 'src/components/TabletModulos/PCP/pcpTabletModules.ts', exportName: 'pcpTabletModules' },
  { key: 'chao', file: 'src/components/TabletModulos/ChaoDeFabrica/chaoDeFabricaTabletModules.ts', exportName: 'chaoDeFabricaTabletModules' },
  { key: 'financeiro', file: 'src/components/TabletModulos/Financeiro/financeiroTabletModules.ts', exportName: 'financeiroTabletModules' },
  { key: 'fiscal', file: 'src/components/TabletModulos/Fiscal/fiscalTabletModules.ts', exportName: 'fiscalTabletModules' },
  { key: 'estoque', file: 'src/components/TabletModulos/Estoque/estoqueTabletModules.ts', exportName: 'estoqueTabletModules' },
  { key: 'manutencao', file: 'src/components/TabletModulos/Manutencao/manutencaoTabletModules.ts', exportName: 'manutencaoTabletModules' },
  { key: 'configuracoes', file: 'src/components/TabletModulos/Configuracoes/configuracoesTabletModules.ts', exportName: 'configuracoesTabletModules' },
  { key: 'compras', file: 'src/components/TabletModulos/Compras/comprasTabletModules.ts', exportName: 'comprasTabletModules' },
  { key: 'comercial', file: 'src/components/TabletModulos/Comercial/comercialTabletModules.ts', exportName: 'comercialTabletModules' },
  { key: 'engenharia', file: 'src/components/TabletModulos/Engenharia/engenhariaTabletModules.ts', exportName: 'engenhariaTabletModules' },
  { key: 'controladoria', file: 'src/components/TabletModulos/Controladoria/controladoriaTabletModules.ts', exportName: 'controladoriaTabletModules' },
  { key: 'rh', file: 'src/components/TabletModulos/RH/rhTabletModules.ts', exportName: 'rhTabletModules' },
  { key: 'diretoria', file: 'src/components/TabletModulos/Diretoria/diretoriaTabletModules.ts', exportName: 'diretoriaTabletModules' },
]

const routePaths = new Set()
for (const match of app.matchAll(/<Route\s+path=["']([^"']+)["']/g)) {
  const path = match[1]
  routePaths.add(path.replace(/^\/+/, ''))
  routePaths.add(path.replace(/^\/pageprincipal\/?/, '').replace(/^\/+/, ''))
}
const normalize = route => route.replace(/^\/pageprincipal\/?/, '').replace(/^\/+/, '')

check('14 catálogos setoriais registrados', modules.length === 14)
check('shell usa o modal central e não importa o modal PCP legado', shell.includes("import ModuleTabletMenuModal") && !shell.includes('PCPTabletMenuModal') && !shell.includes('pcpTabletOpen'))
check('wrapper legado aponta para o modal central', wrapper.includes("../TabletModulos/ModuleTabletMenuModal"))
check('catálogo de Qualidade tem uma única fonte de verdade', qualityWrapper.includes("../TabletModulos/Qualidade/qualityTabletModules"))
check('modal tem semântica de diálogo e foco acessível', modal.includes('aria-modal="true"') && modal.includes('aria-labelledby="module-tablet-title"') && modal.includes('querySelectorAll<HTMLElement>'))
check('CSS mantém alvo touch mínimo de 40px', /min-height:\s*40px/.test(css))
check('CSS mantém acento de seleção do painel', css.includes('module-tablet-card-icon-orange'))
check('menu abre o painel SGQ dedicado', shell.includes("action: 'sgqTablet'"))
check('rota Fiscal IBS/CBS está registrada e protegida', app.includes('fiscal/ibs-cbs') && app.includes('ModulePermissionGate permissionCode="finance.read"'))
check('rota de estorno auditável está registrada e protegida', app.includes('financeiro/retificacao-auditavel') && app.includes('ModulePermissionGate permissionCode="finance.update"'))
check('Diretoria usa painel consolidado com reports.read', app.includes('path="relatorios" element={<ModulePermissionGate permissionCode="reports.read">'))
check('tablets explicitamente aprovados PCP, SGQ e Vendas permanecem roteáveis', app.includes('path="pcp/tablet-operador"') && app.includes('path="qualidade/tablet"') && app.includes('path="vendas/tablet"'))
check('Hub aprovado de tablets abre o dashboard, não o portal do operador', app.includes('path="tablet/dashboard"') && app.includes('path="/tablet/dashboard" element={<Navigate to="/pageprincipal/tablet/dashboard" replace />'))
check('menu expõe PCP Operador, Vendas Tablet e Hub de Tablets aprovados', shell.includes("route: '/pageprincipal/pcp/tablet-operador'") && shell.includes("route: '/pageprincipal/vendas/tablet'") && shell.includes("route: '/pageprincipal/tablet/dashboard'"))

check('PCP e MES usam permissão de produção', app.includes('ModulePermissionGate permissionCode="production.read"'))
check('Manutenção usa permissão manutencao.ver', app.includes('ModulePermissionGate permissionCode="manutencao.ver"'))

for (const item of modules) {
  const source = read(item.file)
  check(`painel ${item.key} registrado`, modal.includes(`${item.key}: {`) && modal.includes(`'${item.key}'`))
  check(`export ${item.exportName} registrado`, index.includes(item.exportName))
  const routes = [...source.matchAll(/route:\s*['"]([^'"]+)['"]/g)].map(match => match[1])
  const missing = routes.filter(route => {
    if (!route || route.startsWith('http')) return false
    const normalized = normalize(route)
    return !routePaths.has(normalized) && !routePaths.has(route.replace(/^\/+/, ''))
  })
  check(`destinos reais do catálogo ${item.key}`, missing.length === 0, missing.join(', '))
  if (item.key === 'manutencao') check('tablet Manutenção não fica vazio quando há telas reais', routes.length >= 4, `encontrados ${routes.length}`)
  if (item.key === 'fiscal') check('tablet Fiscal inclui IBS/CBS NT 2026.005', source.includes('IBS/CBS') && source.includes('/pageprincipal/fiscal/ibs-cbs'))
}

const requiredMenuKeys = ['pcp', 'chao', 'financeiro', 'fiscal', 'estoque', 'manutencao', 'configuracoes', 'compras', 'comercial', 'engenharia', 'controladoria', 'rh', 'diretoria']
for (const key of requiredMenuKeys) check(`menu principal oferece Tablet ${key}`, shell.includes(`tabletKey: '${key}'`))

const requiredMenuRoutes = [
  '/pageprincipal/pcp/ordens-producao',
  '/pageprincipal/pcp/explosao-mrp',
  '/pageprincipal/pcp/controle-moagem-mistura',
  '/pageprincipal/pcp/moldes-ferramentaria',
  '/pageprincipal/pcp/troca-molde-setup',
  '/pageprincipal/chao-de-fabrica/mes',
  '/pageprincipal/chao-de-fabrica/terminal-maquina',
  '/pageprincipal/compras/pedidos-recebimento',
  '/pageprincipal/comercial/pedidos-faturamento',
  '/pageprincipal/fiscal/ibs-cbs',
  '/pageprincipal/estoque/movimentacao-saldo',
]
for (const route of requiredMenuRoutes) check(`menu oferece tela integrada ${route}`, shell.includes(`route: '${route}'`))

if (failures.length) {
  console.error('\nContrato de tablets reprovado:')
  for (const failure of failures) console.error(failure)
  process.exit(1)
}
console.log('\nContrato de tablets aprovado: 14 catálogos, rotas verificadas e modal central acessível.')
