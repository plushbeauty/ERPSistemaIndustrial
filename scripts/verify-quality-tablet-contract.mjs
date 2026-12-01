import { readFileSync } from 'node:fs'

const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const tablet = readFileSync('src/components/layout/ModuleTabletMenuModal.tsx', 'utf8')
const sgqItems = readFileSync('src/components/quality/qualityTabletModules.ts', 'utf8')

const REQUIRED_UPDATED_ROUTES = [
  '/pageprincipal/cadastros/produtos',
  '/pageprincipal/estoque/validade',
  '/pageprincipal/vendas/novo-pedido',
  '/pageprincipal/vendas/carteira',
  '/pageprincipal/pcp/pedidos-pendentes',
  '/pageprincipal/financeiro',
  '/pageprincipal/financeiro/fluxo-caixa',
  '/pageprincipal/financeiro/centros-custos',
  '/pageprincipal/qualidade/moagem-reaproveitamento',
  '/pageprincipal/qualidade/mtr-coleta-borracha',
  '/pageprincipal/qualidade/auditorias',
  '/pageprincipal/qualidade/graficos-refugo',
  '/pageprincipal/compras/rfq',
  '/pageprincipal/estoque/mapa-enderecos',
  '/pageprincipal/estoque/movimentacao-inventario',
  '/pageprincipal/estoque/recebimento-lotes',
  '/pageprincipal/recebimento-materiais',
  '/pageprincipal/chao-de-fabrica/consumo-materia-prima',
]
const updatedRouteBlock = shell.match(/const ROTAS_ATUALIZADAS = new Set\(\[([\s\S]*?)\]\)/)?.[1] ?? ''
const updatedRouteCount = (updatedRouteBlock.match(/\/pageprincipal\//g) ?? []).length
const updatedRoutesComplete = updatedRouteCount === REQUIRED_UPDATED_ROUTES.length
  && REQUIRED_UPDATED_ROUTES.every(route => updatedRouteBlock.includes(`'${route}'`))
const checks = [
  // Navegação global atualizada em 2026-12-01: módulos acessíveis pela faixa superior fixa e seus submenus.
  // Revisao 2026-11-03 (#108): o grupo 'Qualidade / Paquímetro' passou a ser 'Sistema SGQ' e abre o
  // painel flutuante, por ordem explícita do proprietário ("todos os módulos qualidade do menu você vai
  // alterar para Sistema SGQ; quando clicar vai abrir o tablet").
  [shell.includes("label: 'Principal'") && shell.includes("label: 'Engenharia e PCP'") && shell.includes("label: 'Sistema SGQ'") && shell.includes("label: 'Fiscal'") && shell.includes("label: 'Compras'") && shell.includes("label: 'Configurações'"), 'O menu padrão deve preservar os módulos existentes Compras e Configurações junto aos módulos autorizados nesta fase.'],
  [shell.includes('erp-windows-topbar') && shell.includes('erp-module-navigation') && shell.includes('erp-header-help') && !shell.includes('className="erp-windows-taskbar"') && !shell.includes('BarraWindows11'), 'A barra superior azul fixa deve exibir os módulos e a Ajuda, sem barra inferior ou componente legado duplicado.'],
  [updatedRoutesComplete && shell.includes('aria-label="Tela atualizada"') && !shell.includes('isUpdated') && !shell.includes('is-updated-orange'), 'Selo laranja ATUALIZADO aplicado exatamente às 18 rotas novas/revisadas autorizadas pelo proprietário.'],
  [app.includes('path="/erp-industrial"'), 'O dashboard principal deve permanecer acessível.'],
  [app.includes('path="/fiscal"'), 'A Fiscal aprovada deve permanecer acessível como referência.'],
  [!app.includes('path="/qualidade/tablet"') && !app.includes('path="/qualidade/paquimetro-digital"'), 'Rotas operacionais antigas devem ficar fora da navegação durante o reset.'],
  // #108: o tablet do SGQ e a entrada unica das rotinas da Qualidade.
  [shell.includes("action: 'sgqTablet'") && shell.includes('<ModuleTabletMenuModal'), 'O menu Sistema SGQ deve abrir o painel flutuante do SGQ, não um dropdown.'],
  [sgqItems.includes("route: '/pageprincipal/qualidade/certificados'"), 'O Certificado de Qualidade tem que continuar dentro do tablet do SGQ.'],
  [sgqItems.includes("route: '/pageprincipal/qualidade/mtr-coleta-borracha'"), 'MTR ambiental e coleta de borracha devem permanecer dentro do tablet do SGQ.'],
  [tablet.includes("route === '/pageprincipal/qualidade/mtr-coleta-borracha'") && tablet.includes('aria-label="Tela nova"'), 'O card MTR novo deve exibir identificação laranja no tablet do SGQ.'],
  [sgqItems.includes("route: '/pageprincipal/qualidade/documentos'"), 'O Controle de Alteração de Documentos tem que continuar dentro do tablet do SGQ.'],
  [!sgqItems.includes('controle-desenhos'), 'A tela de Controle de desenhos técnicos foi deletada por ordem do proprietário (#109) e não pode voltar pelo tablet.'],
  [tablet.includes('src="/logo/logo.png"'), 'O cabeçalho do painel flutuante usa o lockup horizontal da marca no slot largo.'],
]
let failed = false
for (const [ok, message] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${message}`)
  if (!ok) failed = true
}
if (failed) process.exit(1)
