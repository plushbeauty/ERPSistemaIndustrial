/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-14
 * @REVISAO: REV-WINDOWS11-TASKBAR-RESTORE-20261214-01 — barra inferior Windows 11 com atalhos reais, pesquisa, menu Iniciar e bandeja do sistema.
 * @STATUS_APROVACAO: RESTAURAÇÃO AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-14; hash protegido pelo contrato de telas oficiais; validação visual final pendente.
 */
import { useEffect, useRef, useState } from 'react'
import { BarChart3, BatteryFull, CalendarClock, ClipboardList, Factory, FilePlus2, Home, LayoutGrid, ListChecks, Package, Power, Ruler, Search, Settings, ShieldCheck, ShoppingCart, Users, Volume2, Wifi, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type AppShortcut = { id: string; nome: string; icone: LucideIcon; cor: string }
const APPS: AppShortcut[] = [
  { id: 'home', nome: 'Principal', icone: Home, cor: '#2D8DB8' },
  { id: 'rh', nome: 'RH', icone: Users, cor: '#0F766E' },
  { id: 'fichas', nome: 'Fichas de Processo', icone: ClipboardList, cor: '#2563EB' },
  { id: 'pcp', nome: 'PCP', icone: CalendarClock, cor: '#123B50' },
  { id: 'paq', nome: 'Paquímetro', icone: Ruler, cor: '#0E7490' },
  { id: 'fiscal', nome: 'Fiscal', icone: FilePlus2, cor: '#1D4ED8' },
  { id: 'compras', nome: 'Compras', icone: ShoppingCart, cor: '#0F766E' },
  { id: 'solicitacao', nome: 'Solicitações', icone: ListChecks, cor: '#2D8DB8' },
  { id: 'requisicoes', nome: 'Requisições', icone: Package, cor: '#164E63' },
  { id: 'rpnc', nome: 'RPNC / SGQ', icone: ShieldCheck, cor: '#1E40AF' },
  { id: 'maquinas', nome: 'Máquinas', icone: Factory, cor: '#0F766E' },
  { id: 'manutencao', nome: 'Manutenção', icone: Wrench, cor: '#334155' },
  { id: 'indicadores', nome: 'Indicadores', icone: BarChart3, cor: '#0369A1' },
  { id: 'configuracoes', nome: 'Configurações', icone: Settings, cor: '#475569' },
]
type Props = { ativo?: string; usuario?: string; onAbrir?: (id: string) => void; onDesligar?: () => void | Promise<void> }

export function BarraWindows11({ ativo = 'home', usuario = 'Usuário ERP', onAbrir, onDesligar }: Props) {
  const [menu, setMenu] = useState(false)
  const [busca, setBusca] = useState('')
  const [agora, setAgora] = useState<Date | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setAgora(new Date())
    const timer = window.setInterval(() => setAgora(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const fecharFora = (event: MouseEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) setMenu(false) }
    const fecharEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false) }
    document.addEventListener('mousedown', fecharFora)
    document.addEventListener('keydown', fecharEscape)
    return () => {
      document.removeEventListener('mousedown', fecharFora)
      document.removeEventListener('keydown', fecharEscape)
    }
  }, [])

  const filtrados = APPS.filter(app => app.nome.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR')))
  const abrir = (id: string) => { onAbrir?.(id); setMenu(false) }

  return (
    <div ref={ref}>
      <style>{css}</style>
      {menu && (
        <section className="w11-start" role="dialog" aria-label="Menu Iniciar SYSNQRA">
          <label className="w11-search">
            <Search size={16} aria-hidden="true" />
            <input autoFocus value={busca} onChange={event => setBusca(event.target.value)} placeholder="Pesquisar aplicativos" aria-label="Pesquisar aplicativos" />
          </label>
          <div className="w11-title-row"><strong>Fixados</strong><span>SYSNQRA ERP INDUSTRIAL</span></div>
          <div className="w11-grid">
            {filtrados.map(app => {
              const Icon = app.icone
              return <button key={app.id} type="button" className="w11-app" onClick={() => abrir(app.id)}>
                <span className="w11-appicon" style={{ background: app.cor }}><Icon size={20} color="#fff" /></span>
                <span>{app.nome}</span>
              </button>
            })}
            {filtrados.length === 0 && <div className="w11-vazio">Nenhum aplicativo encontrado.</div>}
          </div>
          <div className="w11-foot">
            <div className="w11-user"><span className="w11-avatar"><Users size={16} /></span><span>{usuario}</span></div>
            <button type="button" className="w11-ico" aria-label="Encerrar sessão" title="Encerrar sessão" onClick={() => { setMenu(false); void onDesligar?.() }}><Power size={16} /></button>
          </div>
        </section>
      )}
      <nav className="w11-bar" aria-label="Barra de tarefas Windows 11">
        <div className="w11-center">
          <button type="button" className={'w11-btn ' + (menu ? 'on' : '')} aria-label="Iniciar" aria-expanded={menu} onClick={() => setMenu(value => !value)}><LayoutGrid size={20} color="#2D8DB8" /></button>
          <button type="button" className="w11-btn" aria-label="Pesquisar aplicativos" title="Pesquisar aplicativos" onClick={() => setMenu(true)}><Search size={18} /></button>
          {APPS.slice(0, 6).map(app => {
            const Icon = app.icone
            return <button key={app.id} type="button" className={'w11-btn ' + (ativo === app.id ? 'ativo' : '')} title={app.nome} aria-label={'Abrir ' + app.nome} onClick={() => abrir(app.id)}><Icon size={20} color={app.cor} /></button>
          })}
        </div>
        <div className="w11-tray">
          <div className="w11-sys" aria-label="Indicadores do dispositivo"><Wifi size={15} /><Volume2 size={15} /><BatteryFull size={15} /></div>
          <time className="w11-clock" dateTime={agora?.toISOString()}>
            <span>{agora?.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) ?? '--:--'}</span>
            <span>{agora?.toLocaleDateString('pt-BR') ?? ''}</span>
          </time>
        </div>
      </nav>
    </div>
  )
}

