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
      {error && (
        <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Barra de Filtros Superior */}
      <section className="pcp-modern-panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="molde-filtro-busca">Nome / Código do Molde</label>
            <input
              id="molde-filtro-busca"
              type="text"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void carregarMoldes()}
              style={{ width: 240 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="molde-filtro-familia">Família / Categoria</label>
            <select id="molde-filtro-familia" value={filtroFamilia} onChange={(e) => setFiltroFamilia(e.target.value)} style={{ width: 200 }}>
              <option value="">Todas</option>
              {familiasDisponiveis.map((fam) => (
                <option key={fam} value={fam}>{fam}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="molde-filtro-status">Status (Ativo)</label>
            <select id="molde-filtro-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 150 }}>
              <option value="ATIVO">Ativo</option>
              Inativo
Todos

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Localização / Setor
<select id="molde-filtro-local" value={filtroLocalizacao} onChange={(e) => setFiltroLocalizacao(e.target.value)} style={{ width: 180 }}>
Todos
{localizacoesDisponiveis.map((loc) => (
{loc}
))}


<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={exportarDadosCsv} disabled={moldes.length === 0} style={{ width: 140 }}>
Exportar Dados

<button type="button" className="erp-btn-primary" onClick={novoMolde} disabled={!canEdit} style={{ width: 160 }}>
+ Novo Molde

{/* Tabela de Moldes & Ferramentas */}
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Tabela de Moldes & Ferramentas
<div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{moldes.length === 0 ? (
) : (
moldes.map((m) => (
))
)}

Código / ID	Descrição / Nome do Molde	Cavidades	Vida Útil (Ciclos)	Localização	Próx. Manut.	Ações
{loading ? 'Carregando moldes e ferramentas...' : 'Selecione um molde para ver os detalhes ou utilize o filtro'}
{m.codigo}
	{m.nome}	{m.cavidades_ativas}/{m.cavidades_totais}	{(m.vida_util_ciclos ?? 0).toLocaleString('pt-BR')}	{m.localizacao_setor ?? '-'}	{m.proxima_manutencao_data ?? '-'}	

{/* Split Inferior: Detalhes Cadastrais & Atributos Técnicos | Manutenção Preventiva & Histórico de Ciclos */}
{/* Coluna Esquerda */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhes Cadastrais & Atributos Técnicos
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código do Molde
<input id="molde-form-codigo" type="text" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Localização / Setor
<input id="molde-form-local" type="text" value={localizacaoSetor} onChange={(e) => setLocalizacaoSetor(e.target.value)} />

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Nome / Descrição
<input id="molde-form-nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Material / Aço
<input id="molde-form-material" type="text" value={materialAco} onChange={(e) => setMaterialAco(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Peso Total (kg)
<input id="molde-form-peso" type="number" step="any" min="0" value={pesoKg} onChange={(e) => setPesoKg(e.target.value)} />

<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Família do Molde
<input id="molde-form-familia" type="text" value={familiaCategoria} onChange={(e) => setFamiliaCategoria(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Cavidades Ativas
<input id="molde-form-cav-ativas" type="number" min="0" value={cavidadesAtivas} onChange={(e) => setCavidadesAtivas(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Cavidades Totais
<input id="molde-form-cav-totais" type="number" min="0" value={cavidadesTotais} onChange={(e) => setCavidadesTotais(e.target.value)} />

<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
Ciclos p/ Manutenção (Vida Útil)
<input id="molde-form-vida" type="number" min="0" value={vidaUtilCiclos} onChange={(e) => setVidaUtilCiclos(e.target.value)} />
<button type="button" className="erp-btn-primary" onClick={() => void salvarMolde()} disabled={!canEdit || saving} style={{ width: 150 }}>
Salvar Molde


{/* Coluna Direita */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Manutenção Preventiva & Histórico de Ciclos
<div style={{ height: 64, border: '1px solid #d3e3ea', borderRadius: 8, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#f4fbfd' }}>
<span style={{ fontSize: 11, fontWeight: 700, color: '#5d7482' }}>TOTAL DE CICLOS REALIZADOS
<strong style={{ fontSize: 22, color: '#123b50' }}>
{(selectedMolde?.ciclos_realizados ?? 0).toLocaleString('pt-BR')}

<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
<div style={{ height: 92, border: '1px solid #d3e3ea', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Ciclos p/ Manutenção (Vida Útil)
<strong style={{ fontSize: 20, color: '#123b50', marginTop: 4 }}>
{(selectedMolde?.vida_util_ciclos ?? 0).toLocaleString('pt-BR')}

<div style={{ height: 92, border: '1px solid #d3e3ea', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Status Manutenção
<strong style={{ fontSize: 18, color: '#123b50', marginTop: 4 }}>
{selectedMolde?.status_manutencao ?? 'Aguardando'}

<div style={{ height: 92, border: '1px solid #d3e3ea', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Horas Produtivas Totais
<strong style={{ fontSize: 20, color: '#123b50', marginTop: 4 }}>
{selectedMolde?.horas_produtivas_totais ?? 0}h

<div style={{ height: 92, border: '1px solid #d3e3ea', borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
<span style={{ fontSize: 11, fontWeight: 600, color: '#5d7482' }}>Data Última Intervenção
<strong style={{ fontSize: 16, color: '#123b50', marginTop: 4 }}>
{selectedMolde?.ultima_intervencao_data ?? '-'}



<div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
<button type="button" className="erp-btn-secondary" disabled={!selectedMolde} style={{ width: 180 }}>
Acessar Ferramentaria

<button type="button" className="erp-btn-primary" disabled={!selectedMolde || !canEdit} style={{ width: 190 }}>
Programar Manutenção




)
}

              
