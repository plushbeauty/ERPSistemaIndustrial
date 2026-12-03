import { BarChart3, ClipboardList, FileText, PackageCheck, Search, ShoppingCart, Truck, Users } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const comprasTabletModules: readonly TabletModuleItem[] = [
  { label: 'Pedidos e Recebimento', description: 'Pedidos de compra, conferência e recebimento de materiais.', route: '/pageprincipal/compras/pedidos-recebimento', icon: Truck, accent: 'orange' },
  { label: 'Central de Compras', description: 'Pedidos, requisições e acompanhamento de suprimentos.', route: '/pageprincipal/compras', icon: ShoppingCart },
  { label: 'Solicitação de Compra', description: 'Abra e acompanhe solicitações de compra.', route: '/pageprincipal/compras/solicitacao', icon: FileText },
  { label: 'Requisições', description: 'Consulte requisições e aprovações de materiais.', route: '/pageprincipal/compras/requisicoes', icon: ClipboardList },
  { label: 'Análise de Preços', description: 'Compare cotações e valores de fornecedores.', route: '/pageprincipal/compras/analise-precos', icon: BarChart3 },
  { label: 'RFQ / Cotações', description: 'Solicite e acompanhe cotações de fornecedores.', route: '/pageprincipal/compras/rfq', icon: Search },
  { label: 'Suprimentos', description: 'Central de abastecimento e materiais.', route: '/pageprincipal/compras/suprimentos', icon: PackageCheck },
  { label: 'Recebimento de Materiais', description: 'Conferência e entrada de materiais pelo fluxo oficial.', route: '/pageprincipal/estoque/recebimento-lotes', icon: Truck },
  { label: 'Fornecedores', description: 'Cadastro e homologação de fornecedores.', route: '/pageprincipal/cadastros/fornecedores', icon: Users },
  { label: 'Relatórios', description: 'Indicadores e relatórios de compras.', route: '/pageprincipal/compras/relatorios', icon: BarChart3 },
]
