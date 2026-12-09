import { Boxes, ClipboardList, FileText, GitBranch, Settings } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const engenharia: readonly SectorTabletItem[] = [
  { label: 'Central de Engenharia', description: 'Central das rotinas de engenharia de produto.', route: '/pageprincipal/engenharia', icon: Settings },
  { label: 'Catálogo de Itens', description: 'Cadastro e consulta de itens e produtos.', route: '/pageprincipal/engenharia/produtos', icon: Boxes },
  { label: 'Estrutura BOM', description: 'Estrutura de materiais comprados, fabricados e terceirizados.', route: '/pageprincipal/engenharia/bom-mestre', icon: GitBranch },
  { label: 'Roteiros de Fabricação', description: 'Operações e roteiros de fabricação.', route: '/pageprincipal/engenharia/roteiros', icon: ClipboardList },
  { label: 'Revisões BOM', description: 'Histórico e revisão de estruturas.', route: '/pageprincipal/engenharia/revisoes-bom', icon: GitBranch },
  { label: 'Ficha de Engenharia', description: 'Ficha técnica e dados de engenharia.', route: '/pageprincipal/engenharia/ficha', icon: FileText },
  { label: 'Fichas de Processo', description: 'Parâmetros e instruções de processo.', route: '/pageprincipal/pcp/fichas-processo', icon: ClipboardList },
]
