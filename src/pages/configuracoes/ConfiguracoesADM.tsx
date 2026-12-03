/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-CONFIGURACOES-ADM-20261201-01 — navegação lateral responsiva, visão geral agrupada e seleção de empresa para edição pelo Master.
 * @STATUS_APROVACAO: OPERAÇÕES ADMINISTRATIVAS EXISTENTES, RBAC, RLS E LIMITES DE BACKUP/SEGURANÇA PRESERVADOS.
 *
 * A tela usa o shell global. Não duplica cabeçalho superior nem barra de tarefas.
 * A seleção do Master é apenas contexto de edição: nunca grava empresa_id no usuário Master.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight, BarChart3, Building2, DatabaseBackup, FileClock, KeyRound,
  LayoutDashboard, LockKeyhole, Network, Search, Settings, ShieldCheck, UsersRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import CompanySettings from '../../components/CompanySettings'
import UsuariosAdmin from '../UsuariosAdmin'
import ConfiguracaoBackups from './ConfiguracaoBackups'
import ConfiguracaoCodificacaoAreas from './ConfiguracaoCodificacaoAreas'
import ConfiguracaoLogs from './ConfiguracaoLogs'
import ConfiguracaoPermissoes from './ConfiguracaoPermissoes'
import ConfiguracaoSeguranca from './ConfiguracaoSeguranca'
import ConfiguracaoPerfis from './ConfiguracaoPerfis'
import ConfiguracaoIntegracoes from './ConfiguracaoIntegracoes'
import ConfiguracaoSistema from './ConfiguracaoSistema'

type Item = { path: string; label: string; description: string; icon: LucideIcon }
type Group = { label: string; items: Item[] }
type CompanyOption = { id: string; razao_social: string; nome_fantasia: string | null }

const groups: Group[] = [
  { label: 'ADMINISTRAÇÃO', items: [
    { path: '/configuracoes-adm', label: 'Visão geral', description: 'Central administrativa', icon: LayoutDashboard },
    { path: '/configuracoes-adm/empresa', label: 'Empresa e identidade', description: 'Dados da empresa', icon: Building2 },
    { path: '/configuracoes-adm/codificacao', label: 'Codificação e áreas', description: 'Códigos e setores', icon: BarChart3 },
    { path: '/configuracoes-adm/perfis', label: 'Perfis de usuários', description: 'Papéis e níveis', icon: UsersRound },
    { path: '/configuracoes-adm/permissoes', label: 'Permissões RBAC', description: 'Acesso por módulo e ação', icon: ShieldCheck },
  ] },
  { label: 'SEGURANÇA E CONTROLE', items: [
    { path: '/configuracoes-adm/usuarios', label: 'Usuários', description: 'Contas e situação', icon: KeyRound },
    { path: '/configuracoes-adm/seguranca', label: 'Segurança e sessões', description: 'Autenticação e políticas', icon: LockKeyhole },
    { path: '/configuracoes-adm/logs', label: 'Logs e auditoria', description: 'Rastreabilidade', icon: FileClock },
    { path: '/configuracoes-adm/backups', label: 'Backups e recuperação', description: 'Continuidade operacional', icon: DatabaseBackup },
  ] },
  { label: 'PLATAFORMA', items: [
    { path: '/configuracoes-adm/integracoes', label: 'Integrações', description: 'Serviços conectados', icon: Network },
    { path: '/configuracoes-adm/sistema', label: 'Parâmetros do sistema', description: 'Preferências disponíveis', icon: Settings },
  ] },
]
const allItems = groups.flatMap(group => group.items)
const colors = { navy: '#123B50', blue: '#2D8DB8', border: '#CFE1E7' }

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="adm-panel">
    <header className="adm-panel-heading">{title}</header>
    <div className="adm-panel-body">{children}</div>
  </section>
}

function Overview({ navigate }: { navigate: ReturnType<typeof useNavigate> }) {
  return <div className="adm-overview-sections">
    {groups.map(group => <Panel key={group.label} title={group.label}>
      <div className="adm-overview-grid">
        {group.items.filter(item => item.path !== '/configuracoes-adm').map(item => {
          const Icon = item.icon
          return <button key={item.path} type="button" onClick={() => navigate(item.path)} className="adm-overview-item">
            <span className="adm-overview-icon"><Icon size={18} /></span>
            <span className="adm-overview-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
            <ArrowRight size={16} className="adm-overview-arrow" />
          </button>
        })}
      </div>
    </Panel>)}
  </div>
}

