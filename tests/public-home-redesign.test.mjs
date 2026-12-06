import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = relative => readFileSync(path.join(root, relative), 'utf8')
const home = read('src/PublicIndustrialHomeRedesign.tsx')
const bootstrap = read('src/AppBootstrap.tsx')
const app = read('src/AppEntryV2.tsx')

test('home publica abre a arte oficial sem exibir as seções antigas abaixo dela', () => {
  assert.ok(existsSync(path.join(root, 'public/images/ImagemPrincipal/principal.png')))
  assert.match(home, /src="\/images\/ImagemPrincipal\/principal\.png"/)
  assert.match(bootstrap, /<PublicIndustrialHomeRedesign\s*\/>/)
  assert.doesNotMatch(home, /As telas do sistema|Não é promessa de brochure/)
})

test('cada cartão da arte tem um hotspot e uma rota existente no ERP', () => {
  const moduleKeys = [...home.matchAll(/^    key: '([a-z-]+)'/gm)].map(([, key]) => key)
  const hotspotKeys = [...home.matchAll(/\{ key: '([a-z-]+)', left:/g)].map(([, key]) => key)
  assert.equal(moduleKeys.length, 8)
  assert.deepEqual(hotspotKeys, moduleKeys)

  const routes = [...app.matchAll(/<Route\s+path=["']([^"']+)["']/g)].map(([, route]) => route)
  for (const [, route] of home.matchAll(/route: '([^']+)'/g)) {
    const nestedRoute = route.replace(/^\/pageprincipal\/?/, '')
    assert.ok(routes.includes(nestedRoute), `Rota sem destino no ERP: ${route}`)
  }
})

test('hotspots permanecem proporcionais à arte e o detalhe carrega imagem oficial opcional', () => {
  const css = read('src/styles/public-industrial-home-redesign.css')
  assert.match(css, /\.synqra-home-redesign__hotspot\s*\{[^}]*position:\s*absolute/s)
  assert.match(css, /@media\s*\(max-width:\s*640px\)/)
  assert.match(home, /src=\{selectedModule\.image\}/)
  assert.match(home, /onError=\{event => \{ event\.currentTarget\.hidden = true \}\}/)
})

