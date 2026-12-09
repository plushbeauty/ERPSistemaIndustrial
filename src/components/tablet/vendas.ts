import { BarChart3, ClipboardList, FileText, Handshake, Package, ShoppingCart, Store, Users } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const vendas: readonly SectorTabletItem[] = [
  { label: 'Dashboard Comercial', description: 'Visão geral e indicadores de vendas.', route: '/pageprincipal/vendas', icon: BarChart3 },
  { label: 'Status do Pedido', description: 'Acompanhamento do status dos pedidos.', route: '/pageprincipal/vendas/status', icon: ClipboardList },
  { label: 'Pedidos e Faturamento', description: 'Pedidos comerciais e faturamento.', route: '/pageprincipal/vendas/pedidos-faturamento', icon: FileText },
  { label: 'Novo Pedido', description: 'Registro e acompanhamento de novos pedidos.', route: '/pageprincipal/vendas/novo-pedido', icon: ShoppingCart },
  { label: 'PDV / Venda Rápida', description: 'Operação de venda rápida.', route: '/pageprincipal/vendas/pdv', icon: Store },
  { label: 'Catálogo Digital', description: 'Catálogo digital de produtos.', route: '/pageprincipal/vendas/catalogo-digital', icon: Package },
  { label: 'Gestão do Catálogo', description: 'Gestão de itens e publicação do catálogo.', route: '/pageprincipal/vendas/catalogo-digital/gestao', icon: Package },
  { label: 'Lista de Preços por Cliente', description: 'Consulta e gestão de preços por cliente.', route: '/pageprincipal/vendas/lista-precos-cliente', icon: FileText },
  { label: 'Orçamentos e Análise de Custos', description: 'Orçamentos e análise de custos.', route: '/pageprincipal/vendas/orcamentos', icon: Handshake },
  { label: 'Metas', description: 'Metas e acompanhamento comercial.', route: '/pageprincipal/vendas/metas', icon: BarChart3 },
  { label: 'Relatórios', description: 'Relatórios comerciais.', route: '/pageprincipal/vendas/relatorios', icon: FileText },
  { label: 'Vendas · Gráficos', description: 'Gráficos e indicadores de vendas.', route: '/pageprincipal/vendas/dashboard-graficos', icon: BarChart3 },
]
