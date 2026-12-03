import { BookOpen, Boxes, ClipboardList, FileText, GitBranch, Layers3, Settings2 } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const engenhariaTabletModules: readonly TabletModuleItem[] = [
  { label: 'Roteiro e BOM', description: 'Estrutura de materiais, perdas e revisões técnicas do produto.', route: '/pageprincipal/engenharia/roteiro-bom', icon: GitBranch, accent: 'orange' },
  { label: 'Central de Engenharia', description: 'Produtos, estruturas e roteiros de fabricação.', route: '/pageprincipal/engenharia', icon: Settings2 },
  { label: 'Catálogo de Itens', description: 'Consulte os itens e produtos industriais.', route: '/pageprincipal/engenharia/produtos', icon: Boxes },
  { label: 'BOM Mestre', description: 'Estrutura de materiais e componentes.', route: '/pageprincipal/engenharia/bom-mestre', icon: Layers3 },
  { label: 'Roteiros', description: 'Sequência de operações e processos de fabricação.', route: '/pageprincipal/engenharia/roteiros', icon: GitBranch },
  { label: 'Revisões BOM', description: 'Controle de revisão e histórico das estruturas.', route: '/pageprincipal/engenharia/revisoes-bom', icon: BookOpen },
  { label: 'Ficha de Engenharia', description: 'Dados técnicos e parâmetros de fabricação.', route: '/pageprincipal/engenharia/ficha', icon: FileText },
  { label: 'Fichas de Processo', description: 'Instruções e operações de processo.', route: '/pageprincipal/engenharia/fichas-processo', icon: ClipboardList },
]
