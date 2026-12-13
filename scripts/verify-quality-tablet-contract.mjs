import { existsSync, readFileSync } from 'node:fs'

const shell = readFileSync('src/components/layout/ERPHorizontalShell.tsx', 'utf8')
const app = readFileSync('src/AppEntryV2.tsx', 'utf8')
const modal = readFileSync('src/components/tablet/SectorTabletModal.tsx', 'utf8')
const qualityModal = readFileSync('src/components/layout/ModuleTabletMenuModal.tsx', 'utf8')
const catalog = readFileSync('src/components/tablet/index.ts', 'utf8')
const sectorCss = readFileSync('src/styles/sector-tablet.css', 'utf8')
const files = ['types.ts','index.ts','SectorTabletModal.tsx','qualidade.ts','pcp.ts','producao.ts','engenharia.ts','compras.ts','estoque.ts','logistica.ts','vendas.ts','financeiro.ts','fiscal.ts','manutencao.ts','rh-diretoria.ts']
const sharedClasses = ['module-tablet-backdrop','module-tablet-panel','module-tablet-header','module-tablet-logo','module-tablet-heading','module-tablet-section-icon','module-tablet-close','module-tablet-grid','module-tablet-card','module-tablet-card-icon','module-tablet-empty','module-tablet-footer']
const checks = [
  [shell.includes("action: 'sectorTablet'") && shell.includes('<SectorTabletModal'), 'Módulos do menu abrem o tablet setorial.'],
  [!shell.includes('BarraWindows11'), 'A barra Windows não foi reintroduzida.'],
  [modal.includes('role="dialog"') && modal.includes('aria-modal="true"'), 'Modal setorial acessível.'],
  [sharedClasses.every(className => modal.includes(className) && qualityModal.includes(className)), 'Tablet setorial usa as mesmas classes estruturais do Tablet da Qualidade.'],
  [sectorCss.includes("@import './module-tablet-panel.css'"), 'Tablet setorial reutiliza diretamente o CSS aprovado da Qualidade.'],
  [modal.includes('module-tablet-card-icon') && modal.includes('size={34}') && modal.includes('strokeWidth={2}'), 'Ícones mantêm dimensão e traço do Tablet da Qualidade.'],
  [modal.includes("status === 'updated'") && modal.includes('is-audit-updated') && sectorCss.includes('.module-tablet-card-icon.is-audit-updated'), 'Destaque laranja é restrito aos itens marcados como atualizados e é temporário.'],
  [!modal.includes('sector-tablet-card') && !modal.includes('sector-tablet-badge') && !modal.includes('sector-tablet-card-number'), 'Layout setorial divergente, numeração e badges antigos removidos.'],
  [catalog.includes("key:'qualidade'") && catalog.includes("key:'pcp'") && catalog.includes("key:'logistica'") && catalog.includes("key:'rh-diretoria'"), 'Catálogo central cobre os setores.'],
  [app.includes('path="qualidade/rpnc"') && app.includes('path="pcp/ordens"'), 'Rotas reais de Qualidade e PCP permanecem registradas.'],
  ...files.map(file => [existsSync('src/components/tablet/' + file), 'Arquivo setorial presente: ' + file]),
]

let failed = false
for (const [ok, message] of checks) {
  console.log((ok ? 'PASS' : 'FAIL') + ': ' + message)
  if (!ok) failed = true
}
if (failed) process.exit(1)
