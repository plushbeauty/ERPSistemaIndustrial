import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SaldoEstoqueRow = {
  id: string
  produto_codigo: string
  descricao_item: string
  lote: string
  validade_data: string | null
  endereco_local: string
  saldo_disponivel: number
  estoque_minimo: number
  custo_unitario_medio: number
}

type SelectOption = {
  id: string
  label: string
}

export default function EstoqueMovimentacaoSaldo() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [filtroBusca, setFiltroBusca] = useState<string>('')
  const [filtroAlmoxarifado, setFiltroAlmoxarifado] = useState<string>('')
  const [filtroTipoMovimento, setFiltroTipoMovimento] = useState<string>('TODOS')

  // Catálogos e saldos reais
  const [almoxarifados, setAlmoxarifados] = useState<SelectOption[]>([])
  const [saldos, setSaldos] = useState<SaldoEstoqueRow[]>([])
  const [movimentosHojeCount, setMovimentosHojeCount] = useState<number>(0)

  // Formulário Lançamento Rápido (Entrada / Saída / Transferência)
  const [tipoLancamento, setTipoLancamento] = useState<'ENTRADA' | 'SAIDA' | 'TRANSFERENCIA'>('ENTRADA')
  const [formProdutoCodigo, setFormProdutoCodigo] = useState<string>('')
  const [formMotivoMovimento, setFormMotivoMovimento] = useState<string>('COMPRA_RECEBIMENTO')
  const [formQuantidade, setFormQuantidade] = useState<string>('')
  const [formLote, setFormLote] = useState<string>('')
  const [formEndereco, setFormEndereco] = useState<string>('')
  const [formObservacao, setFormObservacao] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Estoque / Almoxarifado.')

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

  useEffect(() => {
    if (!empresaId) return
    let alive = true
    const loadAlmoxarifados = async () => {
      const { data } = await supabase
        .from('erp_almoxarifados')
        .select('id, codigo, nome')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('nome')

      if (!alive) return
      setAlmoxarifados(
        (data ?? []).map((a) => ({
          id: a.id,
          label: a.codigo ? `${a.codigo} - ${a.nome}` : a.nome,
        }))
      )
    }
    void loadAlmoxarifados()
    return () => { alive = false }
  }, [empresaId])

  const carregarSaldos = async () => {
    if (!empresaId) return
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_estoque_saldos_lote')
        .select('*')
        .eq('empresa_id', empresaId)
        .order('produto_codigo', { ascending: true })

      if (filtroAlmoxarifado) query = query.eq('almoxarifado_id', filtroAlmoxarifado)
      if (filtroBusca.trim()) {
        const termo = filtroBusca.trim()
        query = query.or(`produto_codigo.ilike.%${termo}%,descricao_item.ilike.%${termo}%,lote.ilike.%${termo}%`)
      }

      const hojeInicio = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`

      const [{ data: saldosData, error: saldosErr }, { count: movCount }] = await Promise.all([
        query,
        supabase
          .from('erp_estoque_movimentos')
          .select('id', { count: 'exact', head: true })
          .eq('empresa_id', empresaId)
          .gte('created_at', hojeInicio),
      ])

      if (saldosErr) throw saldosErr
      setSaldos((saldosData as SaldoEstoqueRow[]) ?? [])
      setMovimentosHojeCount(movCount ?? 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar saldos de almoxarifado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarSaldos()
  }, [empresaId, filtroAlmoxarifado])

  const limparFormulario = () => {
    setFormProdutoCodigo('')
    setFormQuantidade('')
    setFormLote('')
    setFormEndereco('')
    setFormObservacao('')
  }

  const confirmarMovimento = async () => {
    if (!empresaId || !canEdit) return
    if (!formProdutoCodigo.trim() || Number(formQuantidade) <= 0) {
      setError('Informe o Produto / Item e uma quantidade maior que zero.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_est_registrar_movimento_rapido', {
        p_tipo_operacao: tipoLancamento,
        p_produto_codigo: formProdutoCodigo.trim(),
        p_almoxarifado_id: filtroAlmoxarifado || null,
        p_lote: formLote.trim() || 'GERAL',
        p_endereco_local: formEndereco.trim() || 'PADRAO',
        p_quantidade: Number(formQuantidade),
        p_motivo_movimento: formMotivoMovimento,
        p_observacao: formObservacao.trim() || null,
      })

      if (rpcErr) throw rpcErr
      limparFormulario()
      await carregarSaldos()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar movimentação de estoque.')
    } finally {
      setSaving(false)
    }
  }

  const exportarInventarioCsv = () => {
    if (saldos.length === 0) return
    const header = ['Codigo', 'Descricao_Item', 'Lote', 'Validade', 'Endereco', 'Saldo_Disponivel', 'Custo_Unit_Medio']
    const rows = saldos.map((s) => [
      s.produto_codigo,
      `"${(s.descricao_item ?? '').replace(/"/g, '""')}"`,
      s.lote,
      s.validade_data ?? '',
      s.endereco_local,
      s.saldo_disponivel,
      Number(s.custo_unitario_medio || 0).toFixed(4),
    ])
    const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'inventario-almoxarifado.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  // Cálculo dos 4 KPIs reais
  const skusEmEstoque = new Set(saldos.filter((s) => Number(s.saldo_disponivel) > 0).map((s) => s.produto_codigo)).size
  const valorTotalEstoque = saldos.reduce(
    (acc, s) => acc + (Number(s.saldo_disponivel) || 0) * (Number(s.custo_unitario_medio) || 0),
    0
  )
  const itensAbaixoMinimo = saldos.filter((s) => Number(s.saldo_disponivel) < Number(s.estoque_minimo)).length

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>
          Produto / Código / Lote
          <input id="est-filtro-busca" type="text" value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void carregarSaldos()} style={{ minWidth: 200 }} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Almoxarifado / Endereço
          <select id="est-filtro-almox" value={filtroAlmoxarifado} onChange={(e) => setFiltroAlmoxarifado(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Todos os Almoxarifados</option>
            {almoxarifados.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Tipo Movimento
          <select id="est-filtro-tipo" value={filtroTipoMovimento} onChange={(e) => setFiltroTipoMovimento(e.target.value)} style={{ minWidth: 160 }}>
            <option value="TODOS">Todos</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SAIDA">Saída</option>
            <option value="TRANSFERENCIA">Transferência</option>
          </select>
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarSaldos()} disabled={loading}>Atualizar Saldos</button>
        <button type="button" className="erp-btn-secondary" onClick={exportarInventarioCsv} disabled={saldos.length === 0}>Exportar Inventário CSV</button>
        <button type="button" className="erp-btn-primary" onClick={() => document.getElementById('est-form-produto')?.focus()} disabled={!canEdit}>+ Nova Movimentação</button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>SKUs em Estoque</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{skusEmEstoque}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Valor Total Estoque</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(valorTotalEstoque)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Itens Abaixo Mínimo</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{itensAbaixoMinimo}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Movimentos Hoje</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{movimentosHojeCount}</strong>
        </article>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(320px, 0.9fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Consulta de Saldos por Lote / Endereço</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
              <thead><tr>{['Código','Descrição Item','Lote / Validade','Endereço','Saldo Disp.'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ padding: 14, textAlign: 'center' }}>Carregando saldos de estoque...</td></tr>
                ) : saldos.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: 14, textAlign: 'center' }}>Nenhum item carregado.</td></tr>
                ) : saldos.map((s) => (
                  <tr key={s.id} style={{ borderTop: '1px solid #e5eef2' }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{s.produto_codigo}</td>
                    <td style={{ padding: 8 }}>{s.descricao_item}</td>
                    <td style={{ padding: 8 }}>{s.lote}{s.validade_data ? ` (${s.validade_data})` : ''}</td>
                    <td style={{ padding: 8 }}>{s.endereco_local}</td>
                    <td style={{ padding: 8, fontWeight: 700 }}>{s.saldo_disponivel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Lançamento Rápido (Entrada / Saída / Transferência)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {(['ENTRADA', 'SAIDA', 'TRANSFERENCIA'] as const).map((tipo) => (
              <button key={tipo} type="button" className={tipoLancamento === tipo ? 'erp-btn-primary' : 'erp-btn-secondary'} onClick={() => setTipoLancamento(tipo)} disabled={!canEdit}>
                {tipo === 'ENTRADA' ? 'Entrada' : tipo === 'SAIDA' ? 'Saída' : 'Transferência'}
              </button>
            ))}
          </div>
          <label style={{ display: 'grid', gap: 4 }}>
            Produto / Item
            <input id="est-form-produto" type="text" value={formProdutoCodigo} onChange={(e) => setFormProdutoCodigo(e.target.value)} disabled={!canEdit} />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            Tipo Movimento / Motivo
            <select id="est-form-motivo" value={formMotivoMovimento} onChange={(e) => setFormMotivoMovimento(e.target.value)} disabled={!canEdit}>
              <option value="COMPRA_RECEBIMENTO">Recebimento / Compra</option>
              <option value="REQUISICAO_OP">Requisição para OP</option>
              <option value="TRANSFERENCIA_ENDERECO">Transferência Endereço</option>
              <option value="AJUSTE_INVENTARIO">Ajuste de Inventário</option>
            </select>
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <label style={{ display: 'grid', gap: 4 }}>Quantidade
              <input id="est-form-qtd" type="number" step="any" min="0" value={formQuantidade} onChange={(e) => setFormQuantidade(e.target.value)} disabled={!canEdit} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Lote
              <input id="est-form-lote" type="text" value={formLote} onChange={(e) => setFormLote(e.target.value)} disabled={!canEdit} />
            </label>
            <label style={{ display: 'grid', gap: 4 }}>Endereço
              <input id="est-form-endereco" type="text" value={formEndereco} onChange={(e) => setFormEndereco(e.target.value)} disabled={!canEdit} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 4 }}>
            Observação / Documento
            <textarea id="est-form-obs" rows={3} value={formObservacao} onChange={(e) => setFormObservacao(e.target.value)} disabled={!canEdit} />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="erp-btn-secondary" onClick={limparFormulario} disabled={saving}>Limpar</button>
            <button type="button" className="erp-btn-primary" onClick={() => void confirmarMovimento()} disabled={!canEdit || saving}>{saving ? 'Salvando...' : 'Confirmar Movimento'}</button>
          </div>
        </div>
      </section>
    </div>
  )
}
