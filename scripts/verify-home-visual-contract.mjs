import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const checks = [
  ['src/PublicIndustrialHome.tsx', ['HeroCarousel', 'heroSlides', 'ph-carousel', 'ph-screens', 'TelaVitrineReplica', 'Não é promessa de brochure']],
  ['src/styles/public-home-premium-20261101.css', ['ph-carousel', 'ph-hero--carousel']],
]
const failures = []
for (const [relative, forbidden] of checks) {
  const file = path.join(root, relative)
  if (!fs.existsSync(file)) {
    failures.push(`Arquivo obrigatório ausente: ${relative}`)
    continue
  }
  const content = fs.readFileSync(file, 'utf8')
  for (const token of forbidden) {
    if (content.toLowerCase().includes(token.toLowerCase())) failures.push(`Componente visual aposentado encontrado em ${relative}: ${token}`)
  }
}
if (failures.length) {
  for (const failure of failures) console.error('[BLOCKER]', failure)
  process.exit(2)
}
console.log('HOME VISUAL CONTRACT PASS — imagem única, sem carrossel ou galerias demonstrativas.')
