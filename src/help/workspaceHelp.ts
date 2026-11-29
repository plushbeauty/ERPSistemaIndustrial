/**
 * @DATA_REVISAO_APROVACAO: 2026-11-29
 * @REVISAO: REV-AJUDA-CONTEXTUAL-CANONICA-20261129-01
 * @ALTERACOES: resolução compartilhada de introdução e ajuda por rota canônica.
 * @STATUS_APROVACAO: PENDENTE_VALIDACAO
 */
import type { PageIntro } from '../components/layout/PageIntroCard'
import {
  hasNativeIntroCard,
  listPageIntros,
  normalizeWorkspacePath,
  resolvePageIntro,
} from '../components/layout/pageIntroCatalog'
import {
  contextualHelpRoutes,
  resolveContextualHelp,
  type ContextualHelp,
} from './contextualHelpCatalog'

const publicIntroRoutes = new Set(['/cadastro-master'])

export type WorkspaceHelpSource = 'exact' | 'intro' | 'contextual' | 'fallback'

export type WorkspaceHelp = {
  intro: PageIntro | null
  contextual: ContextualHelp
  source: WorkspaceHelpSource
  verified: boolean
}

function canonicalRoute(pathname: string): string {
  const path = pathname.split(/[?#]/, 1)[0] || '/'
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

export function workspaceRouteFromIntroPath(path: string): string {
  if (publicIntroRoutes.has(path)) return path
  return path === '/' ? '/pageprincipal' : `/pageprincipal${path}`
}

export function resolveWorkspaceHelp(pathname: string): WorkspaceHelp {
  const route = canonicalRoute(pathname)
  const normalized = normalizeWorkspacePath(route)
  const intro = hasNativeIntroCard(route) ? null : resolvePageIntro(route)
  const contextual = resolveContextualHelp(route)
  const exactIntro = listPageIntros().some(({ path }) => normalizeWorkspacePath(path) === normalized)
  const exactContextual = contextualHelpRoutes.includes(route)

  if (exactIntro && exactContextual && intro) {
    return { intro, contextual, source: 'exact', verified: contextual.verified }
  }
  if (exactContextual) {
    return { intro, contextual, source: 'contextual', verified: contextual.verified }
  }
  if (intro) {
    return { intro, contextual, source: 'intro', verified: false }
  }
  return { intro: null, contextual, source: 'fallback', verified: false }
}

