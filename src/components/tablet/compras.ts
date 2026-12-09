import { BarChart3, ClipboardList, FileText, PackageCheck, Search, ShoppingCart, Truck, Users } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const compras: readonly SectorTabletItem[] = [
  { label: 'Cadastro e Homologação de Fornecedores', description: 'Cadastro e homologação de fornecedores.', route: '/pageprincipal/cadastros/fornecedores', icon: Users },
  { label: 'Central de Compras', description: 'Visão geral das rotinas de compras.', route: '/pageprincipal/compras', icon: ShoppingCart },
  { label: 'Solicitação de Compra', description: 'Solicitações de compra.', route: '/pageprincipal/compras/solicitacao', icon: FileText },
  { label: 'Requisições de Compra', description: 'Fila e acompanhamento das requisições.', route: '/pageprincipal/compras/requisicoes', icon: ClipboardList },
  { label: 'Central de Compras / RFQ', description: 'Cotações e comparação de fornecedores.', route: '/pageprincipal/compras/rfq', icon: Search },
  { label: 'Solicitações Internas', description: 'Solicitações internas de materiais.', route: '/pageprincipal/compras-solicitacao', icon: FileText },
  { label: 'Recebimentos', description: 'Conferência e recebimento de materiais.', route: '/pageprincipal/recebimento-materiais', icon: PackageCheck },
  { label: 'Análise de Preços', description: 'Comparação e análise de preços de fornecedores.', route: '/pageprincipal/compras/analise-precos', icon: BarChart3 },
  { label: 'Relatórios', description: 'Relatórios e indicadores de compras.', route: '/pageprincipal/compras/relatorios', icon: FileText },
  { label: 'Pedidos e Recebimento', description: 'Acompanhamento de pedidos de compra e recebimentos.', route: '/pageprincipal/compras/pedidos-recebimento', icon: Truck, status: 'updated' },
]
