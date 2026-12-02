import type { ReactNode } from 'react'
import FiscalSidebar from './FiscalSidebar'

export default function FiscalModuleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="erp-dense fiscal-workspace min-h-full bg-slate-50">
      <FiscalSidebar />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
