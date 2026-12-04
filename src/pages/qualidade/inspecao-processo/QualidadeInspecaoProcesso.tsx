/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-QUALIDADE-INSPECAO-PROCESSO-20261204-01
 * @FINALIDADE: Registrar inspeções de processo e medições dimensionais ligadas à OP e máquina.
 * @STATUS_APROVACAO: INTEGRAÇÃO DE ROTA AUTORIZADA EM 2026-12-04; PADRONIZAÇÃO VISUAL E HOMOLOGAÇÃO FUNCIONAL PENDENTES.
 */
import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabaseClient'

type SelectOption = {
  id: string
  label: string
}

type CaracteristicaInspecaoRow = {
  id: string
  codigo_parametro: string
  cota_parametro: string
  nominal: number
  minimo: number
  maximo: number
  medido: number | null
  status_medicao: 'AGUARDANDO' | 'CONFORME' | 'NAO_CONFORME'
  validade_data: string | null
}

export default function QualidadeInspecaoProcesso() {
  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Filtros superiores
  const [ordemProducaoId, setOrdemProducaoId] = useState<string>('')
  const [maquinaId, setMaquinaId] = useState<string>('')
  const [tipoInspecao, setTipoInspecao] = useState<string>('PRIMEIRA_PECA')

  // Catálogos e dados reais
  const [ordens, setOrdens] = useState<SelectOption[]>([])
  const [maquinas, setMaquinas] = useState<SelectOption[]>([])
  const [caracteristicas, setCaracteristicas] = useState<CaracteristicaInspecaoRow[]>([])
  const [selectedParametro, setSelectedParametro] = useState<CaracteristicaInspecaoRow | null>(null)

  // Formulário Registro de Medição & Liberação
  const [formCodigoParametro, setFormCodigoParametro] = useState<string>('')
  const [formNomeDescricao, setFormNomeDescricao] = useState<string>('')
  const [formValorMedido, setFormValorMedido] = useState<string>('')
  const [formValidadeData, setFormValidadeData] = useState<string>('')
  const [aprovarLiberacaoMaquina, setAprovarLiberacaoMaquina] = useState<boolean>(false)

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Qualidade > Inspeção.')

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
    const loadCatalogos = async () => {
      const [{ data: opData }, { data: maqData }] = await Promise.all([
        supabase
          .from('erp_ordens_producao')
          .select('id, numero_op')
          .eq('empresa_id', empresaId)
          .in('status', ['LIBERADA', 'EM_PRODUCAO'])
          .order('created_at', { ascending: false }),
        supabase
          .from('erp_maquinas')
          .select('id, codigo, nome')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('nome'),
      ])

      if (!alive) return
      setOrdens((opData ?? []).map((o) => ({ id: o.id, label: o.numero_op })))
      setMaquinas((maqData ?? []).map((m) => ({ id: m.id, label: m.codigo ? `${m.codigo} - ${m.nome}` : m.nome })))
    }
    void loadCatalogos()
    return () => { alive = false }
  }, [empresaId])

  const carregarPlanoControle = async () => {
    if (!empresaId || !ordemProducaoId) {
      setCaracteristicas([])
      return
    }
    setLoading(true)
    setError('')
    try {
      let query = supabase
        .from('erp_qualidade_inspecoes_itens')
        .select('*')
        .eq('empresa_id', empresaId)
        .eq('ordem_producao_id', ordemProducaoId)
        .eq('tipo_inspecao', tipoInspecao)
        .order('codigo_parametro', { ascending: true })

      if (maquinaId) query = query.eq('maquina_id', maquinaId)

      const { data, error: queryErr } = await query
      if (queryErr) throw queryErr

      setCaracteristicas((data as CaracteristicaInspecaoRow[]) ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar plano de controle.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void carregarPlanoControle()
  }, [empresaId, ordemProducaoId, maquinaId, tipoInspecao])

  const selecionarParametro = (item: CaracteristicaInspecaoRow) => {
    setSelectedParametro(item)
    setFormCodigoParametro(item.codigo_parametro)
    setFormNomeDescricao(item.cota_parametro)
    setFormValorMedido(item.medido != null ? String(item.medido) : '')
    setFormValidadeData(item.validade_data ?? '')
  }

  const iniciarNovaInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) {
      setError('Selecione uma Ordem de Produção (OP) antes de iniciar uma nova inspeção.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const { error: rpcErr } = await supabase.rpc('erp_qualidade_gerar_plano_op', {
        p_ordem_producao_id: ordemProducaoId,
        p_maquina_id: maquinaId || null,
        p_tipo_inspecao: tipoInspecao,
      })
      if (rpcErr) throw rpcErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar plano de inspeção.')
    } finally {
      setSaving(false)
    }
  }

  const registrarMedicao = async () => {
    if (!empresaId || !canEdit || !selectedParametro || formValorMedido === '') return
    setSaving(true)
    setError('')
    try {
      const medidoNum = Number(formValorMedido)
      const dentroTolerancia = medidoNum >= Number(selectedParametro.minimo) && medidoNum <= Number(selectedParametro.maximo)
      const novoStatus = dentroTolerancia ? 'CONFORME' : 'NAO_CONFORME'

      const { error: updErr } = await supabase
        .from('erp_qualidade_inspecoes_itens')
        .update({
          medido: medidoNum,
          status_medicao: novoStatus,
          validade_data: formValidadeData || null,
        })
        .eq('id', selectedParametro.id)
        .eq('empresa_id', empresaId)

      if (updErr) throw updErr
      await carregarPlanoControle()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar medição.')
    } finally {
      setSaving(false)
    }
  }

  const abrirRnc = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    setSaving(true)
    setError('')
    try {
      const { error: rncErr } = await supabase.from('erp_qualidade_rnc').insert({
        empresa_id: empresaId,
        ordem_producao_id: ordemProducaoId,
        maquina_id: maquinaId || null,
        parametro_codigo: selectedParametro?.codigo_parametro ?? null,
        descricao_nao_conformidade: selectedParametro
          ? `Desvio detectado em ${selectedParametro.cota_parametro} (Medido: ${formValorMedido})`
          : 'Não conformidade registrada durante inspeção de processo',
        status: 'ABERTA',
      })
      if (rncErr) throw rncErr
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir Registro de Não Conformidade (RNC).')
    } finally {
      setSaving(false)
    }
  }

  const finalizarInspecao = async () => {
    if (!empresaId || !canEdit || !ordemProducaoId) return
    if (formValorMedido !== '' && selectedParametro) {
      await registrarMedicao()
    }
    if (aprovarLiberacaoMaquina && maquinaId) {
      await supabase
        .from('erp_ordens_producao')
        .update({ status: 'EM_PRODUCAO' })
        .eq('id', ordemProducaoId)
        .eq('empresa_id', empresaId)
    }
    await carregarPlanoControle()
  }

  // Cálculo dos 4 KPIs reais
  const avaliadas = caracteristicas.filter((c) => c.status_medicao !== 'AGUARDANDO')
  const amostrasAvaliadas = avaliadas.length
  const conformes = avaliadas.filter((c) => c.status_medicao === 'CONFORME').length
  const naoConformes = avaliadas.filter((c) => c.status_medicao === 'NAO_CONFORME').length
  const indiceQualidade = amostrasAvaliadas > 0 ? (conformes / amostrasAvaliadas) * 100 : 0

  return (
    <section className="pcp-modern-page pcp-hosted-by-synqra flex flex-col gap-4">
      {error&&<div role="alert" className="rounded border border-rose-300 bg-rose-50 p-3 text-sm">{error}</div>}
      <section className="grid grid-cols-1 gap-3 rounded border bg-white p-3 md:grid-cols-3">
        <label>Ordem de produção<select className="h-8 w-full rounded border px-2" value={ordemProducaoId} onChange={e=>setOrdemProducaoId(e.target.value)}><option value="">Selecione</option>{ordens.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
        <label>Máquina / linha<select className="h-8 w-full rounded border px-2" value={maquinaId} onChange={e=>setMaquinaId(e.target.value)}><option value="">Todas</option>{maquinas.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        <label>Tipo de inspeção<select className="h-8 w-full rounded border px-2" value={tipoInspecao} onChange={e=>setTipoInspecao(e.target.value)}><option value="PRIMEIRA_PECA">Primeira peça</option><option value="RONDA_PROCESSO">Ronda de processo</option><option value="LIBERACAO_FINAL">Liberação final</option></select></label>
      </section>
      <div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-primary" onClick={()=>void iniciarNovaInspecao()} disabled={!canEdit||!ordemProducaoId||saving}>Gerar plano</button><button type="button" className="erp-btn-secondary" onClick={()=>window.print()} disabled={!caracteristicas.length}>Imprimir laudo</button></div>
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <article className="pcp-dash-card p-3"><small>Amostras avaliadas</small><strong className="block text-xl">{amostrasAvaliadas}</strong></article>
        <article className="pcp-dash-card p-3"><small>Conformes</small><strong className="block text-xl">{conformes}</strong></article>
        <article className="pcp-dash-card p-3"><small>Não conformes</small><strong className="block text-xl">{naoConformes}</strong></article>
        <article className="pcp-dash-card p-3"><small>Índice de qualidade</small><strong className="block text-xl">{indiceQualidade.toFixed(1)}%</strong></article>
      </section>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
        <section className="rounded border bg-white p-3"><h2 className="mb-2 font-bold">Plano de controle</h2><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-xs"><thead><tr><th>Parâmetro</th><th>Nominal</th><th>Mín.</th><th>Máx.</th><th>Medido</th><th>Status</th></tr></thead><tbody>
        {caracteristicas.map(item=><tr key={item.id} className={'border-t cursor-pointer '+(selectedParametro?.id===item.id?'bg-sky-50':'')} onClick={()=>selecionarParametro(item)}><td>{item.codigo_parametro} · {item.cota_parametro}</td><td>{item.nominal}</td><td>{item.minimo}</td><td>{item.maximo}</td><td>{item.medido??'—'}</td><td>{item.status_medicao}</td></tr>)}
        {caracteristicas.length===0&&<tr><td colSpan={6}>{loading?'Carregando...':'Nenhuma característica cadastrada.'}</td></tr>}</tbody></table></div></section>
        <section className="rounded border bg-white p-4 flex flex-col gap-3"><h2 className="font-bold">Registro de medição e liberação</h2>
          <label>Código do parâmetro<input className="h-8 w-full rounded border px-2" value={formCodigoParametro} onChange={e=>setFormCodigoParametro(e.target.value)} disabled={!selectedParametro}/></label>
          <label>Descrição<input className="h-8 w-full rounded border px-2" value={formNomeDescricao} onChange={e=>setFormNomeDescricao(e.target.value)} disabled={!selectedParametro}/></label>
          <label>Valor medido<input className="h-8 w-full rounded border px-2" type="number" step="any" value={formValorMedido} onChange={e=>setFormValorMedido(e.target.value)} disabled={!selectedParametro||!canEdit}/></label>
          <label>Validade / próxima ronda<input className="h-8 w-full rounded border px-2" type="date" value={formValidadeData} onChange={e=>setFormValidadeData(e.target.value)} disabled={!selectedParametro||!canEdit}/></label>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={aprovarLiberacaoMaquina} onChange={e=>setAprovarLiberacaoMaquina(e.target.checked)} disabled={!canEdit}/> Aprovar liberação da máquina</label>
          <div className="flex flex-wrap gap-2"><button type="button" className="erp-btn-secondary" onClick={()=>void registrarMedicao()} disabled={!canEdit||!selectedParametro||saving}>Registrar medição</button><button type="button" className="erp-btn-secondary" onClick={()=>void abrirRnc()} disabled={!canEdit||!ordemProducaoId||saving}>Abrir RNC</button><button type="button" className="erp-btn-primary" onClick={()=>void finalizarInspecao()} disabled={!canEdit||!ordemProducaoId||saving}>Finalizar</button></div>
        </section>
      </div>
    </section>
  )
}
