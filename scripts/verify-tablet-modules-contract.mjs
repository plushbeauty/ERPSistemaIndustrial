import fs from 'node:fs'

const read = path => fs.readFileSync(path, 'utf8')
const app = read('src/AppEntryV2.tsx')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')
const shared = read('src/components/TabletModulos/ModuleTabletMenuModal.tsx')
const css = read('src/styles/module-tablet-panel.css')
const design = read('src/styles/erp-design-system-2026.css')
const financeCatalog = read('src/components/TabletModulos/Financeiro/financeiroTabletModules.ts')
const files = [
  'src/components/TabletModulos/Qualidade/qualityTabletModules.ts',
  'src/components/TabletModulos/PCP/pcpTabletModules.ts',
  'src/components/TabletModulos/ChaoDeFabrica/chaoDeFabricaTabletModules.ts',
  'src/components/TabletModulos/Compras/comprasTabletModules.ts',
  'src/components/TabletModulos/Comercial/comercialTabletModules.ts',
  'src/components/TabletModulos/Engenharia/engenhariaTabletModules.ts',
  'src/components/TabletModulos/Controladoria/controladoriaTabletModules.ts',
  'src/components/TabletModulos/RH/rhTabletModules.ts',
  'src/components/TabletModulos/Financeiro/financeiroTabletModules.ts',
  'src/components/TabletModulos/Fiscal/fiscalTabletModules.ts',
  'src/components/TabletModulos/Estoque/estoqueTabletModules.ts',
  'src/components/TabletModulos/Manutencao/manutencaoTabletModules.ts',
  'src/components/TabletModulos/Configuracoes/configuracoesTabletModules.ts',
  'src/components/TabletModulos/Diretoria/diretoriaTabletModules.ts',
]
const paths = new Set([...app.matchAll(/<Route\s+path=["']([^"']+)["']/g)].map(match => match[1].replace(/^\/+/, '')))
const failures = []
let checked = 0

function normalize(route) {
  return route.replace(/^\/+/, '').replace(/^pageprincipal\//, '')
}

for (const file of files) {
  if (!fs.existsSync(file)) {
    failures.push('Catálogo ausente: ' + file)
    continue
  }
  const source = read(file)
  for (const [, route] of source.matchAll(/route:\s*["']([^"']+)["']/g)) {
    if (!route || route.startsWith('/pcp/')) continue
    checked++
    const normalized = normalize(route)
    if (!paths.has(normalized) && !paths.has(route.replace(/^\/+/, ''))) failures.push(file + ' aponta para rota não registrada: ' + route)
  }
}

const keys = ['sgq', 'pcp', 'chao', 'financeiro', 'fiscal', 'estoque', 'manutencao', 'configuracoes', 'diretoria', 'compras', 'comercial', 'engenharia', 'controladoria', 'rh']
for (const key of keys) {
  if (!shared.includes("'" + key + "'")) failures.push('ModuleTabletKey ausente: ' + key)
  if (!new RegExp('\\b' + key + ':\\s*\\{').test(shared)) failures.push('Painel sem configuração: ' + key)
  if (key !== 'sgq' && (!shell.includes("tabletKey: '" + key + "'") || !shell.includes("action: 'moduleTablet'"))) failures.push('Menu sem acesso ao Tablet do módulo: ' + key)
}
const commissionsMenu = shell.includes("{ label: 'Comissões', route: '/pageprincipal/comissoes', icon: Calculator, action: 'moduleTablet', tabletKey: 'financeiro'")
const reportsMenu = shell.includes("{ label: 'Relatórios', route: '/pageprincipal/diretoria/painel-executivo', icon: BarChart3, action: 'moduleTablet', tabletKey: 'diretoria'")
if (!commissionsMenu) failures.push('Clique no módulo não abre seu Tablet diretamente: Comissões')
if (!reportsMenu) failures.push('Clique no módulo não abre seu Tablet diretamente: Relatórios')
for (const label of ['Central de Títulos', 'Centro de Custos', 'DRE Gerencial', 'Plano de Contas', 'Retificação Auditável']) {
  const item = financeCatalog.split(/\r?\n/).find(line => line.includes("label: '" + label + "'"))
  if (!item || !item.includes("accent: 'orange'")) failures.push('Tela financeira nova/atualizada sem card laranja: ' + label)
}
if (!shared.includes('financeiroTabletModules') || !shared.includes("item.accent === 'orange'") || !shared.includes('module-tablet-card-badge') || !shared.includes('module-tablet-card-icon-orange')) failures.push('Renderizador compartilhado sem cards atualizados em laranja.')
if (!css.includes('.module-tablet-card-updated') || !css.includes('.module-tablet-card-badge') || !css.includes('background: #EA580C') || css.includes('.module-tablet-card-icon-orange') || css.includes('#F97316') || css.includes('#C2410C')) failures.push('O laranja deve existir exclusivamente no selo ATUALIZADO, sem colorir bordas, fundos ou ícones.')
if (!design.includes('#123B50') || !design.includes('#2D8DB8') || !design.includes('#FFFFFF')) failures.push('Paleta azul/branco de navegação e abas ativas ausente.')
if (!css.includes('@media (max-width: 1024px)') || !css.includes('min-height: 40px')) failures.push('Alvos touch do painel compartilhado não garantem 40px.')
if (!shell.includes("if (item.action === 'moduleTablet')") || !shell.includes('setSgqTabletKey(item.tabletKey')) failures.push('Clique do módulo não abre o painel Tablet imediatamente.')
if (!shell.includes('const hasChildren = Boolean(menu.children?.length) && !menu.action')) failures.push('Módulos com painel Tablet ainda podem abrir dropdown no clique principal.')
if (!shell.includes("from('erp_notificacoes_setor')") || !shell.includes('erp-windows-help')) failures.push('Sino setorial ou botão Ajuda ausente na barra superior.')
if (!read('src/components/layout/ModuleTabletMenuModal.tsx').includes('../TabletModulos/ModuleTabletMenuModal')) failures.push('O import legado do shell não delega ao painel central TabletModulos.')
if (shell.includes("from '../PCPTabletMenuModal'") || shell.includes('<PCPTabletMenuModal')) failures.push('O shell ainda monta o painel PCP duplicado fora de TabletModulos.')
if (!read('src/components/TabletModulos/index.ts').includes('ModuleTabletMenuModal')) failures.push('O índice central TabletModulos não exporta o painel compartilhado.')

console.log('TABLET MODULOS | catálogos verificados: ' + files.length + ' | destinos verificados: ' + checked)
for (const failure of failures) console.error('FAIL: ' + failure)
if (failures.length) process.exit(1)
console.log('PASS: painéis por setor, abertura direta sem dropdown, selo ATUALIZADO laranja exclusivo, paleta azul ativa e barra global preservada.')
