import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * CONTRATO DA HOME PUBLICA — REV-HOME-RESTAURADA-20261206-02.
 * A abertura deve exibir somente a arte principal aprovada pelo proprietario.
 * Nao pode existir carrossel, temporizador, indicadores ou slides concorrentes.
 * A imagem e travada por SHA-1 e precisa ser usada diretamente pela home.
 */
const ROOT = path.resolve(import.meta.dirname, '..')
const HOME = 'src/PublicIndustrialHomeRedesign.tsx'
const ART = 'public/images/ImagemPrincipal/principal.png'
const EXPECTED_ART_SHA = 'cead4a9ca7c82013b0ae1d4be44bc7304f7efa98'
const failures = []
const read = rel => readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

if (!existsSync(path.join(ROOT, HOME))) failures.push(`home publica ausente: ${HOME}`)
if (!existsSync(path.join(ROOT, ART))) failures.push(`imagem principal ausente: ${ART}`)
if (existsSync(path.join(ROOT, ART))) {
  const bytes = readFileSync(path.join(ROOT, ART))
  const sha = createHash('sha1').update(Buffer.from(`blob ${bytes.byteLength}\0`, 'utf8')).update(bytes).digest('hex')
  if (sha !== EXPECTED_ART_SHA) failures.push(`imagem principal alterada: esperado=${EXPECTED_ART_SHA} encontrado=${sha}`)
}
const home = existsSync(path.join(ROOT, HOME)) ? read(HOME) : ''
const bootstrap = read('src/AppBootstrap.tsx')
if (!bootstrap.includes("import('./PublicIndustrialHomeRedesign')")) failures.push('bootstrap nao monta a Home aprovada restaurada')
if (!home.includes('synqra-home-redesign__hotspot') || !home.includes('synqra-home-redesign__dialog')) failures.push('Home aprovada sem hotspots e dialogos flutuantes de modulo')
if (home && !home.includes('/images/ImagemPrincipal/principal.png')) failures.push('home nao referencia a imagem principal aprovada')
for (const forbidden of ['function HeroCarousel()', 'heroSlides', 'setInterval(', 'INTERVALO_SLIDE_MS', 'ph-carousel-slide']) {
  if (home.includes(forbidden)) failures.push(`estrutura antiga de carrossel encontrada: ${forbidden}`)
}
if (failures.length) {
  for (const failure of failures) console.error('[BLOCKER] ' + failure)
  process.exit(2)
}
console.log('CONTRATO DA HOME PUBLICA PASS — imagem única aprovada, SHA validado e carrossel antigo ausente.')
