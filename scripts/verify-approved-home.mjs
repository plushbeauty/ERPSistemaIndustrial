import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * CONTRATO DA HOME PUBLICA APROVADA.
 * Fonte canônica indicada pelo proprietário: deployment READY 5fd2Q8u6u,
 * commit c568d59cb6c241655042576b1eb7369798202339.
 * A home usa uma única imagem estática; carrossel, slides e temporizadores
 * são versões antigas e não podem voltar ao código ativo.
 */

const ROOT = path.resolve(import.meta.dirname, '..')
const HOME = 'src/PublicIndustrialHome.tsx'
const IMAGE = 'public/images/ImagemPrincipal/principal.png'
const HOME_SHA = 'e040f512dbb711b7d789a6dc524698661a76e255'
const IMAGE_SHA = 'cead4a9ca7c82013b0ae1d4be44bc7304f7efa98'

const shaBlob = rel => {
  const content = readFileSync(path.join(ROOT, rel))
  return createHash('sha1')
    .update(Buffer.from(\`blob \${content.byteLength}\0\`, 'utf8'))
    .update(content)
    .digest('hex')
}

const failures = []
for (const rel of [HOME, IMAGE]) {
  if (!existsSync(path.join(ROOT, rel))) failures.push(\`arquivo obrigatório ausente: \${rel}\`)
}

if (existsSync(path.join(ROOT, HOME))) {
  const home = readFileSync(path.join(ROOT, HOME), 'utf8')
  const actual = shaBlob(HOME)
  if (actual !== HOME_SHA) failures.push(\`home aprovada foi alterada: esperado=\${HOME_SHA} encontrado=\${actual}\`)
  if (!home.includes('/images/ImagemPrincipal/principal.png')) failures.push('home não referencia a imagem principal aprovada')
  if (!home.includes('function StaticHeroImage()')) failures.push('componente StaticHeroImage aprovado não encontrado')
  for (const legacy of ['HeroCarousel', 'INTERVALO_SLIDE_MS', 'heroSlides', '/images/carrossel/', 'ph-carousel-slide']) {
    if (home.includes(legacy)) failures.push(\`código antigo da home voltou: \${legacy}\`)
  }
}

if (existsSync(path.join(ROOT, IMAGE))) {
  const actual = shaBlob(IMAGE)
  if (actual !== IMAGE_SHA) failures.push(\`imagem principal aprovada foi alterada: esperado=\${IMAGE_SHA} encontrado=\${actual}\`)
}

if (failures.length) {
  for (const failure of failures) console.error('[BLOCKER]', failure)
  process.exit(2)
}

console.log('CONTRATO DA HOME ESTÁTICA PASS — deployment 5fd2Q8u6u preservado por hash; carrossel antigo bloqueado.')
