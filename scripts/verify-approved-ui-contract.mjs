import { readFileSync } from 'node:fs'
import { existsSync } from 'node:fs'

const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const bootstrap = readFileSync('src/AppBootstrap.tsx', 'utf8')
const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const intro = readFileSync('src/components/layout/PageIntroCard.tsx', 'utf8')
const tablet = readFileSync('src/components/layout/ModuleTabletMenuModal.tsx', 'utf8')
const introCss = readFileSync('src/styles/page-intro-card.css', 'utf8')
const checks = [
  ['Tela pública do logo preservada', existsSync('src/PublicIndustrialHome.tsx') && bootstrap.includes("import('./PublicIndustrialHome')")],
  ['Dashboard industrial aprovado preservado', readFileSync('src/AppIndustrialV7.tsx', 'utf8').includes('IndustrialCommandDashboard')],
  ['Top Card azul do workspace renderizado antes do conteúdo', shell.includes("import PageIntroCard from './PageIntroCard'") && shell.includes('<PageIntroCard {...pageIntro}') && shell.includes('{children}')],
  ['Imagem do Top Card é um botão acessível que abre o painel', intro.includes('onImageClick') && intro.includes('erp-page-intro-art-button') && introCss.includes('.erp-page-intro-art-button:focus-visible')],
  ['Imagem escolhe o painel pelo setor da rota, sem confundir auditorias por título', shell.includes('const module = normalize(moduleLabel)') && shell.includes("if (/fiscal/.test(module)) return 'fiscal'") && shell.includes("if (/estoque/.test(module)) return 'estoque'") && !shell.includes('/auditoria/.test(value)')],
  ['Painéis flutuantes disponíveis para todos os setores do menu', ['principal','financeiro','comissoes','controladoria','cadastros','rh','chaoDeFabrica','compras','vendas','almoxarifado','engenharia','relatorios','sgq','pcp','fiscal','estoque','manutencao','configuracoes'].every(key => tablet.includes(`  ${key}: {`))],
  ['Fiscal aprovada preservada', existsSync('src/pages/Fiscal.tsx') && app.includes('path="/fiscal"')],
  ['Barra Windows 11 extinta e topbar do menu preservada', !shell.includes('BarraWindows11') && !existsSync('src/components/layout/BarraWindows11.tsx') && shell.includes('erp-windows-topbar')],
  ['Selo laranja limitado às quatro rotas revisadas', shell.includes('ROTAS_ATUALIZADAS') && shell.includes("'/pageprincipal/cadastros/produtos'") && shell.includes("'/pageprincipal/estoque/validade'") && shell.includes("'/pageprincipal/vendas/novo-pedido'") && shell.includes("'/pageprincipal/pcp/pedidos-pendentes'") && shell.includes('aria-label="Tela atualizada"') && !shell.includes('isUpdated') && !shell.includes('is-updated-orange')],
  ['Rotas antigas abrem a Page Principal padrão', app.includes('path="*"') && app.includes('Navigate to="/pageprincipal"') && app.includes('path="/fiscal"') && app.includes('path="/pcp"') && app.includes('path="/paquimetro"')],
  ['Login nativo Supabase preservado', existsSync('src/IndustrialLoginDirect.tsx') && bootstrap.includes('IndustrialLoginDirect')],
  ['Autenticação e isolamento por empresa preservados', bootstrap.includes('supabase.auth.getSession()') && bootstrap.includes(".from('erp_usuarios')") && bootstrap.includes(".from('erp_empresas')")],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} — ${label}`)
if (failed.length) process.exit(1)
console.log('Approved UI reset contract passed: login, tenant isolation, shared workspace and phase-one modules.')
