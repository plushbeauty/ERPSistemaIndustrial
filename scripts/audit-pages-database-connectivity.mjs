import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const APP = path.join(ROOT, 'src/AppEntryV2.tsx')
const app = fs.readFileSync(APP, 'utf8')
const findings = []
const routes = [...app.matchAll(/<Route\s+path=["']([^"']+)["'][^>]*element=\{([\s\S]*?)\}\s*\/>/g)]
const lazyImports = new Map(
  [...app.matchAll(/(?:const|let|var)\s+([A-Za-z0-9_]+)\s*=\s*(?:lazyPage|lazy)\(\s*\(\)\s*=>\s*import\(["']([^"']+)["']\)/g)]
    .map(([, name, spec]) => [name, spec]),
)

function resolveLocal(fromFile, spec) {
  if (!spec.startsWith('.') && !spec.startsWith('@/')) return null
  const base = spec.startsWith('@/') ? path.join(ROOT, 'src', spec.slice(2)) : path.resolve(path.dirname(fromFile), spec)
  const candidates = [base, base + '.tsx', base + '.ts', base + '.jsx', base + '.js', path.join(base, 'index.tsx'), path.join(base, 'index.ts')]
  return candidates.find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null
}

function localDependencies(file, source) {
  const dependencies = []
  const imports = /(?:from\s*|import\s*\(\s*)["']([^"']+)["']/g
  for (const [, spec] of source.matchAll(imports)) {
    const resolved = resolveLocal(file, spec)
    if (resolved) dependencies.push(resolved)
  }
  return dependencies
}

function inspectGraph(entryFile) {
  const visited = new Set()
  const queue = [entryFile]
  const tables = new Set()
  let directQueries = 0
  let tenantEvidence = false
  let usesSupabase = false
  while (queue.length) {
    const file = queue.shift()
    if (!file || visited.has(file)) continue
    visited.add(file)
    let source
    try { source = fs.readFileSync(file, 'utf8') } catch { continue }
    if (/\bsupabase\.(?:from|rpc|functions|storage)\b|\bcreateClient\s*\(/.test(source)) {
      usesSupabase = true
      directQueries++
    }
    for (const [, table] of source.matchAll(/\.from\(\s*["']([A-Za-z0-9_]+)["']/g)) tables.add(table)
    if (/empresa_id|erp_current_empresa_id|erp_has_permission|erp_is_master|organization_id/.test(source)) tenantEvidence = true
    queue.push(...localDependencies(file, source))
  }
  return { files: visited.size, tables: [...tables].sort(), usesSupabase, tenantEvidence, directQueries }
}

const routeReport = []
const duplicatePaths = new Set()
const seenPaths = new Set()
for (const [, route, element] of routes) {
  if (seenPaths.has(route)) duplicatePaths.add(route)
  seenPaths.add(route)
  if (/<Navigate\b/.test(element)) {
    routeReport.push({ route, status: 'REDIRECT' })
    continue
  }
  const components = [...lazyImports.keys()].filter(name => new RegExp('<' + name + '(?:\\s|>)').test(element))
  if (!components.length) {
    routeReport.push({ route, status: 'NON_LAZY_OR_WRAPPER_REVIEW' })
    continue
  }
  for (const component of components) {
    const spec = lazyImports.get(component)
    const file = resolveLocal(APP, spec)
    if (!file) {
      findings.push({ level: 'BLOCKER', route, component, reason: 'import lazy não resolve para arquivo local' })
      routeReport.push({ route, component, status: 'MISSING_FILE' })
      continue
    }
    const graph = inspectGraph(file)
    const status = graph.usesSupabase ? 'CONNECTED_DIRECT_OR_INDIRECT' : 'NO_SUPABASE_CALL_REVIEW'
    routeReport.push({ route, component, file: path.relative(ROOT, file), status, importedFiles: graph.files, tables: graph.tables, tenantEvidence: graph.tenantEvidence })
    if (!graph.usesSupabase) findings.push({ level: 'REVIEW', route, component, file: path.relative(ROOT, file), reason: 'não foi encontrada chamada Supabase no grafo local; pode receber dados por props, contexto ou serviço externo' })
    else if (!graph.tenantEvidence) findings.push({ level: 'REVIEW', route, component, file: path.relative(ROOT, file), reason: 'não foi encontrada evidência textual de empresa_id/RPC de tenant no grafo; confirmar RLS no banco' })
  }
}

for (const route of duplicatePaths) findings.push({ level: 'BLOCKER', route, reason: 'rota declarada mais de uma vez no mesmo roteador' })

const tabletFiles = [
  'src/components/TabletModulos/ModuleTabletMenuModal.tsx',
  'src/components/TabletModulos/Qualidade/qualityTabletModules.ts',
  'src/components/TabletModulos/PCP/PCPTabletMenuModal.tsx',
  'src/components/TabletModulos/Financeiro/financeiroTabletModules.ts',
]
for (const relative of tabletFiles) if (!fs.existsSync(path.join(ROOT, relative))) findings.push({ level: 'BLOCKER', file: relative, reason: 'componente/catálogo Tablet esperado não encontrado' })

const pageRoots = ['src/pages', 'src/features', 'src/modules']
let pageFiles = 0
for (const relative of pageRoots) {
  const dir = path.join(ROOT, relative)
  if (!fs.existsSync(dir)) continue
  const walk = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(current, entry.name))
      else if (/\.(tsx?|jsx?)$/.test(entry.name)) pageFiles++
    }
  }
  walk(dir)
}

const connected = routeReport.filter(item => item.status === 'CONNECTED_DIRECT_OR_INDIRECT').length
const redirects = routeReport.filter(item => item.status === 'REDIRECT').length
const missing = routeReport.filter(item => item.status === 'MISSING_FILE').length
const noDb = routeReport.filter(item => item.status === 'NO_SUPABASE_CALL_REVIEW').length
console.log('SYSNQRA — AUDITORIA ESTÁTICA DE ROTAS E CONEXÃO COM DADOS')
console.log('Rotas declaradas: ' + routes.length + ' | imports lazy: ' + lazyImports.size + ' | arquivos em pages/features/modules: ' + pageFiles)
console.log('Rotas com Supabase direto/indireto: ' + connected + ' | redirecionamentos: ' + redirects + ' | sem chamada Supabase detectada: ' + noDb + ' | imports ausentes: ' + missing)
console.log('IMPORTANTE: ausência de chamada Supabase direta/indireta é revisão manual, não prova de tela desconectada; RLS pode aplicar isolamento sem filtro explícito.')
for (const item of findings) console.log('[' + item.level + '] ' + JSON.stringify(item))
if (findings.some(item => item.level === 'BLOCKER')) process.exit(1)