function Empresa() {
  const [profile, setProfile] = useState<{ nome: string; empresa_id: string | null; is_master: boolean } | null>(null)
  const [companies, setCompanies] = useState<CompanyOption[]>([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [isMaster, setIsMaster] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    async function loadProfile() {
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        if (!authData.user) throw new Error('É necessário estar autenticado para carregar a empresa.')
        const { data, error: profileError } = await supabase.from('erp_usuarios')
          .select('nome,empresa_id,is_master,nivel_admin')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()
        if (profileError) throw profileError
        if (!data) throw new Error('O usuário autenticado não possui perfil ERP ativo.')

        const { data: permitted, error: permissionError } = await supabase.rpc('erp_has_permission', { p_modulo: 'empresas', p_acao: 'editar' })
        if (permissionError) throw permissionError
        if (permitted !== true) throw new Error('Seu perfil não possui a permissão empresas.editar.')

        const master = data.is_master === true && Number(data.nivel_admin) === 100 && data.empresa_id === null
        if (master) {
          const { data: companyRows, error: companiesError } = await supabase.from('erp_empresas')
            .select('id,razao_social,nome_fantasia')
            .order('razao_social', { ascending: true })
          if (companiesError) throw companiesError
          if (!companyRows?.length) throw new Error('Nenhuma empresa está disponível para seleção conforme as políticas de acesso.')
          if (alive) {
            setCompanies(companyRows as CompanyOption[])
            setSelectedCompanyId(companyRows[0].id)
          }
        } else {
          if (!data.empresa_id) throw new Error('O usuário não possui empresa vinculada. Solicite a regularização do cadastro ao administrador.')
          if (alive) setSelectedCompanyId(data.empresa_id)
        }
        if (alive) {
          setIsMaster(master)
          setProfile({ nome: data.nome, empresa_id: data.empresa_id, is_master: master })
        }
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o perfil.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void loadProfile()
    return () => { alive = false }
  }, [])

  if (loading) return <Panel title="Empresa e identidade">Carregando perfil autenticado…</Panel>
  if (error || !profile) return <Panel title="Empresa e identidade"><div role="alert" className="adm-error">{error || 'Perfil ERP indisponível.'}</div></Panel>
  if (!selectedCompanyId) return <Panel title="Empresa e identidade"><div role="status" className="adm-notice">Selecione uma empresa para consultar sua identidade.</div></Panel>

  return <div className="adm-company-section">
    {isMaster && <div className="adm-company-selector">
      <label htmlFor="adm-company-select">Empresa em contexto de edição</label>
      <select id="adm-company-select" value={selectedCompanyId} onChange={event => setSelectedCompanyId(event.target.value)}>
        {companies.map(company => <option key={company.id} value={company.id}>{company.nome_fantasia || company.razao_social}</option>)}
      </select>
      <small>O contexto selecionado vale somente para esta tela. O cadastro do Master permanece sem empresa vinculada.</small>
    </div>}
    <CompanySettings key={selectedCompanyId} profile={{ ...profile, empresa_id: selectedCompanyId }} />
  </div>
}

function UnavailableSection({ item }: { item: Item }) {
  const details: Record<string, string> = {
    '/configuracoes-adm/seguranca': 'A autenticação e o ciclo de sessão são gerenciados pelo Supabase Auth. Revogação administrativa de sessões, MFA e políticas de senha só serão exibidos como disponíveis quando houver contrato e operação autorizados comprovados.',
  }
  return <Panel title={item.label}>
    <div className="adm-notice"><strong>Auditoria necessária</strong><p>{details[item.path] || 'Não foi identificada uma operação administrativa persistida para esta área.'}</p>
      {item.path === '/configuracoes-adm/seguranca' && <div className="adm-actions"><Link to="/configuracoes-adm/usuarios">USUÁRIOS</Link><Link to="/configuracoes-adm/permissoes">PERMISSÕES RBAC</Link><Link to="/configuracoes-adm/logs">LOGS E AUDITORIA</Link></div>}
    </div>
  </Panel>
}

function SectionContent({ item, navigate }: { item: Item; navigate: ReturnType<typeof useNavigate> }) {
  if (item.path === '/configuracoes-adm') return <Overview navigate={navigate} />
  if (item.path === '/configuracoes-adm/empresa') return <Empresa />
  if (item.path === '/configuracoes-adm/codificacao') return <ConfiguracaoCodificacaoAreas profile={null} />
  if (item.path === '/configuracoes-adm/perfis') return <ConfiguracaoPerfis />
  if (item.path === '/configuracoes-adm/permissoes') return <ConfiguracaoPermissoes />
  if (item.path === '/configuracoes-adm/seguranca') return <ConfiguracaoSeguranca />
  if (item.path === '/configuracoes-adm/logs') return <ConfiguracaoLogs />
  if (item.path === '/configuracoes-adm/backups') return <ConfiguracaoBackups />
  if (item.path === '/configuracoes-adm/usuarios') return <UsuariosAdmin />
  if (item.path === '/configuracoes-adm/integracoes') return <ConfiguracaoIntegracoes />
  if (item.path === '/configuracoes-adm/sistema') return <ConfiguracaoSistema />
  return <UnavailableSection item={item} />
}

export default function ConfiguracoesADM() {
  const location = useLocation()
  const navigate = useNavigate()
  const current = useMemo(() => allItems.find(item => item.path === location.pathname) ?? allItems[0], [location.pathname])
  const [query, setQuery] = useState('')
  const filteredGroups = useMemo(() => groups.map(group => ({
    ...group,
    items: group.items.filter(item => !query || `${item.label} ${item.description} ${group.label}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'))),
  })).filter(group => group.items.length), [query])

  return <div className="adm-root">
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <div className="adm-sidebar-heading">
          <span>ADMINISTRAÇÃO DO ERP</span><strong>Configurações</strong>
          <p>Empresa, usuários, segurança e plataforma.</p>
        </div>
        <label className="adm-search"><Search size={16} /><input type="search" aria-label="Pesquisar configurações" value={query} onChange={event => setQuery(event.target.value)} maxLength={60} placeholder="Pesquisar configuração..." /></label>
        <nav className="adm-navigation" aria-label="Seções de configurações">
          {filteredGroups.map(group => <section className="adm-nav-group" key={group.label}>
            <div className="adm-group-title">{group.label}</div>
            <div className="adm-nav-items">{group.items.map(item => {
              const Icon = item.icon
              const active = current.path === item.path
              return <button key={item.path} type="button" onClick={() => navigate(item.path)} aria-current={active ? 'page' : undefined} className={`adm-nav-link ${active ? 'is-active' : ''}`}>
                <Icon size={17} /><span>{item.label}</span>
              </button>
            })}</div>
          </section>)}
          {!filteredGroups.length && <p className="adm-no-results">Nenhuma configuração corresponde à pesquisa.</p>}
        </nav>
        <div className="adm-sidebar-foot"><ShieldCheck size={16} /><span>As permissões são confirmadas pelo servidor e pelas políticas RLS.</span></div>
      </aside>

      <main className="adm-main">
        <div className="adm-page-heading">
          <div><span className="adm-page-kicker">CONFIGURAÇÕES DO SISTEMA</span><h1>{current.label === 'Visão geral' ? 'Visão geral' : current.label}</h1><p>{current.description}</p></div>
        </div>
        <SectionContent item={current} navigate={navigate} />
        <footer className="adm-footer">SYSNQRA ERP INDUSTRIAL · Administração e segurança</footer>
      </main>
    </div>

    <style>{`
      .adm-root{min-height:calc(100vh - 112px);background:#F4FBFD;color:#243746;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:13px}
      .adm-root *{box-sizing:border-box}
      .adm-shell{display:grid;grid-template-columns:minmax(240px,276px) minmax(0,1fr);gap:16px;align-items:start;max-width:1900px;margin:0 auto;padding:16px}
      .adm-sidebar{position:sticky;top:12px;min-width:0;border:1px solid ${colors.border};border-radius:6px;background:#fff;box-shadow:0 2px 8px rgba(18,59,80,.05);overflow:hidden}
      .adm-sidebar-heading{padding:16px 16px 12px;border-bottom:1px solid #E2EDF1}
      .adm-sidebar-heading>span,.adm-page-kicker{display:block;color:#23799E;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
      .adm-sidebar-heading>strong{display:block;margin-top:4px;color:#123B50;font-size:18px;font-weight:800}
      .adm-sidebar-heading p{margin:5px 0 0;color:#607987;font-size:12px;line-height:1.45}
      .adm-search{height:42px;display:flex;align-items:center;gap:9px;margin:12px;padding:0 11px;border:1px solid ${colors.border};border-radius:5px;background:#F8FCFD;color:#607987}
      .adm-search:focus-within{border-color:#2D8DB8;box-shadow:0 0 0 3px rgba(45,141,184,.12)}
      .adm-search input{width:100%;min-width:0;height:38px;border:0;outline:0;background:transparent;color:#123B50;font-size:12px}
      .adm-navigation{display:flex;flex-direction:column;gap:12px;padding:0 10px 10px}
      .adm-nav-group{min-width:0}
      .adm-group-title{margin:0 0 5px;padding:0 8px;color:#607987;font-size:11px;font-weight:800;letter-spacing:.07em}
      .adm-nav-items{display:grid;gap:3px}
      .adm-nav-link{width:100%;min-height:40px;display:flex;align-items:center;gap:10px;padding:0 10px;border:1px solid transparent;border-radius:4px;background:transparent;color:#334E5E;font-size:12px;font-weight:650;text-align:left;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
      .adm-nav-link svg{flex-shrink:0;color:#2D8DB8}.adm-nav-link:hover{border-color:#D8E7EC;background:#F4FBFD}.adm-nav-link.is-active{border-color:#123B50;background:#123B50;color:#fff}.adm-nav-link.is-active svg{color:#fff}
      .adm-no-results{margin:0;padding:12px;color:#64748B;font-size:12px}
      .adm-sidebar-foot{display:flex;align-items:flex-start;gap:8px;margin:2px 12px 12px;padding:10px;border-radius:4px;background:#F1F8FA;color:#536F7E;font-size:11px;line-height:1.45}.adm-sidebar-foot svg{flex-shrink:0;color:#23799E}
      .adm-main{min-width:0;padding:0;max-width:1600px}
      .adm-page-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;padding:2px 2px 14px;border-bottom:1px solid ${colors.border}}
      .adm-page-heading h1{margin:5px 0 0;font-size:24px;line-height:1.2;font-weight:800;color:#123B50}.adm-page-heading p{margin:5px 0 0;color:#607987;font-size:13px;line-height:1.45}
      .adm-overview-sections{display:grid;gap:4px}
      .adm-panel{border:1px solid ${colors.border};border-radius:4px;background:#fff;margin-bottom:12px}
      .adm-panel-heading{padding:12px 16px;border-bottom:1px solid ${colors.border};color:#123B50;font-size:13px;font-weight:800;letter-spacing:.03em}
      .adm-panel-body{padding:16px}
      .adm-overview-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:10px}
      .adm-overview-item{min-height:78px;display:flex;align-items:center;gap:12px;padding:12px;border:1px solid ${colors.border};border-radius:5px;background:#fff;text-align:left;cursor:pointer;color:#123B50;transition:box-shadow .15s,border-color .15s,transform .15s}
      .adm-overview-item:hover{border-color:#2D8DB8;box-shadow:0 4px 14px rgba(18,59,80,.08);transform:translateY(-1px)}
      .adm-overview-icon{width:40px;height:40px;flex-shrink:0;display:grid;place-items:center;background:#E2F3F7;color:#176487;border-radius:5px}
      .adm-overview-copy{min-width:0;flex:1;display:flex;flex-direction:column;gap:4px}.adm-overview-copy strong{font-size:13px;font-weight:750}.adm-overview-copy small{font-size:12px;line-height:1.4;color:#607987}.adm-overview-arrow{flex-shrink:0;color:#94A3B8}
      .adm-notice{padding:14px;border:1px solid #E8D6AD;border-left:4px solid #E6A34A;border-radius:4px;background:#FFFDF5;color:#526273;line-height:1.55;font-size:13px}.adm-notice p{margin:5px 0 0}
      .adm-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.adm-actions a{display:inline-flex;align-items:center;min-height:40px;padding:0 12px;border:1px solid ${colors.border};border-radius:4px;background:#fff;color:#123B50;text-decoration:none;font-size:12px;font-weight:750}
      .adm-error{padding:12px;border:1px solid #F1B8B8;border-radius:4px;background:#FFF1F1;color:#A52727;font-size:13px}
      .adm-company-section{display:grid;gap:12px}
      .adm-company-selector{display:grid;grid-template-columns:minmax(180px,240px) minmax(240px,1fr);align-items:center;gap:8px;padding:12px;border:1px solid ${colors.border};border-radius:4px;background:#fff;color:#123B50}
      .adm-company-selector label{font-size:12px;font-weight:800}.adm-company-selector select{min-height:40px;padding:0 10px;border:1px solid ${colors.border};background:#F8FCFD;color:#123B50}.adm-company-selector small{grid-column:2;color:#607987;font-size:11px}
      .adm-footer{padding:12px 0 4px;text-align:center;color:#8498A3;font-size:11px;border-top:1px solid ${colors.border};margin-top:16px}
      .adm-root input:not([type=checkbox]):not([type=radio]):not([type=file]),.adm-root select{max-width:100%;min-height:40px;border-radius:4px;font-size:13px}.adm-root textarea{font-size:13px}.adm-root table{font-size:12px}.adm-root thead th{font-size:12px}
      @media(max-width:1080px){.adm-shell{grid-template-columns:minmax(210px,240px) minmax(0,1fr);gap:12px;padding:12px}}
      @media(max-width:820px){.adm-shell{grid-template-columns:minmax(0,1fr)}.adm-sidebar{position:static}.adm-navigation{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.adm-sidebar-foot{margin-top:0}}
      @media(max-width:560px){.adm-shell{gap:10px;padding:8px}.adm-sidebar-heading{padding:12px}.adm-search{margin:10px}.adm-navigation{grid-template-columns:1fr;padding:0 8px 8px}.adm-main{padding:0 2px}.adm-page-heading{margin-bottom:12px}.adm-page-heading h1{font-size:21px}.adm-overview-grid{grid-template-columns:1fr}.adm-overview-item{min-height:70px}.adm-company-selector{grid-template-columns:1fr}.adm-company-selector small{grid-column:1}}
    `}</style>
  </div>
}
