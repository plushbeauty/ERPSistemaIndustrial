import fs from 'node:fs'

const read = path => fs.readFileSync(path, 'utf8')
const app = read('src/AppEntryV2.tsx')
const shell = read('src/components/layout/ERPHorizontalShell.tsx')
const shared = read('src/components/TabletModulos/ModuleTabletMenuModal.tsx')
const css = read('src/styles/module-tablet-panel.css')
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

for (const key of ['sgq', 'pcp', 'chao', 'financeiro', 'fiscal', 'estoque', 'manutencao', 'configuracoes', 'compras', 'comercial', 'engenharia', 'controladoria', 'rh', 'diretoria']) {
  if (['compras', 'comercial', 'engenharia', 'controladoria', 'rh', 'diretoria'].includes(key) && (!shell.includes("tabletKey: '" + key + "'") || !shell.includes("action: 'moduleTablet'"))) failures.push('Menu sem acesso ao Tablet do módulo: ' + key)
  if (!shared.includes("'" + key + "'")) failures.push('ModuleTabletKey ausente: ' + key)
  if (!new RegExp('\\b' + key + ':\\s*\\{').test(shared)) failures.push('Painel sem configuração: ' + key)
}
if (!shell.includes("tabletKey: 'financeiro'") || !shell.includes("action: 'moduleTablet'")) failures.push('Financeiro sem acesso ao painel Tablet no menu.')
if (!shared.includes('financeiroTabletModules') || !shared.includes("item.accent === 'orange'") || !shared.includes('module-tablet-card-badge')) failures.push('Renderizador compartilhado sem selo ATUALIZADO nos cards novos de navegação.')
if (financeCatalog.includes("accent: 'orange'") || financeCatalog.includes('accent: \'orange\'')) failures.push('Acento laranja aplicado indiscriminadamente ao catálogo Financeiro; usar somente em itens novos.')
if (!css.includes('.module-tablet-card-updated') || !css.includes('.module-tablet-card-badge') || !css.includes('#EA580C')) failures.push('Sinalização ATUALIZADO ausente no menu Tablet.')
if (!css.includes('@media (max-width: 1024px)') || !css.includes('min-height: 40px')) failures.push('Alvos touch do painel compartilhado não garantem 40px.')
if (!read('src/components/layout/ModuleTabletMenuModal.tsx').includes('../TabletModulos/ModuleTabletMenuModal')) failures.push('O import legado do shell não delega ao painel central TabletModulos.')
if (shell.includes("from '../PCPTabletMenuModal'") || shell.includes('<PCPTabletMenuModal')) failures.push('O shell ainda monta o painel PCP duplicado fora de TabletModulos.')
if (!read('src/components/TabletModulos/index.ts').includes('ModuleTabletMenuModal')) failures.push('O índice central TabletModulos não exporta o painel compartilhado.')

console.log('TABLET MODULOS | catálogos verificados: ' + files.length + ' | destinos verificados: ' + checked)
for (const failure of failures) console.error('FAIL: ' + failure)
if (failures.length) process.exit(1)
console.log('PASS: painéis centralizados, rotas registradas, selo ATUALIZADO restrito aos cards novos de navegação.')
