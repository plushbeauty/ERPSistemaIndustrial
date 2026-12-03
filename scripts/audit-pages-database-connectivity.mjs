import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'src')
const appFile = path.join(SRC, 'AppEntryV2.tsx')
const app = fs.readFileSync(appFile, 'utf8')
const extensions = ['.tsx', '.ts', '.jsx', '.js']
const ignore = new Set(['node_modules', 'dist', '.git', 'docs'])
const review = []
const routeRows = []

function walk(dir) {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignore.has(entry.name)) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) out.push(full)
  }
  return out
}
const sourceFiles = walk(SRC)
const relative = file => path.relative(ROOT, file).split(path.sep).join('/')
function resolveModule(fromFile, spec) {
  if (!spec.startsWith('.') && !spec.startsWith('@/')) return null
  const base = spec.startsWith('@/') ? path.join(SRC, spec.slice(2)) : path.resolve(path.dirname(fromFile), spec)
  for (const candidate of [base, ...extensions.map(ext => base + ext), ...extensions.map(ext => path.join(base, 'index' + ext))]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
  }
  return null
}

const componentFiles = new Map()
const lazyPattern = /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:lazyPage|lazy)\([\s\S]{0,260}?import\(["']([^"']+)["']\)/g
for (const match of app.matchAll(lazyPattern)) {
  const resolved = resolveModule(appFile, match[2])
  if (resolved) componentFiles.set(match[1], resolved)
}
const staticImportPattern = /import\s+(?:([A-Za-z_$][\w$]*)|\{([^}]+)\})\s+from\s+["']([^"']+)["']/g
for (const match of app.matchAll(staticImportPattern)) {
  const resolved = resolveModule(appFile, match[3])
  if (!resolved) continue
  if (match[1]) componentFiles.set(match[1], resolved)
  if (match[2]) for (const item of match[2].split(',')) {
    const parts = item.trim().split(/\s+as\s+/)
    if (parts[0]) componentFiles.set((parts[1] || parts[0]).trim(), resolved)
  }
}

const wrapperNames = new Set(['QualityPlanGate', 'PCPRouteSecurityGate', 'MasterOnly', 'Suspense', 'PublicPage', 'ERPHorizontalShell', 'PagePrincipal', 'ComprasRoute'])
const routePattern = /<Route\s+path=["']([^"']+)["'][^>]*element=\{([\s\S]*?)\}\s*\/>/g
for (const match of app.matchAll(routePattern)) {
  const route = match[1]
  const element = match[2]
  const components = [...element.matchAll(/<([A-Z][A-Za-z0-9_$]*)\b/g)].map(item => item[1]).filter(name => !wrapperNames.has(name))
  const component = components.find(name => name !== 'Navigate') || null
  routeRows.push({ route, component, redirect: /<Navigate\b/.test(element) })
}

function dependencyGraph(entry) {
  const visited = new Set()
  const queue = [entry]
  let evidence = null
  while (queue.length) {
    const file = queue.pop()
    if (!file || visited.has(file) || !fs.existsSync(file)) continue
    visited.add(file)
    const content = fs.readFileSync(file, 'utf8')
    if (!evidence && /\.from\s*\(|\.rpc\s*\(|\.functions\.invoke\s*\(|\.storage\.from\s*\(|supabase\.auth\b/.test(content)) evidence = relative(file)
    for (const imported of content.matchAll(/(?:from\s*|import\s*\(\s*)["']([^"']+)["']/g)) {
      const resolved = resolveModule(file, imported[1])
      if (resolved && !visited.has(resolved)) queue.push(resolved)
    }
  }
  return { evidence, visited }
}

const staticRoute = route => /^(?:ajuda|cadastros\/ajuda|manual|dev\/|catalogo-wireframes|termos|privacidade|blog|contato|planos)(?:\/|$)/i.test(route)
for (const row of routeRows) {
  if (row.redirect) { row.status = 'REDIRECT'; continue }
  if (row.component === 'Route') { row.status = 'PARENT_LAYOUT'; continue }
  if (!row.component) { row.status = 'UNRESOLVED_COMPONENT'; review.push(row); continue }
  const entry = componentFiles.get(row.component)
  if (!entry) {
    row.status = staticRoute(row.route) ? 'STATIC_OR_PARENT' : 'UNRESOLVED_IMPORT'
    if (row.status === 'UNRESOLVED_IMPORT') review.push(row)
    continue
  }
  const graph = dependencyGraph(entry)
  row.source = relative(entry)
  row.databaseEvidence = graph.evidence
  row.dependenciesScanned = graph.visited.size
  if (graph.evidence) row.status = 'SUPABASE_CONNECTED'
  else if (staticRoute(row.route)) row.status = 'STATIC_REVIEWED'
  else { row.status = 'NO_SUPABASE_EVIDENCE'; review.push(row) }
}

const summary = {
  sourceFilesScanned: sourceFiles.length,
  routeDeclarationsScanned: routeRows.length,
  uniqueRouteComponents: new Set(routeRows.map(row => row.component).filter(Boolean)).size,
  routesWithDatabaseEvidence: routeRows.filter(row => row.status === 'SUPABASE_CONNECTED').length,
  redirects: routeRows.filter(row => row.status === 'REDIRECT').length,
  staticRoutes: routeRows.filter(row => row.status === 'STATIC_REVIEWED' || row.status === 'STATIC_OR_PARENT').length,
  routesRequiringReview: review.length,
}
console.log('=== AUDITORIA DE CONEXAO DAS TELAS ROTEADAS ===')
console.log(JSON.stringify(summary, null, 2))
for (const row of review) console.log('[REVISAR]', JSON.stringify({ route: row.route, component: row.component, source: row.source, status: row.status, dependenciesScanned: row.dependenciesScanned }))
console.log('Limite: evidencia estatica de chamadas Supabase; nao substitui teste autenticado de leitura/gravação/RLS por rota.')
