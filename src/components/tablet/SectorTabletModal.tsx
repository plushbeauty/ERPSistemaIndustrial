/**
 * @AUTOR: FernandoSch
 * @AUTORIDADE: Proprietário do SYSNQRA ERP INDUSTRIAL
 * @DATA_REVISAO: 2026-12-14
 * @REVISAO_BASE: REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
 * @REVISAO: REV-TABLET-SETORIAL-CONTRASTE-PAGINAS-20261214-01
 */
import { useEffect } from 'react'
import { X } from 'lucide-react'
import { sectorTabletCatalogs, type SectorTabletKey } from './index'
import '../../styles/sector-tablet.css'

type SectorTabletModalProps = {
  sectorKey: SectorTabletKey | null
  onClose: () => void
  onNavigate: (route: string) => void
}

export default function SectorTabletModal({ sectorKey, onClose, onNavigate }: SectorTabletModalProps) {
  const catalog = sectorKey ? sectorTabletCatalogs[sectorKey] : null

  useEffect(() => {
    if (!catalog) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [catalog, onClose])

  if (!catalog) return null

  const HeaderIcon = catalog.icon
  return (
    <div className="sector-tablet-overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="sector-tablet-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={catalog.title}
        onMouseDown={event => event.stopPropagation()}
      >
        <header className="sector-tablet-header">
          <span className="sector-tablet-brand-icon"><HeaderIcon size={22} /></span>
          <div className="sector-tablet-heading">
            <strong>{catalog.title}</strong>
            <p>{catalog.description}</p>
          </div>
          <button type="button" className="sector-tablet-close" onClick={onClose} aria-label="Fechar tablet">
            <X size={20} />
          </button>
        </header>

        <div className="sector-tablet-content">
          <nav className="sector-tablet-grid" aria-label={`Rotinas de ${catalog.title}`}>
            {catalog.items.map((item, index) => {
              const Icon = item.icon
              const pending = !item.route
              const badge = item.badge ?? (item.status === 'updated' ? 'ATUALIZADO' : pending ? 'AGUARDANDO BANCO' : 'DISPONÍVEL')
              const highlighted = item.badge === 'NOVO' || item.badge === 'ATUALIZADO' || item.status === 'updated'
              return (
                <button
                  key={item.label + index}
                  type="button"
                  disabled={pending}
                  className={`sector-tablet-card${highlighted ? ' is-highlighted' : ''}`}
                  title={item.description}
                  onClick={() => item.route && onNavigate(item.route)}
                >
                  <span className="sector-tablet-card-top">
                    <span className="sector-tablet-card-icon"><Icon size={18} strokeWidth={1.9} /></span>
                    <span className="sector-tablet-card-number">{String(index + 1).padStart(2, '0')}</span>
                  </span>
                  <strong>{item.label}</strong>
                  <span className="sector-tablet-card-description">{item.description}</span>
                  {badge && <small className={`sector-tablet-badge${highlighted ? ' is-new' : ''}`}>{badge}</small>}
                  {item.route && <code className="sector-tablet-card-route">{item.route}</code>}
                </button>
              )
            })}
          </nav>
        </div>

        <footer className="sector-tablet-footer">
          SYSNQRA ERP INDUSTRIAL <span>·</span> Rotinas operacionais do setor
        </footer>
      </section>
    </div>
  )
}
