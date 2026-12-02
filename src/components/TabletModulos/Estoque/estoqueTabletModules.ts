/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo Estoque centralizado. */
import { Boxes, ClipboardCheck, Percent } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const estoqueTabletModules: readonly TabletModuleItem[] = [
  { label: 'Auditoria de saldos', description: 'Confira saldos registrados no estoque.', route: '/pageprincipal/estoque/auditoria-saldos', icon: ClipboardCheck },
  { label: 'Balanço de estoque', description: 'Consulte e execute o balanço disponível.', route: '/pageprincipal/estoque/balanco', icon: Boxes },
  { label: 'Regras de depreciação', description: 'Consulte as regras cadastradas.', route: '/pageprincipal/estoque/depreciacao', icon: Percent },
]
