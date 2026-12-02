/** @AUTOR: FernandoSchu · REV-TABLET-MODULOS-20261202-02 — catálogo Fiscal centralizado. */
import { Archive, BookOpen, ClipboardCheck, FileCheck2, FileText, Landmark, Percent } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const fiscalTabletModules: readonly TabletModuleItem[] = [
  { label: 'Central Fiscal', description: 'Documentos, liberações e relatórios fiscais.', route: '/pageprincipal/fiscal', icon: Landmark },
  { label: 'Emissão de NF-e', description: 'Emita notas a partir dos pedidos autorizados.', route: '/pageprincipal/fiscal/emissao', icon: FileCheck2 },
  { label: 'Ano fiscal', description: 'Consulte e gerencie o período fiscal.', route: '/pageprincipal/fiscal/ano', icon: BookOpen },
  { label: 'Classificação fiscal', description: 'Consulte classificações tributárias.', route: '/pageprincipal/fiscal/classificacao', icon: BookOpen },
  { label: 'Auditoria documental', description: 'Acompanhe documentos e pendências.', route: '/pageprincipal/fiscal/auditoria-documental', icon: ClipboardCheck },
  { label: 'Estorno de lançamentos', description: 'Acesse o fluxo de estorno fiscal.', route: '/pageprincipal/fiscal/estorno', icon: Percent },
  { label: 'Painel razão geral', description: 'Consulte os lançamentos do razão.', route: '/pageprincipal/fiscal/razao', icon: Archive },
]
