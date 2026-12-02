import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type OrdemProducaoRow = {
  id: string
  numero_op: string
  produto_id: string
  produto_codigo?: string
  produto_descricao?: string
  quantidade_planejada: number
  quantidade_produzida: number
  maquina_id: string | null
  maquina_nome?: string
  molde_id: string | null
  molde_nome?: string
  data_inicio_prevista: string | null
  data_fim_prevista: string | null
  prazo_entrega: string | null
  prioridade_lote: string | null
  status: string
  observacoes: string | null
}

type ItemBOMRow = {
  id: string
  material_codigo: string
  material_descricao: string
  quantidade_necessaria: number
  quantidade_disponivel: number
  status_reserva: string
}

type SelectOption = {
  id: string
  label: string
}

export default function PCPOrdensProducao() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroMaquina, setFiltroMaquina] = useState<string>('')
  const [filtroStatus, setFiltroStatus] = useState<string>('')
  const [filtroPrazo, setFiltroPrazo] = useState<string>('')

  // Listas reais
  const [ordens, setOrdens] = useState<OrdemProducaoRow[]>([])
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [moldes, setMoldes] = useState<SelectOption[]>([])
  const [materiaisBom, setMateriaisBom] = useState<ItemBOMRow[]>([])

  // Seleção / Formulário Detalhes da OP
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null)
  const [formProdutoCodigo, setFormProdutoCodigo] = useState<string>('')
  const [formQtdPlanejada, setFormQtdPlanejada] = useState<string>('')
  const [formPrioridadeLote, setFormPrioridadeLote] = useState<string>('')
  const [formMaquinaId, setFormMaquinaId] = useState<string>('')
  const [formMoldeId, setFormMoldeId] = useState<string>('')
  const [formObservacoes, setFormObservacoes] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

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

        if (permView !== true) throw new Error('Perfil sem permissão para visualizar Ordens de Produção.')

        if (alive) {
          setEmpresaId(userRow.empresa_id)
          setCanEdit(permEdit === true)
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao inicializar módulo PCP.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void init()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const loadCatalogos = async () => {
      const [{ data: maqData }, { data: moldeData }] = await Promise.all([
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
        supabase
          .from('erp_moldes')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
      setMoldes((moldeData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarOrdens = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_ordens_producao')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('created_at', { ascending: false })

      if (filtroMaquina) query = query.eq('maquina_id', filtroMaquina)
      if (filtroStatus) query = query.eq('status', filtroStatus)
      if (filtroPrazo) query = query.lte('prazo_entrega', filtroPrazo)
      if (filtroBusca.trim()) {
        query = query.or(`numero_op.ilike.%${filtroBusca.trim()}%,produto_codigo.ilike.%${filtroBusca.trim()}%,produto_descricao.ilike.%${filtroBusca.trim()}%`)
      }

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setOrdens((data as OrdemProducaoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar Ordens de Produção.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarOrdens()
  }, [empresaId, filtroMaquina, filtroStatus, filtroPrazo])

  const selecionarOP = (op: OrdemProducaoRow) => {
    setSelectedOpId(op.id)
    setFormProdutoCodigo(op.produto_codigo ?? '')
    setFormQtdPlanejada(String(op.quantidade_planejada ?? ''))
    setFormPrioridadeLote(op.prioridade_lote ?? '')
    setFormMaquinaId(op.maquina_id ?? '')
    setFormMoldeId(op.molde_id ?? '')
    setFormObservacoes(op.observacoes ?? '')
    setMateriaisBom([])
  }

  const limparFormularioNovaOP = () => {
    setSelectedOpId(null)
    setFormProdutoCodigo('')
    setFormQtdPlanejada('')
    setFormPrioridadeLote('')
    setFormMaquinaId('')
    setFormMoldeId('')
    setFormObservacoes('')
    setMateriaisBom([])
  }

  const salvarOP = async () => {
    if (!empresaId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const payload = {
        empresa_id: empresaId,
        produto_codigo: formProdutoCodigo.trim(),
        quantidade_planejada: Number(formQtdPlanejada) || 0,
        prioridade_lote: formPrioridadeLote.trim() || null,
        maquina_id: formMaquinaId || null,
        molde_id: formMoldeId || null,
        observacoes: formObservacoes.trim() || null,
      }

      if (selectedOpId) {
        const { error: updErr } = await supabase
          .from('erp_ordens_producao')
          .update(payload)
          .eq('id', selectedOpId)
          .eq('empresa_id', empresaId)
        if (updErr) throw updErr
      } else {
        const { error: insErr } = await supabase
          .from('erp_ordens_producao')
          .insert({ ...payload, status: 'PLANEJADA' })
        if (insErr) throw insErr
      }

      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a Ordem de Produção.')
    } finally {
      setSaving(false)
    }
  }

  const liberarOP = async () => {
    if (!empresaId || !selectedOpId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const { error: libErr } = await supabase
        .from('erp_ordens_producao')
        .update({ status: 'LIBERADA' })
        .eq('id', selectedOpId)
        .eq('empresa_id', empresaId)
      if (libErr) throw libErr
      await carregarOrdens()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível liberar a Ordem de Produção.')
    } finally {
      setSaving(false)
    }
  }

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
            <label htmlFor="op-filtro-busca">Nº OP / Produto</label>
            <input
              id="op-filtro-busca"
              type="text"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void carregarOrdens()}
              style={{ width: 220 }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="op-filtro-maquina">Máquina / Linha</label>
            <select id="op-filtro-maquina" value={filtroMaquina} onChange={(e) => setFiltroMaquina(e.target.value)} style={{ width: 180 }}>
              <option value="">Todas</option>
              {maquinas.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor="op-filtro-status">Status OP (Todas)</label>
            <select id="op-filtro-status" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ width: 160 }}>
              <option value="">Todas</option>
              <option value="PLANEJADA">Planejada</option>

              Liberada
Em Produção
Concluída
Cancelada

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Prazo Entrega
<input id="op-filtro-prazo" type="date" value={filtroPrazo} onChange={(e) => setFiltroPrazo(e.target.value)} style={{ width: 150 }} />

<div style={{ display: 'flex', gap: 12 }}>
<button type="button" className="erp-btn-secondary" disabled={!canEdit || loading} style={{ width: 150 }}>
Explodir MRP

<button type="button" className="erp-btn-primary" onClick={limparFormularioNovaOP} disabled={!canEdit} style={{ width: 160 }}>
+ Nova OP

{/* Listagem de Ordens de Produção */}
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Listagem de Ordens de Produção (OP)
<div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{ordens.length === 0 ? (
) : (
ordens.map((op) => (
))
)}

Nº OP	Produto / Descrição	Qtd. Plan / Real	Máquina / Molde	Início / Fim Prev.	Status	Ações
{loading ? 'Carregando Ordens de Produção...' : 'Nenhuma Ordem de Produção encontrada'}
{op.numero_op}
	{op.produto_codigo ? ${op.produto_codigo} - ${op.produto_descricao ?? ''} : op.produto_descricao}	{op.quantidade_planejada} / {op.quantidade_produzida ?? 0}	{op.maquina_nome ?? '-'}	{op.data_inicio_prevista ?? '-'}	{op.status}	

{/* Split Inferior: Detalhes da OP & Cronograma | Reserva de Materiais (BOM) & Ações */}
<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Detalhes da OP & Cronograma
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Código Produto / SKU
<input id="op-form-produto" type="text" value={formProdutoCodigo} onChange={(e) => setFormProdutoCodigo(e.target.value)} />
<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Quantidade Planejada
<input id="op-form-qtd" type="number" min="0" step="any" value={formQtdPlanejada} onChange={(e) => setFormQtdPlanejada(e.target.value)} />
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Prioridade / Lote
<input id="op-form-lote" type="text" value={formPrioridadeLote} onChange={(e) => setFormPrioridadeLote(e.target.value)} />

<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Máquina Alocada
<select id="op-form-maquina" value={formMaquinaId} onChange={(e) => setFormMaquinaId(e.target.value)}>
Selecione
{maquinas.map((m) => (
{m.label}
))}

<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Molde / Ferramenta
<select id="op-form-molde" value={formMoldeId} onChange={(e) => setFormMoldeId(e.target.value)}>
Selecione
{moldes.map((m) => (
{m.label}
))}


<div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
Observações PCP
<textarea id="op-form-obs" rows={3} value={formObservacoes} onChange={(e) => setFormObservacoes(e.target.value)} />

<div className="pcp-modern-panel" style={{ flex: 1, minWidth: 320, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
<h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Reserva de Materiais (BOM) & Ações
<div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
{materiaisBom.length === 0 ? (
) : (
materiaisBom.map((item) => (
))
)}

Cód. MP	Material	Nec.	Disp.	Status
{selectedOpId ? 'Nenhum componente BOM vinculado' : 'Selecione uma OP para visualizar a reserva de materiais'}
{item.material_codigo}
	{item.material_descricao}	{item.quantidade_necessaria}	{item.quantidade_disponivel}	{item.status_reserva}

<div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
<button type="button" className="erp-btn-secondary" onClick={() => void liberarOP()} disabled={!selectedOpId || !canEdit || saving} style={{ width: 140 }}>
Liberar OP

<button type="button" className="erp-btn-secondary" onClick={() => window.print()} disabled={!selectedOpId} style={{ width: 160 }}>
Imprimir Ficha OP

<button type="button" className="erp-btn-primary" onClick={() => void salvarOP()} disabled={!canEdit || saving} style={{ width: 140 }}>
Salvar OP




)
}
