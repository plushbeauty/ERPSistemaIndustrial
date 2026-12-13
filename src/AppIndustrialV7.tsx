/**
 
  * Data Revisao 13/12/2026
 * SYSNQRA ERP INDUSTRIAL — abertura do painel principal.
 * Autoria original: FernandoSch.
 * Revisão visual: alinhamento com Lista Mestra SGQ, Editor de IT e imagem principal aprovada.
 * @DATA_REVISAO_APROVACAO: 2026-12-13
 * @REVISAO: REV-APP-INDUSTRIAL-V7-IMAGEM-E-ROTAS-20261213-01
 * @STATUS_APROVACAO: atualização solicitada pelo proprietário; rotas canônicas preservadas.
 * Instalação: substituir src/AppIndustrialV7.tsx no ERP original.
 * Mantém o DashboardPrincipal, suas consultas e a navegação original.
 */
import { Link, useNavigate } from 'react-router-dom'
import { ClipboardList, Factory, FilePenLine, Gauge, Home, ShieldCheck } from 'lucide-react'
import DashboardPrincipal from './components/IndustrialCommandDashboard'

const shortcuts = [
  { title: 'Qualidade / SGQ', description: 'Painel de gestão da qualidade', path: '/pageprincipal/qualidade', Icon: ShieldCheck },
  { title: 'Lista Mestra', description: 'Controle de documentos SGQ', path: '/pageprincipal/qualidade/lista-mestre', Icon: ClipboardList },
  { title: 'Editor de IT', description: 'Instruções de trabalho e revisões', path: '/pageprincipal/qualidade/editor-it', Icon: FilePenLine },
  { title: 'PCP', description: 'Planejamento e controle da produção', path: '/pageprincipal/pcp', Icon: Gauge },
] as const

export default function AppIndustrialV7() {
  const navigate = useNavigate()
  // Preserva o contrato de navegação do arquivo enviado.
  const handleNavigate = (route: string) => {
    if (route === '/pageprincipal' || route.startsWith('/pageprincipal/')) {
      navigate(route)
    } else if (route === '/fiscal' || route.startsWith('/fiscal/')) {
      navigate('/pageprincipal/fiscal')
    } else if (route === '/paquimetro' || route === '/qualidade/paquimetro') {
      navigate('/pageprincipal/paquimetro')
    } else if (route.startsWith('/pcp')) {
      navigate('/pageprincipal/pcp')
    } else {
      navigate('/pageprincipal')
    }
  }

  return (
    <div className="sgq-industrial-opening">
      <style>{openingStyles}</style>
      <header className="sgq-opening-header">
        <nav className="sgq-opening-breadcrumb" aria-label="Localização no sistema">
          <Link to="/pageprincipal"><Home size={12} aria-hidden="true" /> Início</Link>
          <span aria-hidden="true">/</span><span aria-current="page">Painel industrial</span>
        </nav>
        <div className="sgq-opening-title-row">
          <div className="sgq-opening-title-group">
            <span className="sgq-opening-mark" aria-hidden="true"><Factory size={24} /></span>
            <div>
              <p className="sgq-opening-eyebrow">SYSNQRA · ERP & SGQ INDUSTRIAL</p>
              <h1>Painel de Gestão Industrial</h1>
              <p className="sgq-opening-subtitle">Produção, qualidade e documentos em um único ambiente de trabalho.</p>
            </div>
          </div>
          <Link className="sgq-opening-primary" to="/pageprincipal/qualidade/lista-mestre">
            <ClipboardList size={15} aria-hidden="true" /> Abrir Lista Mestra
          </Link>
        </div>
      </header>

      <section className="sgq-opening-principal-art" aria-label="Imagem principal do SYSNQRA ERP Industrial">
        <img src="/images/principal.png" alt="SYSNQRA ERP Industrial — imagem principal do sistema" loading="eager" decoding="async" />
      </section>

      <nav className="sgq-opening-shortcuts" aria-label="Acessos rápidos do painel industrial">
        {shortcuts.map(({ title, description, path, Icon }) => (
          <Link key={path} to={path} className="sgq-opening-shortcut">
            <span className="sgq-opening-shortcut-icon" aria-hidden="true"><Icon size={18} /></span>
            <span className="sgq-opening-shortcut-text"><strong>{title}</strong><span>{description}</span></span>
            <span className="sgq-opening-arrow" aria-hidden="true">→</span>
          </Link>
        ))}
      </nav>

      <section className="sgq-opening-workspace" aria-label="Indicadores e operação industrial">
        <div className="sgq-opening-section-title">
          <span><Gauge size={14} aria-hidden="true" /> Visão geral da operação</span>
          <span className="sgq-opening-section-caption">Indicadores do painel existente</span>
        </div>
        <DashboardPrincipal onNavigate={handleNavigate} />
      </section>
      <footer className="sgq-opening-footer">SYSNQRA ERP INDUSTRIAL · Gestão integrada de produção e qualidade</footer>
    </div>
  )
}

