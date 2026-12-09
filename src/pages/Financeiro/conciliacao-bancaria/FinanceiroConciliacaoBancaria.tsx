import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type ExtratoBancoRow = {
  id: string
  data_movimento: string
  historico_banco: string
  valor: number
  status_conciliacao: 'PENDENTE' | 'CONCILIADO' | 'DIVERGENTE'
  lancamento_erp_id: string | null
}

type LancamentoErpRow = {
  id: string
  data_lancamento: string
  descricao_documento: string
  valor: number
  conciliado: boolean
}

export default function FinanceiroConciliacaoBancaria() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [contaBancariaId, setContaBancariaId] = useState<string>('')
  const [periodoExtrato, setPeriodoExtrato] = useState<string>('')
  const [statusFiltro, setStatusFiltro] = useState<string>('TODOS')

  // Catálogos e listas reais
  const [contasBancarias, setContasBancarias] = useState<SelectOption[]>([])
  const [itensExtrato, setItensExtrato] = useState<ExtratoBancoRow[]>([])
  const [lancamentosErp, setLancamentosErp] = useState<LancamentoErpRow[]>([])

  // Seleção para vínculo/conciliação
  const [selectedExtratoIds, setSelectedExtratoIds] = useState<string[]>([])
  const [selectedErpId, setSelectedErpId] = useState<string | null>(null)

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
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'visualizar' }),
          supabase.rpc('erp_has_permission', { p_modulo: 'financeiro', p_acao: 'editar' }),
        ])

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Conciliação Bancária.')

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
    const loadContas = async () => {
      const { data } = await supabase
        .from('erp_contas_bancarias')
        .select('id, banco_nome, agencia, conta_numero')
        .eq('empresa_id', empresaId)
        .eq('ativo', true)
        .order('banco_nome')

      if (!alive) return
      setContasBancarias(
        (data ?? []).map((c) => ({
          id: c.id,
          label: `${c.banco_nome} • Ag ${c.agencia ?? '-'} / Cc ${c.conta_numero ?? '-'}`,
        }))
      )
    }
    void loadContas()
    return () => { alive = false }
  }, [empresaId])

  const carregarDadosConciliacao = async () => {
    if (!empresaId || !contaBancariaId) {
      setItensExtrato([])
      setLancamentosErp([])
      return
    }
    setLoading(true)
    setError('')
    try {
      let qExtrato = supabase
        .from('erp_conciliacao_extrato_itens')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('conta_bancaria_id', contaBancariaId)
        .order('data_movimento', { ascending: false })

      if (periodoExtrato) qExtrato = qExtrato.gte('data_movimento', periodoExtrato)
      if (statusFiltro !== 'TODOS') qExtrato = qExtrato.eq('status_conciliacao', statusFiltro)

      let qErp = supabase
        .from('erp_financeiro_movimentos')
        .select('id, data_movimento, descricao, valor, conciliado')
        .eq('empresa_id', empresaId)
        .eq('conta_bancaria_id', contaBancariaId)
        .order('data_movimento', { ascending: false })

      if (periodoExtrato) qErp = qErp.gte('data_movimento', periodoExtrato)

      const [{ data: extData, error: extErr }, { data: erpData, error: erpErr }] = await Promise.all([
        qExtrato,
        qErp,
      ])

      if (extErr) throw extErr
      if (erpErr) throw erpErr

      setItensExtrato((extData as ExtratoBancoRow[]) ?? [])
      setLancamentosErp(
        (erpData ?? []).map((m) => ({
          id: m.id,
          data_lancamento: m.data_movimento,
          descricao_documento: m.descricao,
          valor: Number(m.valor) || 0,
          conciliado: Boolean(m.conciliado),
        }))
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados da conciliação bancária.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarDadosConciliacao()
  }, [empresaId, contaBancariaId, periodoExtrato, statusFiltro])

  const toggleExtratoId = (id: string) => {
    setSelectedExtratoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const conciliarSelecionados = async () => {
    if (!empresaId || !canEdit || selectedExtratoIds.length === 0) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_fin_conciliar_itens', {
        p_extrato_ids: selectedExtratoIds,
        p_lancamento_erp_id: selectedErpId,
      })
      if (rpcErr) throw rpcErr
      setSelectedExtratoIds([])
      setSelectedErpId(null)
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao conciliar itens selecionados.')
    } finally {
      setSaving(false)
    }
  }

  const finalizarConciliacao = async () => {
    if (!empresaId || !canEdit || !contaBancariaId) return
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_fin_finalizar_conciliacao', {
        p_conta_bancaria_id: contaBancariaId,
        p_periodo_referencia: periodoExtrato || null,
      })
      if (rpcErr) throw rpcErr
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao finalizar período de conciliação.')
    } finally {
      setSaving(false)
    }
  }

  const handleImportarOfx = async (file: File | undefined) => {
    if (!file || !empresaId || !contaBancariaId || !canEdit) return
    setSaving(true)
    setError('')
    try {
      const conteudo = await file.text()
      const { error: rpcErr } = await supabase.rpc('erp_fin_importar_extrato_ofx', {
        p_conta_bancaria_id: contaBancariaId,
        p_nome_arquivo: file.name,
        p_conteudo_ofx: conteudo,
      })
      if (rpcErr) throw rpcErr
      await carregarDadosConciliacao()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar arquivo OFX/Extrato.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const saldoExtrato = itensExtrato.reduce((acc, i) => acc + (Number(i.valor) || 0), 0)
  const saldoSistema = lancamentosErp.reduce((acc, i) => acc + (Number(i.valor) || 0), 0)
  const pendentesCount = itensExtrato.filter((i) => i.status_conciliacao === 'PENDENTE').length
  const diferencaConciliar = saldoExtrato - saldoSistema

  return (
    <div className="pcp-modern-page pcp-hosted-by-synqra" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div role="alert" style={{ padding: 12, border: '1px solid #F1B8B8', borderRadius: 6, background: '#FFF1F1', color: '#A52727', fontSize: 12 }}>{error}</div>}

      <section className="pcp-modern-panel" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 12 }}>
        <label style={{ display: 'grid', gap: 4 }}>Conta Bancária
          <select id="conc-conta" value={contaBancariaId} onChange={(e) => setContaBancariaId(e.target.value)} style={{ minWidth: 220 }}>
            <option value="">Selecione a Conta</option>
            {contasBancarias.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Período Extrato
          <input id="conc-periodo" type="date" value={periodoExtrato} onChange={(e) => setPeriodoExtrato(e.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Status Conciliação
          <select id="conc-status" value={statusFiltro} onChange={(e) => setStatusFiltro(e.target.value)}>
            <option value="TODOS">Todos</option>
            <option value="PENDENTE">Pendentes</option>
            <option value="CONCILIADO">Conciliados</option>
            <option value="DIVERGENTE">Divergentes</option>
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>Importar OFX / Extrato
          <input type="file" accept=".ofx,.txt" onChange={(e) => void handleImportarOfx(e.target.files?.[0])} disabled={!canEdit || !contaBancariaId || saving} />
        </label>
        <button type="button" className="erp-btn-secondary" onClick={() => void carregarDadosConciliacao()} disabled={loading || !contaBancariaId}>Atualizar</button>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Saldo Extrato Bancário</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(saldoExtrato)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Saldo Sistema ERP</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(saldoSistema)}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Pendentes de Conciliação</span>
          <strong style={{ fontSize: 24, color: '#123b50', marginTop: 4 }}>{pendentesCount}</strong>
        </article>
        <article className="pcp-dash-card" style={{ minHeight: 92, padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ color: '#5d7482', fontSize: 12, fontWeight: 600 }}>Diferença a Conciliar</span>
          <strong style={{ fontSize: 22, color: '#123b50', marginTop: 4 }}>{formatBRL(diferencaConciliar)}</strong>
        </article>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Extrato Bancário (OFX / Arquivo)</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
              <thead><tr>{['Selecionar','Data','Histórico Banco','Valor (R$)','Status'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ padding: 14, textAlign: 'center' }}>Carregando extrato bancário...</td></tr>
                ) : itensExtrato.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: 14, textAlign: 'center' }}>Importe um arquivo OFX para iniciar a conciliação.</td></tr>
                ) : itensExtrato.map((item) => (
                  <tr key={item.id} style={{ borderTop: '1px solid #e5eef2', background: selectedExtratoIds.includes(item.id) ? '#eaf4f8' : '#fff' }}>
                    <td style={{ padding: 8 }}><input type="checkbox" checked={selectedExtratoIds.includes(item.id)} onChange={() => toggleExtratoId(item.id)} disabled={!canEdit || item.status_conciliacao === 'CONCILIADO'} /></td>
                    <td style={{ padding: 8 }}>{item.data_movimento}</td>
                    <td style={{ padding: 8 }}>{item.historico_banco}</td>
                    <td style={{ padding: 8 }}>{formatBRL(item.valor)}</td>
                    <td style={{ padding: 8 }}>{item.status_conciliacao}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ margin: 0, fontSize: 11, color: '#5d7482' }}>{selectedExtratoIds.length} item(ns) do extrato selecionado(s).</p>
        </div>

        <div className="pcp-modern-panel" style={{ minWidth: 0, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Lançamentos do Sistema (ERP)</h2>
          <div style={{ overflowX: 'auto', border: '1px solid #d3e3ea', borderRadius: 6 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 480 }}>
              <thead><tr>{['Data','Descrição / Documento','Valor (R$)','Vincular'].map((label) => <th key={label} style={{ padding: 8, textAlign: 'left', background: '#f4fbfd', color: '#123b50', fontSize: 11 }}>{label}</th>)}</tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} style={{ padding: 14, textAlign: 'center' }}>Carregando lançamentos do ERP...</td></tr>
                ) : lancamentosErp.length === 0 ? (
                  <tr><td colSpan={4} style={{ padding: 14, textAlign: 'center' }}>Nenhum lançamento correspondente encontrado.</td></tr>
                ) : lancamentosErp.map((lanc) => (
                  <tr key={lanc.id} style={{ borderTop: '1px solid #e5eef2', background: selectedErpId === lanc.id ? '#eaf4f8' : '#fff' }}>
                    <td style={{ padding: 8 }}>{lanc.data_lancamento}</td>
                    <td style={{ padding: 8 }}>{lanc.descricao_documento}</td>
                    <td style={{ padding: 8 }}>{formatBRL(lanc.valor)}</td>
                    <td style={{ padding: 8 }}><button type="button" className="erp-btn-secondary" onClick={() => setSelectedErpId(lanc.id)} disabled={!canEdit || lanc.conciliado}>{selectedErpId === lanc.id ? 'Selecionado' : 'Vincular'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="erp-btn-secondary" onClick={() => void conciliarSelecionados()} disabled={!canEdit || selectedExtratoIds.length === 0 || saving}>Conciliar Selecionados</button>
            <button type="button" className="erp-btn-primary" onClick={() => void finalizarConciliacao()} disabled={!canEdit || !contaBancariaId || saving}>{saving ? 'Processando...' : 'Finalizar Conciliação'}</button>
          </div>
        </div>
      </section>
    </div>
  )
}
