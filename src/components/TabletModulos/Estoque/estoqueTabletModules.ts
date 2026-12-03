/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo Estoque centralizado. */
import { Boxes, ClipboardCheck, FileText, PackageCheck, PackagePlus, Percent, Search, Tag, Truck } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const estoqueTabletModules: readonly TabletModuleItem[] = [
  { label: 'Auditoria de saldos', description: 'Confira saldos registrados no estoque.', route: '/pageprincipal/estoque/auditoria-saldos', icon: ClipboardCheck },
  { label: 'Balanço de estoque', description: 'Consulte e execute o balanço disponível.', route: '/pageprincipal/estoque/balanco', icon: Boxes },
  { label: 'Regras de depreciação', description: 'Consulte as regras cadastradas.', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
  { label: 'Movimentações de Estoque', description: 'Saldos, saídas, transferências e histórico do razão.', route: '/pageprincipal/estoque/movimentacao-saldo', icon: Truck, accent: 'orange' },
  { label: 'Recebimento de Materiais', description: 'Entrada com documento fiscal, conferência e lotes.', route: '/pageprincipal/estoque/recebimento-lotes', icon: PackagePlus },
  { label: 'Saldos', description: 'Consulta de saldo por produto e empresa.', route: '/pageprincipal/estoque/saldos', icon: Search },
  { label: 'Ajustes', description: 'Ajustes autorizados e rastreados do estoque.', route: '/pageprincipal/estoque/ajustes', icon: FileText },
  { label: 'Separação', description: 'Separação e atendimento de pedidos.', route: '/pageprincipal/estoque/separacao', icon: PackageCheck },
  { label: 'Etiquetas', description: 'Impressão e identificação de materiais.', route: '/pageprincipal/estoque/etiquetas', icon: Tag },
  { label: 'Endereços', description: 'Almoxarifados e endereços físicos.', route: '/pageprincipal/estoque/enderecos', icon: Boxes },
  { label: 'Validade e Lotes', description: 'Controle de validade e rastreabilidade.', route: '/pageprincipal/estoque/validade', icon: ClipboardCheck },
  { label: 'Rastreabilidade', description: 'Rastreio de lotes e movimentações.', route: '/pageprincipal/estoque/rastreabilidade', icon: Search },
  { label: 'Curva ABC', description: 'Classificação e análise de giro do estoque.', route: '/pageprincipal/estoque/curva-abc', icon: Percent },
]