const css = `
.w11-bar{position:fixed;left:0;right:0;bottom:0;height:48px;z-index:1900;display:flex;align-items:center;justify-content:center;padding:0 10px;background:rgba(243,247,249,.94);backdrop-filter:blur(18px) saturate(1.35);border-top:1px solid #D3E3EA;font-family:"Segoe UI",system-ui,sans-serif;color:#123B50}
.w11-center{display:flex;align-items:center;gap:4px}
.w11-btn{position:relative;width:40px;height:40px;border:0;border-radius:6px;background:transparent;display:grid;place-items:center;cursor:pointer;color:#123B50;transition:background .15s}
.w11-btn:hover,.w11-btn.on{background:rgba(255,255,255,.88);box-shadow:0 0 0 1px rgba(18,59,80,.08)}
.w11-btn:active{transform:scale(.96)}
.w11-btn.ativo::after{content:"";position:absolute;bottom:2px;width:16px;height:3px;border-radius:2px;background:#2D8DB8}
.w11-tray{position:absolute;right:8px;display:flex;align-items:center;gap:4px;font-size:11px}
.w11-sys{display:flex;gap:8px;padding:8px 10px;border-radius:6px;color:#315466}
.w11-sys:hover,.w11-clock:hover{background:rgba(255,255,255,.78)}
.w11-clock{display:flex;flex-direction:column;align-items:flex-end;padding:4px 8px;border-radius:6px;line-height:1.25;font-size:10px;font-variant-numeric:tabular-nums;color:#123B50}
.w11-start{position:fixed;bottom:56px;left:50%;transform:translateX(-50%);width:min(600px,94vw);max-height:min(72dvh,620px);z-index:2000;border-radius:10px;background:rgba(246,250,252,.97);backdrop-filter:blur(22px) saturate(1.3);border:1px solid #D3E3EA;box-shadow:0 16px 48px rgba(18,59,80,.22);font-family:"Segoe UI",system-ui,sans-serif;color:#123B50;animation:w11up .18s ease-out;overflow:auto}
@keyframes w11up{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}
.w11-search{margin:20px 24px 8px;display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #D3E3EA;border-radius:5px;padding:8px 12px;color:#587080}
.w11-search input{border:0!important;outline:0!important;box-shadow:none!important;flex:1;min-width:0;font-size:13px;background:transparent;color:#123B50}
.w11-title-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 30px 8px;font-size:13px}
.w11-title-row span{font-size:9px;letter-spacing:.08em;color:#587080}
.w11-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:0 20px 20px;min-height:160px;align-content:start}
.w11-app{border:0;background:transparent;border-radius:6px;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:6px;font-size:11px;cursor:pointer;color:#123B50}
.w11-app:hover{background:rgba(255,255,255,.88)}
.w11-appicon{width:36px;height:36px;border-radius:8px;display:grid;place-items:center}
.w11-vazio{grid-column:1/-1;text-align:center;color:#587080;padding:30px;font-size:12px}
.w11-foot{display:flex;justify-content:space-between;align-items:center;padding:10px 28px;background:#EDF6FA;border-top:1px solid #D3E3EA}
.w11-user{display:flex;align-items:center;gap:10px;font-size:12px;font-weight:650;min-width:0}
.w11-user>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.w11-avatar{width:30px;height:30px;border-radius:50%;background:#D3E3EA;display:grid;place-items:center;color:#123B50}
.w11-ico{border:1px solid #D3E3EA;background:#fff;border-radius:6px;width:34px;height:34px;display:grid;place-items:center;cursor:pointer;color:#123B50}
.w11-ico:hover{background:#EAF6FA;border-color:#2D8DB8}
@media(max-width:640px){.w11-grid{grid-template-columns:repeat(4,minmax(0,1fr));padding:0 12px 14px}.w11-tray .w11-sys{display:none}.w11-center{gap:1px}.w11-btn{width:34px;height:38px}.w11-clock{font-size:9px}.w11-search{margin:14px 12px 8px}}
@media(prefers-reduced-motion:reduce){.w11-start{animation:none}}
@media print{.w11-bar,.w11-start{display:none!important}}
`
