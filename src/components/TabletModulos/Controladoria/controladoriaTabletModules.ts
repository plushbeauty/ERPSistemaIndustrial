import { BarChart3, Calculator, FileCheck2, RotateCcw, Scale, ShieldCheck } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const controladoriaTabletModules: readonly TabletModuleItem[] = [
  { label: 'Lucratividade', description: 'Margens, rentabilidade e resultado por produto.', route: '/pageprincipal/controladoria/lucratividade', icon: BarChart3 },
  { label: 'Razão Geral', description: 'Consulta dos lançamentos e saldos contábeis.', route: '/pageprincipal/controladoria/razao-geral', icon: Scale },
  { label: 'Auditoria de Comissões', description: 'Trilha de auditoria e conferência das comissões.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ShieldCheck },
  { label: 'Retificação Assistida', description: 'Assistente de retificação e justificativas.', route: '/pageprincipal/controladoria/retificacao-assistente', icon: RotateCcw },
  { label: 'Cadastro de Decimais', description: 'Parâmetros de precisão e arredondamento.', route: '/pageprincipal/controladoria/cadastro-decimais', icon: Calculator },
]
