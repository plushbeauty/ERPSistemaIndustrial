/** @AUTOR: FernandoSchu · REV-TABLET-MANUTENCAO-20261203-01 — atalhos para rotinas de manutenção existentes. */
import { ClipboardList, Wrench } from 'lucide-react'
import type { TabletModuleItem } from '../types'

export const manutencaoTabletModules: readonly TabletModuleItem[] = [
  { label: 'Ordens de Manutenção (TPM)', description: 'Consulte e acompanhe ordens de manutenção preventiva e corretiva.', route: '/pageprincipal/manutencao/ordens-servico', icon: ClipboardList, accent: 'orange' },
  { label: 'Central de Manutenção', description: 'Visão geral e programação das rotinas de manutenção.', route: '/pageprincipal/manutencao', icon: Wrench },
]
