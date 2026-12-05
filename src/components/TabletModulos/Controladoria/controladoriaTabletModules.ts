import { BarChart3, Calculator, Scale, ShieldCheck } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const controladoriaTabletModules: readonly TabletModuleItem[] = [
  { label: 'Lucratividade', description: 'Margens, rentabilidade e resultado por produto.', route: '/pageprincipal/controladoria/lucratividade', icon: BarChart3 },
  { label: 'Razão Geral', description: 'Consulta dos lançamentos e saldos contábeis.', route: '/pageprincipal/controladoria/razao-geral', icon: Scale },
  { label: 'Auditoria de Comissões', description: 'Trilha de auditoria e conferência das comissões.', route: '/pageprincipal/controladoria/auditoria-comissoes', icon: ShieldCheck },
  { label: 'Cadastro de Decimais', description: 'Parâmetros de precisão e arredondamento.', route: '/pageprincipal/controladoria/cadastro-decimais', icon: Calculator },
]
