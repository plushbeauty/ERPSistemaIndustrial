/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-ADMIN-ACESSO-IMPORTS-20261204-02
 * @FINALIDADE: Ajustar imports relativos do painel administrativo sem alterar contratos ou escopo de empresa.
 * @STATUS_APROVACAO: CORREÇÃO DE CAMINHOS DE IMPORTAÇÃO; VALIDAÇÃO FUNCIONAL PENDENTE.
 */
/**
 * @REVISAO: REV-CONTRATO-SUPABASE-20261106-01 — consultas administrativas alinhadas ao schema remoto confirmado: erp_usuarios sem login_nome; erp_permissions com code/name/description; erp_audit_logs com company_id/entity/user_id.
 * @FINALIDADE: Administrar empresa, usuários, módulos e auditoria respeitando tenant e fluxo server-side.
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-01
 * @REVISAO: REV-ADMIN-ACESSO-EMPRESA-20261201-01 — central de identidade empresarial, logotipo, convite seguro de usuários e auditoria sob navegação administrativa revisada.
 * @STATUS_APROVACAO: GRAVAÇÕES PRESERVAM O TENANT, RLS E O FLUXO SERVER-SIDE DE CONVITE; UPLOAD DE LOGO DEPENDE DO STORAGE AUTORIZADO.
 */
