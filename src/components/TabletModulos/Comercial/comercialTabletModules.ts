import { BarChart3, ClipboardList, FileText, Package, ShoppingCart, Store, Users, Wallet } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const comercialTabletModules: readonly TabletModuleItem[] = [
  { label: 'Pedidos e Faturamento', description: 'Acompanhe carteira de pedidos, faturamento e metas comerciais.', route: '/pageprincipal/comercial/pedidos-faturamento', icon: ClipboardList, accent: 'orange' },
  { label: 'Dashboard Comercial', description: 'Visão geral de vendas, pedidos e metas.', route: '/pageprincipal/vendas', icon: BarChart3 },
  { label: 'Novo Pedido', description: 'Registre pedidos de venda na carteira oficial.', route: '/pageprincipal/vendas/novo-pedido', icon: FileText },
  { label: 'Status do Pedido', description: 'Acompanhe andamento e situação dos pedidos.', route: '/pageprincipal/vendas/status', icon: ClipboardList },
  { label: 'PDV / Venda Rápida', description: 'Atendimento e venda rápida.', route: '/pageprincipal/vendas/pdv', icon: Store },
  { label: 'Clientes', description: 'Consulte e mantenha cadastros de clientes.', route: '/pageprincipal/vendas/clientes', icon: Users },
  { label: 'Lista de Preços', description: 'Consulte preços por cliente.', route: '/pageprincipal/vendas/lista-precos-cliente', icon: Wallet },
  { label: 'Orçamentos', description: 'Análise de custos e orçamentos comerciais.', route: '/pageprincipal/vendas/orcamentos', icon: FileText },
  { label: 'Expedição', description: 'Acompanhe a expedição e portaria.', route: '/pageprincipal/vendas/expedicao', icon: Package },
  { label: 'Relatórios', description: 'Indicadores e relatórios de vendas.', route: '/pageprincipal/vendas/relatorios', icon: BarChart3 },
]
