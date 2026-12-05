import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

/**
 * CONTRATO DA HOME PUBLICA — revisão autorizada pelo proprietário em 2026-12-04:
 * Home de imagem única em /images/principal.png, hotspots clicáveis e painéis flutuantes.
 * O carrossel antigo e suas cinco artes foram substituídos; recriar o diretório legado
 * ou voltar a apontar a Home para PublicIndustrialHome.tsx reprova o build.
 */

const ROOT = path.resolve(import.meta.dirname, '..')
const existsFile = rel => {
  const file = path.join(ROOT, rel)
  return existsSync(file) && statSync(file).isFile()
}
const read = rel => readFileSync(path.join(ROOT, rel), 'utf8')
const failures = []

const HOME = 'src/PublicIndustrialHomeRedesign.tsx'
const BOOTSTRAP = 'src/AppBootstrap.tsx'
const HERO_IMAGE = 'public/images/principal.png'
const LEGACY_DIR = 'public/images/carrossel'

if (!existsFile(HOME)) failures.push(`Home oficial de imagem única ausente: ${HOME}`)
if (!existsFile(BOOTSTRAP)) failures.push(`Bootstrap público ausente: ${BOOTSTRAP}`)
if (!existsFile(HERO_IMAGE)) failures.push(`Imagem principal aprovada ausente: ${HERO_IMAGE}`)
if (existsSync(path.join(ROOT, LEGACY_DIR))) failures.push(`diretório legado de carrossel voltou ao sistema: ${LEGACY_DIR}`)

const home = existsFile(HOME) ? read(HOME) : ''
const bootstrap = existsFile(BOOTSTRAP) ? read(BOOTSTRAP) : ''

if (home && !home.includes('src="/images/principal.png"')) {
  failures.push('Home não renderiza a imagem única /images/principal.png')
}
if (home && !home.includes('const hotspots = [')) failures.push('Home perdeu o catálogo de hotspots dos módulos')
if (home && !home.includes('synqra-home-redesign__hotspot')) failures.push('Home perdeu os alvos clicáveis dos módulos')
if (home && !home.includes('role="dialog"')) failures.push('Home perdeu os painéis flutuantes acessíveis')
if (home && !home.includes('loginOpen')) failures.push('Home perdeu o modal central de login')
if (home && /\/images\/carrossel\//.test(home)) failures.push('Home ainda referencia imagens do carrossel removido')

if (bootstrap && !bootstrap.includes("import('./PublicIndustrialHomeRedesign')")) {
  failures.push('AppBootstrap não importa PublicIndustrialHomeRedesign')
}
if (bootstrap && !/path === '\/' \|\| path === '\/home'/.test(bootstrap)) {
  failures.push('Rotas / e /home não estão vinculadas à Home pública redesign')
}
if (bootstrap && !bootstrap.includes('<PublicIndustrialHomeRedesign />')) {
  failures.push('Bootstrap não renderiza PublicIndustrialHomeRedesign')
}
if (bootstrap && bootstrap.includes("import('./PublicIndustrialHome')")) {
  failures.push('Bootstrap voltou a importar a Home antiga com carrossel')
}

if (failures.length) {
  for (const failure of failures) console.error('[BLOCKER]', failure)
  process.exit(2)
}

console.log('HOME PUBLICA PASS — imagem única, hotspots, painéis flutuantes e login modal; diretório legado do carrossel ausente.')