/**
 * SYSNQRA ERP INDUSTRIAL — Administração e Configurações Globais
 * @REVISAO 28/10/2026
 * Usa entidades existentes: erp_empresas, erp_usuarios, erp_roles,
 * erp_permissions, erp_role_permissions e erp_audit_logs.
 * Não cria usuários Auth diretamente nem simula instalação de módulos.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Building2, ShieldCheck, Users, Puzzle, ScrollText, Save, RefreshCw, CheckCircle2, AlertTriangle, HardDrive, Image as ImageIcon } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import SystemInstallationSettings from '../../components/administration/SystemInstallationSettings'
import UsuariosAdmin from '../UsuariosAdmin'

type Section = 'empresa' | 'usuarios' | 'modulos' | 'logs' | 'instalacao'
type CompanyRow = Record<string, unknown> & { id: string }
type PermissionRow = { id: string; code: string; name: string; description: string | null; created_at: string }
type AuditRow = { id: string; action: string; module: string | null; entity: string | null; entity_id: string | null; created_at: string; user_id: string | null }
const sections: { id: Section; label: string; description: string; icon: typeof Building2 }[] = [
  { id: 'empresa', label: 'Empresa e logotipo', description: 'Identidade corporativa e documentos', icon: Building2 },
  { id: 'usuarios', label: 'Acesso e usuários', description: 'Convites e perfis de acesso', icon: Users },
  { id: 'modulos', label: 'Módulos e permissões', description: 'Catálogo real de permissões', icon: Puzzle },
  { id: 'logs', label: 'Auditoria e logs', description: 'Histórico gravado no banco', icon: ScrollText },
  { id: 'instalacao', label: 'Instalação do sistema', description: 'Pastas locais/rede e preparo offline', icon: HardDrive },
]
const companyFields = [
  { key: 'razao_social', label: 'Razão social', span: 'md:col-span-8' },
  { key: 'cnpj', label: 'CNPJ', span: 'md:col-span-4' },
  { key: 'nome_fantasia', label: 'Nome fantasia', span: 'md:col-span-6' },
  { key: 'inscricao_estadual', label: 'Inscrição estadual', span: 'md:col-span-6' },
  { key: 'endereco_completo', label: 'Endereço completo', span: 'md:col-span-8' },
  { key: 'telefone', label: 'Telefone', span: 'md:col-span-4' },
  { key: 'email', label: 'E-mail corporativo', span: 'md:col-span-6' },
  { key: 'site', label: 'Site', span: 'md:col-span-6' },
  { key: 'logo_url', label: 'Logotipo do sistema (URL)', span: 'md:col-span-6' },
  { key: 'logo_impressao_url', label: 'Logotipo para impressão (URL)', span: 'md:col-span-6' },
] as const

export default function AdministracaoConfiguracoesGlobais() {
  const [section, setSection] = useState<Section>('empresa')
  const [company, setCompany] = useState<CompanyRow | null>(null)
  const [permissions, setPermissions] = useState<PermissionRow[]>([])
  const [logs, setLogs] = useState<AuditRow[]>([])
  const [tenantId, setTenantId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [logSearch, setLogSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data: tenant, error: tenantError } = await supabase.rpc('erp_current_empresa_id')
      if (tenantError) throw tenantError
      if (typeof tenant !== 'string' || !tenant) throw new Error('Empresa da sessão não identificada. Entre com um usuário vinculado à empresa.')
      setTenantId(tenant)
      const [companyResult, permissionsResult, logsResult] = await Promise.all([
        supabase.from('erp_empresas').select('*').eq('id', tenant).maybeSingle(),
        supabase.from('erp_permissions').select('id,code,name,description,created_at').order('code').limit(1000),
        supabase.from('erp_audit_logs').select('id,action,module,entity,entity_id,created_at,user_id').eq('company_id', tenant).order('created_at', { ascending: false }).limit(200),
      ])
      const firstError = companyResult.error || permissionsResult.error || logsResult.error
      if (firstError) throw firstError
      setCompany((companyResult.data as CompanyRow | null) ?? null)
      setPermissions((permissionsResult.data ?? []) as PermissionRow[])
      setLogs((logsResult.data ?? []) as AuditRow[])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as configurações.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  const saveCompany = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!company || !tenantId) return
    setSaving(true); setError(''); setMessage('')
    try {
      const payload: Record<string, unknown> = {}
      for (const field of companyFields) {
        if (Object.prototype.hasOwnProperty.call(company, field.key)) payload[field.key] = String(company[field.key] ?? '').trim() || null
      }
      if (Object.keys(payload).length === 0) throw new Error('O cadastro da empresa não possui campos corporativos compatíveis com este formulário.')
      for (const key of ['logo_url', 'logo_impressao_url']) {
        const value = payload[key]
        if (typeof value === 'string') {
          let parsed: URL
          try { parsed = new URL(value, window.location.origin) } catch { throw new Error(`Informe uma URL válida para ${key === 'logo_url' ? 'o logotipo do sistema' : 'o logotipo de impressão'}.`) }
          if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Os logotipos devem apontar para uma URL HTTP ou HTTPS autorizada.')
        }
      }
      const { error: saveError } = await supabase.from('erp_empresas').update(payload).eq('id', tenantId)
      if (saveError) throw saveError
      setMessage('Dados corporativos salvos. Os relatórios podem consumir esses dados conforme o módulo emissor.')
      await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Falha ao salvar os dados corporativos.') }
    finally { setSaving(false) }
  }

  const moduleOf = (permission: PermissionRow) => permission.code.split('.')[0] || 'geral'
  const modules = Array.from(new Set(permissions.map(moduleOf))).sort()
  const filteredLogs = logs.filter(row => [row.action, row.module, row.entity, row.entity_id, row.user_id].some(value => String(value ?? '').toLocaleLowerCase('pt-BR').includes(logSearch.trim().toLocaleLowerCase('pt-BR'))))

  return <main className="compras-page admin-access-page" aria-label="Administração de acesso, usuários e empresa">
    <header className="admin-access-toolbar"><span>Administração de acesso, usuários e identidade empresarial</span><button type="button" className="compras-button compras-button--light" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'animate-spin' : ''}/> Atualizar</button></header>
    {section !== 'instalacao' && error && <div className="compras-notice compras-notice--error" role="alert"><AlertTriangle size={15}/>{error}</div>}
    {section !== 'instalacao' && message && <div className="compras-notice compras-notice--success" role="status"><CheckCircle2 size={15}/>{message}</div>}
    <div className="admin-global-layout">
      <aside className="admin-global-sidebar" aria-label="Seções de administração">
        <div className="admin-global-sidebar-title">PAINEL ADMINISTRATIVO<span>Configurações globais</span></div>
        {sections.map(item => <button key={item.id} type="button" onClick={() => setSection(item.id)} className={section === item.id ? 'admin-global-nav is-active' : 'admin-global-nav'}><item.icon size={16}/><span><strong>{item.label}</strong><small>{item.description}</small></span></button>)}
        <div className="admin-global-sidebar-foot"><ShieldCheck size={15}/> Controle de acesso validado pelo Supabase/RLS</div>
      </aside>
      <section className="admin-global-content">
        {section === 'instalacao' ? <SystemInstallationSettings /> : loading ? <div className="compras-loading">Carregando configurações reais do ERP…</div> : <>
          {section === 'empresa' && <form onSubmit={saveCompany} className="compras-panel admin-global-panel">
            <div className="compras-panel-heading"><div><h2>Identidade e dados da empresa</h2><p>Nome, contato e logotipos usados pela empresa nos documentos do ERP.</p></div><span className="admin-global-count">Empresa ativa</span></div>
            {!company ? <div className="compras-empty"><Building2 size={22}/><strong>Empresa não encontrada</strong><span>Confirme o vínculo da sessão com erp_empresas.</span></div> : <>
              <div className="admin-global-logo-row"><div className="admin-global-logo-preview">{typeof company.logo_url === 'string' && company.logo_url ? <img src={company.logo_url} alt="Prévia do logotipo da empresa" onError={event => { event.currentTarget.hidden = true }} /> : <ImageIcon size={30}/>}</div><div><strong>Prévia do logotipo</strong><p>Informe uma URL HTTP/HTTPS de um arquivo já hospedado no Storage autorizado. O sistema não envia arquivo porque ainda não há um bucket de upload confirmado para esta tela.</p><div className="admin-global-logo-second">{typeof company.logo_impressao_url === 'string' && company.logo_impressao_url ? <img src={company.logo_impressao_url} alt="Prévia do logotipo de impressão" onError={event => { event.currentTarget.hidden = true }} /> : <span>Sem logotipo de impressão separado</span>}</div></div></div>
              <div className="admin-global-fields">{companyFields.filter(field => Object.prototype.hasOwnProperty.call(company, field.key)).map(field => <label key={field.key} className={field.span}><span>{field.label}</span><input className="h-10" type={field.key === 'email' ? 'email' : field.key === 'site' || field.key.startsWith('logo_') ? 'url' : 'text'} value={String(company[field.key] ?? '')} onChange={event => setCompany(current => current ? { ...current, [field.key]: event.target.value } : current)} placeholder={field.key.startsWith('logo_') ? 'https://storage.autorizado/.../logo.png' : undefined} /></label>)}</div>
              <div className="compras-form-footer"><span>Empresa vinculada: {tenantId}</span><button className="compras-button compras-button--primary" type="submit" disabled={saving}><Save size={15}/>{saving ? 'Salvando…' : 'Salvar dados e logotipos'}</button></div>
            </>}
          </form>}
          {section === 'usuarios' && <section className="compras-panel admin-global-panel">
            <div className="compras-panel-heading"><div><h2>Gerenciar acesso e usuários</h2><p>Crie usuários, envie convite seguro, ajuste perfil RBAC, ative ou desative acesso conforme as permissões atribuídas ao seu usuário.</p></div></div>
            <UsuariosAdmin />
          </section>}
          {section === 'modulos' && <section className="compras-panel admin-global-panel">
            <div className="compras-panel-heading"><div><h2>Catálogo de módulos e permissões</h2><p>Leitura do catálogo RBAC existente. Instalação de módulos não é simulada nesta tela.</p></div><span className="admin-global-count">{modules.length} módulos</span></div>
            <div className="admin-global-module-grid">{modules.map(module => <article className="admin-global-module" key={module}><div><Puzzle size={16}/><strong>{module.toLocaleUpperCase('pt-BR')}</strong></div><span>{permissions.filter(item => moduleOf(item) === module).length} permissões cadastradas</span><ul>{permissions.filter(item => moduleOf(item) === module).map(permission => <li key={permission.id}><span>{permission.name}</span><code>{permission.code}</code></li>)}</ul></article>)}</div>
            <div className="admin-global-note">Para instalar ou ativar recursos, é necessário um fluxo de migração e autorização específico. O painel não altera o banco de dados nem declara módulos instalados sem confirmação do servidor.</div>
          </section>}
          {section === 'logs' && <section className="compras-panel admin-global-panel">
            <div className="compras-panel-heading"><div><h2>Auditoria e logs</h2><p>Eventos encontrados em erp_audit_logs para a empresa atual.</p></div><span className="admin-global-count">{filteredLogs.length} eventos</span></div>
            <label className="admin-global-log-search">Pesquisar eventos<input className="h-10" value={logSearch} onChange={event => setLogSearch(event.target.value)} placeholder="Ação, módulo, entidade, ID do usuário…"/></label>
            <div className="compras-table-scroll"><table className="compras-table"><thead><tr><th>Data / hora</th><th>Ação</th><th>Módulo</th><th>Entidade</th><th>ID entidade</th><th>Usuário</th></tr></thead><tbody>{filteredLogs.map(row => <tr key={row.id}><td>{new Date(row.created_at).toLocaleString('pt-BR')}</td><td>{row.action}</td><td>{row.module || '—'}</td><td>{row.entity || '—'}</td><td>{row.entity_id || '—'}</td><td>{row.user_id || '—'}</td></tr>)}</tbody></table></div>
            {filteredLogs.length === 0 && <div className="compras-empty"><ScrollText size={22}/><strong>Nenhum evento encontrado</strong><span>Não há eventos correspondentes aos filtros no período consultado.</span></div>}
          </section>}
        </>}
      </section>
    </div>
    <style>{`
      .admin-access-page{gap:10px;color:#243746}
      .admin-access-toolbar{display:flex;justify-content:flex-end;align-items:center;gap:10px;min-height:44px;padding:4px 0}
      .admin-access-toolbar>span{margin-right:auto;color:#536f7e;font-size:12px;font-weight:700}
      .admin-access-page .admin-global-layout{grid-template-columns:minmax(225px,260px) minmax(0,1fr);gap:16px}
      .admin-access-page .admin-global-sidebar{top:12px;gap:5px;padding:12px;border:1px solid #cfe1e7;border-radius:6px;background:#fff;color:#123b50;box-shadow:0 2px 8px rgba(18,59,80,.05)}
      .admin-access-page .admin-global-sidebar-title{padding:8px 8px 13px;border-bottom:1px solid #e2edf1;color:#23799e;font-size:11px}
      .admin-access-page .admin-global-sidebar-title span{color:#607987;font-size:12px}
      .admin-access-page .admin-global-nav{min-height:44px;padding:8px 10px;border-radius:4px;color:#334e5e}
      .admin-access-page .admin-global-nav>span{gap:4px}
      .admin-access-page .admin-global-nav strong{font-size:12px}
      .admin-access-page .admin-global-nav small{font-size:11px;color:#607987}
      .admin-access-page .admin-global-nav svg{color:#2d8db8;flex-shrink:0}
      .admin-access-page .admin-global-nav:hover{background:#f4fbfd;color:#123b50}
      .admin-access-page .admin-global-nav.is-active{background:#123b50;border-color:#123b50;color:white}
      .admin-access-page .admin-global-nav.is-active small,.admin-access-page .admin-global-nav.is-active svg{color:#fff}
      .admin-access-page .admin-global-sidebar-foot{border-top-color:#e2edf1;color:#536f7e;font-size:11px}
      .admin-access-page .admin-global-sidebar-foot svg{flex-shrink:0;color:#2d8db8}
      .admin-access-page .admin-global-panel{padding:18px;border-radius:6px;box-shadow:0 2px 8px rgba(18,59,80,.04)}
      .admin-access-page .compras-panel-heading h2{font-size:17px}
      .admin-access-page .compras-panel-heading p{font-size:13px}
      .admin-access-page .admin-global-logo-row{align-items:center;gap:16px;padding:16px;border:1px solid #d5e5eb;border-radius:6px;background:#f7fbfc}
      .admin-access-page .admin-global-logo-preview{width:112px;height:84px;flex-basis:112px;border-radius:5px}
      .admin-access-page .admin-global-logo-preview img{max-width:100%;max-height:100%;object-fit:contain}
      .admin-access-page .admin-global-logo-row strong{font-size:14px}
      .admin-access-page .admin-global-logo-row p{font-size:12px;line-height:1.5}
      .admin-access-page .admin-global-logo-second{display:flex;align-items:center;gap:8px;min-height:26px;margin-top:8px;color:#607987;font-size:11px}
      .admin-access-page .admin-global-logo-second img{max-width:150px;max-height:34px;object-fit:contain}
      .admin-access-page .admin-global-fields{gap:14px}
      .admin-access-page .admin-global-fields label>span{font-size:12px}
      .admin-access-page .admin-global-fields input{height:40px;font-size:13px}
      .admin-access-page .compras-form-footer{gap:12px;padding-top:14px}
      .admin-access-page .compras-form-footer>span{font-size:12px;color:#607987}
      .admin-access-page .compras-button--primary{background:#2d8db8;border-color:#23799e;color:#fff}
      .admin-access-page .compras-button--primary:hover{background:#23799e}
      @media(max-width:900px){.admin-access-page .admin-global-layout{grid-template-columns:1fr}.admin-access-page .admin-global-sidebar{position:static}}
      @media(max-width:560px){.admin-access-page .admin-global-sidebar{grid-template-columns:1fr}.admin-access-page .admin-global-logo-row{align-items:flex-start}.admin-access-page .admin-global-panel{padding:12px}.admin-access-page .admin-global-fields label{grid-column:1/-1}.admin-access-toolbar{align-items:flex-start}.admin-access-toolbar>span{font-size:11px}}
    `}</style>
  </main>
}