// Estilos locais: não alteram login, menus, relatórios ou outras telas do ERP.
const openingStyles = `
.sgq-industrial-opening{--sgq-ink:#123b50;--sgq-action:#087f9d;--sgq-line:#d6e0e7;--sgq-surface:#f4f8fa;--sgq-muted:#587080;width:100%;min-width:0;background:var(--sgq-surface);color:var(--sgq-ink);font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:12px;box-sizing:border-box}
.sgq-industrial-opening *{box-sizing:border-box}
.sgq-industrial-opening a{color:inherit;text-decoration:none}
.sgq-industrial-opening a:focus-visible{outline:3px solid var(--sgq-action);outline-offset:3px}
.sgq-industrial-opening .sgq-opening-header{background:#fff;border:1px solid var(--sgq-line);border-radius:3px;border-top:3px solid var(--sgq-ink);padding:12px 16px}
.sgq-industrial-opening .sgq-opening-breadcrumb{display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:11px;color:var(--sgq-muted)}
.sgq-industrial-opening .sgq-opening-breadcrumb a{display:inline-flex;align-items:center;gap:5px}
.sgq-industrial-opening .sgq-opening-breadcrumb a:hover{text-decoration:underline}
.sgq-industrial-opening .sgq-opening-title-row{display:flex;align-items:center;justify-content:space-between;gap:20px}
.sgq-industrial-opening .sgq-opening-title-group{display:flex;align-items:center;gap:12px;min-width:0}
.sgq-industrial-opening .sgq-opening-title-group>div{min-width:0}
.sgq-industrial-opening .sgq-opening-mark{display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--sgq-line);background:var(--sgq-surface);border-radius:3px;flex-shrink:0}
.sgq-industrial-opening .sgq-opening-eyebrow{margin:0 0 4px;color:var(--sgq-muted);font-size:10px;font-weight:700;letter-spacing:.1em}
.sgq-industrial-opening .sgq-opening-header h1{margin:0;color:var(--sgq-ink);font-size:22px;line-height:1.25;font-weight:800;letter-spacing:-.025em;overflow-wrap:anywhere}
.sgq-industrial-opening .sgq-opening-subtitle{margin:5px 0 0;color:var(--sgq-muted);font-size:12px;line-height:1.5}
.sgq-industrial-opening .sgq-opening-primary{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:8px 12px;border:1px solid var(--sgq-action);border-radius:3px;background:var(--sgq-action);color:#fff;font-size:12px;font-weight:700;white-space:nowrap}
.sgq-industrial-opening .sgq-opening-primary:hover{background:#0b6c86;border-color:#0b6c86}
.sgq-industrial-opening .sgq-opening-principal-art{width:100%;margin:10px 0;overflow:hidden;border:1px solid var(--sgq-line);border-radius:3px;background:#fff}
.sgq-industrial-opening .sgq-opening-principal-art img{display:block;width:100%;height:auto;max-height:220px;object-fit:contain;object-position:center}
.sgq-industrial-opening .sgq-opening-shortcuts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:10px 0}
.sgq-industrial-opening .sgq-opening-shortcut{display:grid;grid-template-columns:32px minmax(0,1fr) 12px;align-items:center;gap:9px;min-height:66px;padding:10px 12px;background:#fff;border:1px solid var(--sgq-line);border-radius:3px;transition:border-color .15s,background-color .15s}
.sgq-industrial-opening .sgq-opening-shortcut:hover{border-color:var(--sgq-action);background:#edf7fa}
.sgq-industrial-opening .sgq-opening-shortcut-icon{display:grid;place-items:center;width:32px;height:32px;background:var(--sgq-surface);border:1px solid var(--sgq-line);border-radius:3px;color:var(--sgq-action)}
.sgq-industrial-opening .sgq-opening-shortcut-text{display:flex;flex-direction:column;gap:4px;min-width:0;overflow-wrap:anywhere}
.sgq-industrial-opening .sgq-opening-shortcut-text strong{font-size:12px;font-weight:800}
.sgq-industrial-opening .sgq-opening-shortcut-text>span{font-size:10px;line-height:1.4;color:var(--sgq-muted)}
.sgq-industrial-opening .sgq-opening-arrow{color:var(--sgq-action);font-size:16px}
.sgq-industrial-opening .sgq-opening-workspace{min-width:0;border:1px solid var(--sgq-line);border-radius:3px;background:#fff}
.sgq-industrial-opening .sgq-opening-section-title{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 12px;background:var(--sgq-ink);color:#fff;font-size:11px;font-weight:700}
.sgq-industrial-opening .sgq-opening-section-title>span:first-child{display:inline-flex;align-items:center;gap:7px}
.sgq-industrial-opening .sgq-opening-section-caption{font-size:10px;font-weight:400;color:#dce9ef}
.sgq-industrial-opening .sgq-opening-footer{padding:12px 4px 2px;font-size:10px;color:var(--sgq-muted);text-align:right;line-height:1.5}
@media(max-width:1000px){.sgq-industrial-opening .sgq-opening-shortcuts{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.sgq-industrial-opening{padding:8px}.sgq-industrial-opening .sgq-opening-header{padding:12px}.sgq-industrial-opening .sgq-opening-title-row{flex-direction:column;align-items:stretch;gap:12px}.sgq-industrial-opening .sgq-opening-title-group{align-items:flex-start;gap:9px}.sgq-industrial-opening .sgq-opening-header h1{font-size:19px}.sgq-industrial-opening .sgq-opening-shortcuts{grid-template-columns:minmax(0,1fr)}.sgq-industrial-opening .sgq-opening-primary{min-height:42px}.sgq-industrial-opening .sgq-opening-shortcut{min-height:60px}.sgq-industrial-opening .sgq-opening-section-title{flex-wrap:wrap}.sgq-industrial-opening .sgq-opening-footer{text-align:left}}
@media(prefers-reduced-motion:reduce){.sgq-industrial-opening .sgq-opening-shortcut{transition:none}}
`
