/*
@REVISAO: REV-PCP-WORKSPACE-MODELO-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: mantém a resolução das abas da Central PCP testável e alinhada aos painéis reais.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
export const pcpWorkspaceTabIds = ['central', 'capacidade', 'fichas', 'prensados', 'injetados', 'acabamento', 'apontamento', 'estrutura', 'turno'] as const
export type PcpWorkspaceTab = (typeof pcpWorkspaceTabIds)[number]
export type PcpWorkspacePanel = 'cockpit' | 'capacity' | 'sheets' | 'production' | 'structure' | 'shift'

export function isPcpWorkspaceTab(value: string | null): value is PcpWorkspaceTab {
  return value !== null && (pcpWorkspaceTabIds as readonly string[]).includes(value)
}

export function resolvePcpWorkspacePanel(tab: string): PcpWorkspacePanel {
  if (tab === 'capacidade') return 'capacity'
  if (tab === 'fichas') return 'sheets'
  if (['prensados', 'injetados', 'acabamento', 'apontamento'].includes(tab)) return 'production'
  if (tab === 'estrutura') return 'structure'
  if (tab === 'turno') return 'shift'
  return 'cockpit'
}

