import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type MoldeRow = {
  id: string
  codigo: string
  nome: string
  familia_categoria: string | null
  localizacao_setor: string | null
  material_aco: string | null
  peso_kg: number | null
  cavidades_ativas: number
  cavidades_totais: number
  vida_util_ciclos: number
  ciclos_realizados: number
  horas_produtivas_totais: number
  proxima_manutencao_data: string | null
  ultima_intervencao_data: string | null
  status_manutencao: string
  ativo: boolean
}

export default function CadastroMoldesFerramentaria() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroFamilia, setFiltroFamilia] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('ATIVO')
  const [filtroLocalizacao, setFiltroLocalizacao] = useState<string>('')

  // Dados reais
  const [moldes, setMoldes] = useState<MoldeRow[]>([])
  const [selectedMolde, setSelectedMolde] = useState<MoldeRow | null>(null)

  // Formulário Detalhes Cadastrais & Atributos Técnicos
  const [codigo, setCodigo] = useState<string>('')
  const [nome, setNome] = useState<string>('')
  const [materialAco, setMaterialAco] = useState<string>('')
  const [pesoKg, setPesoKg] = useState<string>('')
  const [familiaCategoria, setFamiliaCategoria] = useState<string>('')
  const [cavidadesAtivas, setCavidadesAtivas] = useState<string>('')
  const [cavidadesTotais, setCavidadesTotais] = useState<string>('')
  const [localizacaoSetor, setLocalizacaoSetor] = useState<string>('')
  const [vidaUtilCiclos, setVidaUtilCiclos] = useState<string>('')

  useEffect(() => {
    let alive = true
    const init = async () => {
      try {
        const { data: authData, error: authErr } = await supabase.auth.getUser()
        if (authErr) throw authErr
        if (!authData.user) throw new Error('Sessão não autenticada.')

        const { data: userRow, error: userErr } = await supabase
          .from('erp_usuarios')
          .select('empresa_id')
          .eq('auth_user_id', authData.user.id)
          .eq('ativo', true)
          .is('deleted_at', null)
          .maybeSingle()

        if (userErr) throw userErr
        if (!userRow?.empresa_id) throw new Error('Nenhuma empresa ativa vinculada ao usuário.')

        const [{ data: permView }, { data: permEdit }] = await Promise.all([
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'pcp', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para visualizar Moldes e Ferramentaria.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao validar permissões.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  const carregarMoldes = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_moldes')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('codigo', { ascending: true })

      if (filtroStatus === 'ATIVO') query = query.eq('ativo', true)
      if (filtroStatus === 'INATIVO') query = query.eq('ativo', false)
      if (filtroFamilia) query = query.eq('familia_categoria', filtroFamilia)
      if (filtroLocalizacao) query = query.eq('localizacao_setor', filtroLocalizacao)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`codigo.ilike.%${termo}%,nome.ilike.%${termo}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setMoldes((data as MoldeRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao carregar moldes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarMoldes()
  }, [empresaId, filtroStatus, filtroFamilia, filtroLocalizacao])

  const selecionarMolde = (molde: MoldeRow) => {
    setSelectedMolde(molde)
    setCodigo(molde.codigo ?? '')
    setNome(molde.nome ?? '')
    setMaterialAco(molde.material_aco ?? '')
    setPesoKg(molde.peso_kg != null ? String(molde.peso_kg) : '')
    setFamiliaCategoria(molde.familia_categoria ?? '')
    setCavidadesAtivas(String(molde.cavidades_ativas ?? 0))
    setCavidadesTotais(String(molde.cavidades_totais ?? 0))
    setLocalizacaoSetor(molde.localizacao_setor ?? '')
    setVidaUtilCiclos(String(molde.vida_util_ciclos ?? 0))
  }

  const novoMolde = () => {
    setSelectedMolde(null)
    setCodigo('')
    setNome('')
    setMaterialAco('')
    setPesoKg('')
    setFamiliaCategoria('')
    setCavidadesAtivas('')
    setCavidadesTotais('')
    setLocalizacaoSetor('')
    setVidaUtilCiclos('')
  }

  const salvarMolde = async () => {
    if (!empresaId || !canEdit) return
    if (!codigo.trim() || !nome.trim()) {
      setError('Informe o Código e o Nome/Descrição do Molde.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        codigo: codigo.trim(),
        nome: nome.trim(),
        material_aco: materialAco.trim() || null,
        peso_kg: pesoKg !== '' ? Number(pesoKg) : null,
        familia_categoria: familiaCategoria.trim() || null,
        cavidades_ativas: Number(cavidadesAtivas) || 0,
        cavidades_totais: Number(cavidadesTotais) || 0,
        localizacao_setor: localizacaoSetor.trim() || null,
        vida_util_ciclos: Number(vidaUtilCiclos) || 0,
      }

      if (selectedMolde?.id) {
        const { error: updErr } = await supabase
          .from('erp_moldes')
          .update(payload)
          .eq('id', selectedMolde.id)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_moldes')
          .insert({ ...payload, ativo: true })
        if (insErr) throw insErr
      }

      await carregarMoldes()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar molde.')
    } finally {
      setSaving(false)
    }
  }

  const exportarDadosCsv = () => {
    if (moldes.length === 0) return
    const header = ['Codigo', 'Nome', 'Familia', 'Cavidades_Ativas', 'Cavidades_Totais', 'Vida_Util_Ciclos', 'Ciclos_Realizados', 'Localizacao', 'Proxima_Manutencao', 'Status']
    const rows = moldes.map((m) => [
      m.codigo,
      `"${(m.nome ?? '').replace(/"/g, '""')}"`,
      `"${(m.familia_categoria ?? '').replace(/"/g, '""')}"`,
      m.cavidades_ativas ?? 0,
      m.cavidades_totais ?? 0,
      m.vida_util_ciclos ?? 0,
      m.ciclos_realizados ?? 0,
      `"${(m.localizacao_setor ?? '').replace(/"/g, '""')}"`,
      m.proxima_manutencao_data ?? '',
      m.ativo ? 'ATIVO' : 'INATIVO',
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'cadastro-moldes-ferramentaria.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const familiasDisponiveis = Array.from(new Set(moldes.map((m) => m.familia_categoria).filter(Boolean))) as string[]
  const localizacoesDisponiveis = Array.from(new Set(moldes.map((m) => m.localizacao_setor).filter(Boolean))) as string[]

  return (
  <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}
    <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
      <label style={{ display: 'grid', gap: 4 }}>Nome / Código do molde
        <input value={filtroBusca} onChange={e => setFiltroBusca(e.target.value)} onKeyDown={e => e.key === 'Enter' && void carregarMoldes()} />
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Família / Categoria
        <select value={filtroFamilia} onChange={e => setFiltroFamilia(e.target.value)}><option value="">Todas</option>{familiasDisponiveis.map(f => <option key={f} value={f}>{f}</option>)}</select>
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Localização
        <select value={filtroLocalizacao} onChange={e => setFiltroLocalizacao(e.target.value)}><option value="">Todas</option>{localizacoesDisponiveis.map(l => <option key={l} value={l}>{l}</option>)}</select>
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Status
        <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}><option value="ATIVO">Ativo</option><option value="INATIVO">Inativo</option><option value="TODOS">Todos</option></select>
      </label>
      <button type="button" className="erp-btn-secondary" onClick={() => void carregarMoldes()} disabled={loading}>Atualizar</button>
      <button type="button" className="erp-btn-secondary" onClick={exportarDadosCsv} disabled={!moldes.length}>Exportar CSV</button>
      <button type="button" className="erp-btn-primary" onClick={novoMolde} disabled={!canEdit}>Novo molde</button>
    </section>
    <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.2fr) minmax(300px,.8fr)', gap: 16 }}>
      <div className="pcp-modern-panel" style={{ padding: 16, overflowX: 'auto' }}>
        <h2>Cadastro de Moldes e Ferramentaria</h2>
        {loading ? <p>Carregando moldes...</p> : moldes.length === 0 ? <p>Nenhum molde encontrado para os filtros informados.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Código','Nome','Família','Cavidades','Ciclos','Localização','Manutenção','Status'].map(label => <th key={label} style={{ textAlign: 'left', padding: 8 }}>{label}</th>)}</tr></thead>
            <tbody>{moldes.map(m => <tr key={m.id} onClick={() => selecionarMolde(m)} style={{ cursor: 'pointer', background: selectedMolde?.id === m.id ? '#eaf4f8' : 'transparent' }}>
              <td style={{ padding: 8 }}>{m.codigo}</td><td style={{ padding: 8 }}>{m.nome}</td><td style={{ padding: 8 }}>{m.familia_categoria || '—'}</td><td style={{ padding: 8 }}>{m.cavidades_ativas}/{m.cavidades_totais}</td><td style={{ padding: 8 }}>{m.ciclos_realizados}</td><td style={{ padding: 8 }}>{m.localizacao_setor || '—'}</td><td style={{ padding: 8 }}>{m.status_manutencao || '—'}</td><td style={{ padding: 8 }}>{m.ativo ? 'ATIVO' : 'INATIVO'}</td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
      <div className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2>{selectedMolde ? 'Editar molde' : 'Novo molde'}</h2>
        <label style={{ display: 'grid', gap: 4 }}>Código<input value={codigo} onChange={e => setCodigo(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Nome / Descrição<input value={nome} onChange={e => setNome(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Material do aço<input value={materialAco} onChange={e => setMaterialAco(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Peso (kg)<input type="number" step="any" value={pesoKg} onChange={e => setPesoKg(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Família / Categoria<input value={familiaCategoria} onChange={e => setFamiliaCategoria(e.target.value)} disabled={!canEdit} /></label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label style={{ display: 'grid', gap: 4 }}>Cavidades ativas<input type="number" min="0" value={cavidadesAtivas} onChange={e => setCavidadesAtivas(e.target.value)} disabled={!canEdit} /></label>
          <label style={{ display: 'grid', gap: 4 }}>Cavidades totais<input type="number" min="0" value={cavidadesTotais} onChange={e => setCavidadesTotais(e.target.value)} disabled={!canEdit} /></label>
        </div>
        <label style={{ display: 'grid', gap: 4 }}>Localização / Setor<input value={localizacaoSetor} onChange={e => setLocalizacaoSetor(e.target.value)} disabled={!canEdit} /></label>
        <label style={{ display: 'grid', gap: 4 }}>Vida útil (ciclos)<input type="number" min="0" value={vidaUtilCiclos} onChange={e => setVidaUtilCiclos(e.target.value)} disabled={!canEdit} /></label>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="erp-btn-secondary" onClick={novoMolde} disabled={saving}>Limpar</button>
          <button type="button" className="erp-btn-primary" onClick={() => void salvarMolde()} disabled={!canEdit || saving}>{saving ? 'Salvando...' : 'Salvar molde'}</button>
        </div>
      </div>
    </section>
  </div>
)
}
