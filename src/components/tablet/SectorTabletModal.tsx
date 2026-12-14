/**
 * @AUTOR: FernandoSch
 * @AUTORIDADE: Proprietário do SYSNQRA ERP INDUSTRIAL
 * @DATA_REVISAO: 2026-12-14
 * @REVISAO: REV-TABLETS-ESPELHO-QUALIDADE-20261214-01
 * @STATUS: Estrutura visual copiada do ModuleTabletMenuModal aprovado; conteúdo e rotas setoriais preservados.
 */
import { useEffect } from 'react'
import { sectorTabletCatalogs, type SectorTabletKey } from './index'
import '../../styles/sector-tablet.css'

type SectorTabletModalProps = {
  sectorKey: SectorTabletKey | null
  onClose: () => void
  onNavigate: (route: string) => void
}

export default function SectorTabletModal({ sectorKey, onClose, onNavigate }: SectorTabletModalProps) {
  const panel = sectorKey ? sectorTabletCatalogs[sectorKey] : null

  useEffect(() => {
    if (!panel) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose, panel])

  if (!panel) return null

  const PanelIcon = panel.icon

  return (
    <div
      className="module-tablet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Painel setorial: ${panel.title}`}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="module-tablet-panel">
        <header className="module-tablet-header">
          <img src="/logo/logo.png" alt="SYSNQRA ERP & SGQ INDUSTRIAL" className="module-tablet-logo" />
          <div className="module-tablet-heading">
            <span className="module-tablet-section-icon" aria-hidden="true"><PanelIcon size={24} /></span>
            <div>
              <p>PAINEL DE MÓDULOS</p>
              <h1>{panel.title}</h1>
              <span>{panel.description}</span>
            </div>
          </div>
          <button type="button" className="module-tablet-close" onClick={onClose} aria-label="Fechar painel de módulos">×</button>
        </header>

        {panel.items.length > 0 ? (
          <nav className="module-tablet-grid" aria-label={`Rotinas de ${panel.title}`}>
            {panel.items.map(({ label, description, route, icon: Icon, status, badge }) => {
              const auditUpdated = status === 'updated' || badge === 'ATUALIZADO' || badge === 'NOVO'
              return (
                <button
                  key={label}
                  type="button"
                  disabled={!route}
                  className={`module-tablet-card ${route ? '' : 'module-tablet-card-disabled'}`}
                  title={route ? description : `${description} Rota operacional ainda não integrada.`}
                  onClick={() => route && onNavigate(route)}
                >
                  <span
                    className={`module-tablet-card-icon${auditUpdated ? ' is-audit-updated' : ''}`}
                    aria-label={auditUpdated ? 'Ícone temporariamente destacado: página atualizada nesta revisão' : undefined}
                    title={auditUpdated ? 'Atualizado nesta revisão — destaque temporário de auditoria' : undefined}
                  >
                    <Icon size={34} strokeWidth={2} />
                  </span>
                  <strong>{label}</strong>
                  <span>{route ? description : 'Rota ainda não integrada'}</span>
                </button>
              )
            })}
          </nav>
        ) : (
          <p className="module-tablet-empty" role="status">
            Nenhuma rotina operacional está cadastrada para este setor no momento.
          </p>
        )}

        <footer className="module-tablet-footer">SYSNQRA ERP INDUSTRIAL · Acesso conforme permissões da sessão</footer>
      </section>
    </div>
  )
}
