/** @AUTOR: FernandoSchu · REV-TABLET-DIRETORIA-20261203-01 — painel executivo integrado à rota canônica. */
import { BarChart3 } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const diretoriaTabletModules: readonly TabletModuleItem[] = [
  { label: 'Painel Executivo', description: 'Indicadores estratégicos e visão consolidada da operação.', route: '/pageprincipal/diretoria/painel-executivo', icon: BarChart3, accent: 'orange' },
]
