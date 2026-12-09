import { Archive, BarChart3, Barcode, Boxes, ClipboardCheck, ClipboardList, Clock, LogOut, Package, Percent, Search, Scale, Warehouse } from 'lucide-react'
import type { SectorTabletItem } from './types'
export const estoque: readonly SectorTabletItem[] = [
  { label: 'Saldos de Estoque', description: 'Saldo por item, empresa e lote.', route: '/pageprincipal/estoque/saldos', icon: Boxes },
  { label: 'Endereços Físicos', description: 'Endereçamento físico de materiais.', route: '/pageprincipal/estoque/enderecos', icon: Warehouse },
  { label: 'Movimentações', description: 'Entradas, saídas e transferências.', route: '/pageprincipal/estoque/movimentacoes', icon: ClipboardList },
  { label: 'Ajustes', description: 'Ajustes e correções de estoque.', route: '/pageprincipal/estoque/ajustes', icon: Package },
  { label: 'Separação', description: 'Separação de materiais para atendimento.', route: '/pageprincipal/estoque/separacao', icon: ClipboardCheck },
  { label: 'Recebimento de Lotes', description: 'Entrada e conferência por lote.', route: '/pageprincipal/estoque/recebimento-lotes', icon: Archive },
  { label: 'Validade e FIFO / PEPS', description: 'Controle de validade e giro de lotes.', route: '/pageprincipal/estoque/validade', icon: Clock },
  { label: 'Etiquetas e Código de Barras', description: 'Impressão e rastreio por etiqueta.', route: '/pageprincipal/estoque/etiquetas', icon: Barcode },
  { label: 'Curva ABC de Valorização', description: 'Classificação e valorização do estoque.', route: '/pageprincipal/estoque/curva-abc', icon: BarChart3 },
  { label: 'Auditoria de Saldos', description: 'Conferência e auditoria de saldos.', route: '/pageprincipal/estoque/auditoria-saldos', icon: Scale },
  { label: 'Balanço de Estoque', description: 'Inventário e balanço de estoque.', route: '/pageprincipal/estoque/balanco', icon: Archive },
  { label: 'Regras de Depreciação', description: 'Regras de depreciação de estoque.', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
  { label: 'Rastreabilidade de Lotes', description: 'Rastreamento de lotes e movimentos.', route: '/pageprincipal/estoque/rastreabilidade', icon: Search },
  { label: 'Inventário Mestre / FIFO e Lotes', description: 'Inventário mestre, FIFO e rastreabilidade.', route: '/pageprincipal/almoxarifado/inventario-mestre', icon: Warehouse },
  { label: 'Controle e Saída de Material', description: 'Controle de saída e baixa de materiais.', route: '/pageprincipal/almoxarifado/saida-material', icon: LogOut },
  { label: 'Movimentações e Saldos', description: 'Movimentação e saldo do almoxarifado.', route: '/pageprincipal/estoque/movimentacao-saldo', icon: Package, status: 'updated' },
]
