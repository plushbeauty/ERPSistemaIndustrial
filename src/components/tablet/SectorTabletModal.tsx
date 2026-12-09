import { useEffect } from 'react'
import { X } from 'lucide-react'
import { sectorTabletCatalogs, type SectorTabletKey } from './index'
import '../../styles/module-tablet-panel.css'

export default function SectorTabletModal({
  sectorKey,
  onClose,
  onNavigate,
}: {
  sectorKey: SectorTabletKey | null
  onClose: () => void
  onNavigate: (route: string) => void
}) {
  const catalog = sectorKey ? sectorTabletCatalogs[sectorKey] : null

  useEffect(() => {
    if (!catalog) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [catalog, onClose])

  if (!catalog) return null
  const HeaderIcon = catalog.icon

  return (
    <div className="module-tablet-backdrop" role="presentation" onMouseDown={event => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="module-tablet-panel" role="dialog" aria-modal="true" aria-label={catalog.title}>
        <header className="module-tablet-header">
          <img className="module-tablet-logo" src="/logo/logo-marca.png" alt="SYSNQRA ERP Industrial" />
          <div className="module-tablet-heading">
            <span className="module-tablet-section-icon"><HeaderIcon size={20} /></span>
            <div>
              <p>TABLET OPERACIONAL · SYSNQRA</p>
              <h1>{catalog.title}</h1>
              <span>{catalog.description}</span>
            </div>
          </div>
          <button type="button" className="module-tablet-close" onClick={onClose} aria-label="Fechar tablet"><X size={18} /></button>
        </header>
        <nav className="module-tablet-grid" aria-label={`Rotinas de ${catalog.title}`}>
          {catalog.items.map((item, index) => {
            const Icon = item.icon
            const pending = !item.route
            const badge = item.badge ?? (item.status === 'updated' ? 'ATUALIZADO' : pending ? 'Rota pendente' : null)
            return (
              <button
                key={item.label + index}
                type="button"
                disabled={pending}
                className={`module-tablet-card ${item.badge === 'NOVO' || item.badge === 'ATUALIZADO' || item.status === 'updated' ? 'is-highlighted' : ''}`}
                title={pending ? item.description + ' — rota operacional ainda não integrada.' : item.description}
                onClick={() => item.route && onNavigate(item.route)}
              >
                <span className="module-tablet-card-icon"><Icon size={20} strokeWidth={1.9} /></span>
                <strong>{item.label}</strong>
                <span>{item.description}</span>
                {badge && <small className="sector-tablet-badge">{badge}</small>}
              </button>
            )
          })}
        </nav>
        <footer className="module-tablet-footer">SYSNQRA ERP INDUSTRIAL · Rotinas conforme rotas e permissões registradas</footer>
      </section>
    </div>
  )
}
