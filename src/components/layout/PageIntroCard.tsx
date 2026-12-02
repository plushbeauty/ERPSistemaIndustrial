/**
 * @DATA_REVISAO_APROVACAO: 2026-12-02
 * @REVISAO: REV-ABERTURA-MODULOS-IMAGEM-20261202-01 — imagem do Top Card passa a ser atalho acessível para o painel flutuante do módulo correspondente; mantém a ajuda operacional existente.
 * @AUTOR: FernandoSch
 */
import { useState } from 'react'
import { CircleHelp, X } from 'lucide-react'
import '../../styles/page-intro-card.css'

export type PageIntroHelp = {
  fill?: string[]
  use?: string[]
  watch?: string
}

export type PageIntro = {
  module?: string
  title: string
  description: string
  help?: PageIntroHelp
  onImageClick?: () => void
}

const MODULE_ARTS = [
  { match: /qualidade|sgq|rnc|rpnc|metrologia|auditoria/i, src: '/images/carrossel/qualidade-sgq.png' },
  { match: /pcp|engenharia|chão de fábrica|produção|processo|máquina/i, src: '/images/carrossel/pcp-chao-de-fabrica.png' },
  { match: /rh|departamento pessoal|manutenção|pessoas/i, src: '/images/carrossel/rh-manutencao-gestao.png' },
  { match: /estoque|almoxarifado|compras|vendas|recebimento|expedição|produto|comercial|financeiro|fiscal/i, src: '/images/carrossel/estoque-compras-vendas.png' },
] as const

function resolveModuleArt(module: string | undefined, title: string) {
  const context = `${module ?? ''} ${title}`
  return MODULE_ARTS.find((item) => item.match.test(context))?.src
    ?? '/images/carrossel/estoque-compras-vendas.png'
}

export default function PageIntroCard({ module, title, description, help, onImageClick }: PageIntro & { onImageClick?: () => void }) {
  const [open, setOpen] = useState(false)
  const fillItems = help?.fill ?? []
  const useItems = help?.use ?? []
  const hasHelp = fillItems.length > 0 || useItems.length > 0 || Boolean(help?.watch)
  const panelId = `erp-page-intro-help-${title.replace(/[^a-zA-Z0-9]/g, '')}`
  const art = resolveModuleArt(module, title)

  return (
    <header className="erp-page-intro" aria-label={`Apresentação do módulo ${title}`}>
      {onImageClick ? (
        <button
          type="button"
          className="erp-page-intro-art-button"
          onClick={onImageClick}
          aria-label={`Abrir painel do módulo ${module ?? title}`}
          title={`Abrir painel do módulo ${module ?? title}`}
        >
          <img className="erp-page-intro-art" src={art} alt={`Abrir painel do módulo ${module ?? title}`} loading="lazy" />
        </button>
      ) : (
        <img className="erp-page-intro-art" src={art} alt={`Imagem ilustrativa do setor ${module ?? title}`} loading="lazy" />
      )}
      <div className="erp-page-intro-content">
        {module && <p className="erp-page-intro-module">{module}</p>}
        <h1>{title}</h1>
        <p className="erp-page-intro-description"><span className="erp-page-intro-lead">O que você encontra:</span> {description}</p>
        {hasHelp && (
          <button
            type="button"
            className="erp-btn-secondary erp-page-intro-help-toggle"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
          >
            <CircleHelp size={14} />
            {open ? 'Fechar ajuda' : 'Ajuda'}
          </button>
        )}
      </div>
      {hasHelp && open && (
        <div id={panelId} role="region" aria-label={`Orientação de uso de ${title}`} className="erp-page-intro-help">
          <div className="erp-page-intro-help-head">
            <h2>Orientação rápida · {title}</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar orientação"><X size={14} /></button>
          </div>
          {fillItems.length > 0 && (
            <section className="erp-page-intro-help-block">
              <h3>Como preencher</h3>
              <ul>{fillItems.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {useItems.length > 0 && (
            <section className="erp-page-intro-help-block">
              <h3>Como utilizar no sistema</h3>
              <ul>{useItems.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {help?.watch && <p className="erp-page-intro-help-note">{help.watch}</p>}
        </div>
      )}
    </header>
  )
}
