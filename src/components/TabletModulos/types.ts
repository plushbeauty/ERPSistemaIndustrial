import type { LucideIcon } from 'lucide-react'

export type TabletModuleItem = {
  label: string
  description: string
  route: string | null
  icon: LucideIcon
  minNivel?: number
  accent?: 'orange'
}

export type TabletModulePanel = {
  label: string
  description: string
  icon: LucideIcon
  items: readonly TabletModuleItem[]
}
