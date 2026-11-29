import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * CONTRATO DA ABERTURA DA HOME — revisão autorizada pelo proprietário em 2026-11-29.
 * A home pública deve exibir somente a imagem estática principal.png.
 * Não pode haver carrossel, slides alternados, temporizador ou referências às cinco artes antigas.
 */

const ROOT = path.resolve(import.meta.dirname, '..')
const HOME = 'src/PublicIndustrialHome.tsx'
const IMAGEM = 'public/images/ImagemPrincipal/principal.png'
const falhas = []

if (!existsSync(path.join(ROOT, HOME))) falhas.push(`tela pública ausente: ${HOME}`)
if (!existsSync(path.join(ROOT, IMAGEM))) falhas.push(`imagem principal ausente: ${IMAGEM}`)

const home = existsSync(path.join(ROOT, HOME))
  ? readFileSync(path.join(ROOT, HOME), 'utf8')
  : ''

if (!home.includes('/images/ImagemPrincipal/principal.png')) {
  falhas.push('a home não utiliza a imagem principal autorizada')
}
if (!home.includes('function StaticHeroImage()') || !home.includes('<StaticHeroImage />')) {
  falhas.push('a home não renderiza o componente de imagem estática única')
}

for (const proibido of [
  'HeroCarousel',
  'heroSlides',
  'INTERVALO_SLIDE_MS',
  'setInterval(',
  '/images/carrossel/',
]) {
  if (home.includes(proibido)) falhas.push(`elemento de carrossel voltou para a home: ${proibido}`)
}

if (falhas.length) {
  for (const falha of [...new Set(falhas)]) console.error('[BLOCKER]', falha)
  process.exit(2)
}

console.log('CONTRATO DA HOME PASS — uma única imagem estática principal, sem rotação ou carrossel.')
