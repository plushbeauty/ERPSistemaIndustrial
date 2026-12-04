/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-04
 * @REVISAO: REV-FINANCEIRO-BAIXA-TITULO-JSX-20261204-03
 * @FINALIDADE: Registrar baixa parcial ou total de título financeiro com validação de saldo, empresa e permissão.
 * @STATUS_APROVACAO: CORREÇÃO JSX E PADRÃO VISUAL APLICADOS EM 2026-12-04; VALIDAÇÃO CI PENDENTE.
 */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../../lib/supabaseClient'

type TituloFinanceiroDetalhe = {
  id: string
  tipo_operacao: 'PAGAR' | 'RECEBER'
  documento_nf: string
  parceiro_nome: string
  data_emissao: string | null
  data_vencimento: string
  categoria_centro_custo: string
  valor_original: number
  saldo_aberto: number
  status: string
}

type SelectOption = {
  id: string
  label: string
}

export default function FinanceiroBaixaTitulo() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tituloIdParam = searchParams.get('titulo_id')

  const [empresaId, setEmpresaId] = useState<string | null>(null)
  const [canEdit, setCanEdit] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Dados do título selecionado (somente leitura)
  const [titulo, setTitulo] = useState<TituloFinanceiroDetalhe | null>(null)
  const [contasBancarias, setContasBancarias] = useState<SelectOption[]>([])

  // Formulário de Liquidação / Baixa
  const [dataBaixa, setDataBaixa] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [contaBancariaId, setContaBancariaId] = useState<string>('')
  const [formaPagamento, setFormaPagamento] = useState<string>('PIX')
  const [valorPrincipal, setValorPrincipal] = useState<string>('')
  const [jurosMulta, setJurosMulta] = useState<string>('0')
  const [desconto, setDesconto] = useState<string>('0')
  const [baixaParcial, setBaixaParcial] = useState<boolean>(false)
  const [arquivoComprovante, setArquivoComprovante] = useState<File | null>(null)
  const [observacoesBaixa, setObservacoesBaixa] = useState<string>('')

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

        if (permView !== true) throw new Error('Perfil sem permissão para acessar Baixa de Título.')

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

    const carregarContexto = async () => {
      setLoading(true)
      setError('')
      try {
        const { data: contasData } = await supabase
          .from('erp_contas_bancarias')
          .select('id, banco_nome, agencia, conta_numero')
          .eq('empresa_id', empresaId)
          .eq('ativo', true)
          .order('banco_nome')

        if (!alive) return
        setContasBancarias(
          (contasData ?? []).map((c) => ({
            id: c.id,
            label: `${c.banco_nome} • Ag ${c.agencia ?? '-'} / Cc ${c.conta_numero ?? '-'}`,
          }))
        )

        if (!tituloIdParam) {
          setTitulo(null)
          return
        }

        const { data: tituloData, error: titErr } = await supabase
          .from('vw_fin_titulos_pagar_receber')
          .select('*')
          .eq('empresa_id', empresaId)
          .eq('id', tituloIdParam)
          .maybeSingle()

        if (titErr) throw titErr
        if (!alive) return

        const det = (tituloData as TituloFinanceiroDetalhe) ?? null
        setTitulo(det)
        if (det) {
          setValorPrincipal(String(det.saldo_aberto ?? det.valor_original ?? 0))
        }
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Erro ao carregar dados do título.')
      } finally {
        if (alive) setLoading(false)
      }
    }

    void carregarContexto()
    return () => { alive = false }
  }, [empresaId, tituloIdParam])

  const principalNum = Math.max(Number(valorPrincipal) || 0, 0)
  const jurosNum = Math.max(Number(jurosMulta) || 0, 0)
  const descontoNum = Math.max(Number(desconto) || 0, 0)
  const valorTotalLiquidado = Math.max(principalNum + jurosNum - descontoNum, 0)

  const confirmarBaixa = async () => {
    if (!empresaId || !canEdit || !titulo) return
    if (!dataBaixa || !contaBancariaId || principalNum <= 0) {
      setError('Informe Data da Baixa, Conta Bancária / Caixa e Valor Principal maior que zero.')
      return
    }
    if (principalNum > titulo.saldo_aberto) {
      setError('O Valor Principal não pode ser maior que o Saldo Devedor / Aberto do título.')
      return
    }

    setSaving(true)
    setError('')
    try {
      let comprovantePath: string | null = null
      if (arquivoComprovante) {
        const cleanName = arquivoComprovante.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const storagePath = `${empresaId}/baixas/${titulo.id}/${Date.now()}_${cleanName}`
        const { error: uploadErr } = await supabase.storage
          .from('financeiro-comprovantes')
          .upload(storagePath, arquivoComprovante, { upsert: true })

        if (uploadErr) throw uploadErr
        comprovantePath = storagePath
      }

      const { error: rpcErr } = await supabase.rpc('erp_fin_confirmar_baixa_titulo', {
        p_titulo_id: titulo.id,
        p_data_baixa: dataBaixa,
        p_conta_bancaria_id: contaBancariaId,
        p_forma_pagamento: formaPagamento,
        p_valor_principal: principalNum,
        p_juros_multa: jurosNum,
        p_desconto: descontoNum,
        p_baixa_parcial: baixaParcial,
        p_comprovante_path: comprovantePath,
        p_observacoes: observacoesBaixa.trim() || null,
      })

      if (rpcErr) throw rpcErr
      navigate('/financeiro/contas-pagar-receber')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao confirmar liquidação / baixa do título.')
    } finally {
      setSaving(false)
    }
  }

  const formatBRL = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <main className="erp-page-v3 min-w-0 space-y-3" aria-busy={loading || saving}>
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d5e1e8] bg-gradient-to-r from-[#eaf4f8] via-white to-[#eaf4f8] p-3 shadow-sm">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#2d8db8]">Financeiro • Contas a pagar e receber</p>
          <h1 className="text-xl font-extrabold text-[#102b45]">Baixa de Título</h1>
          <p className="text-xs text-[#476273]">Liquidação parcial ou total com comprovante, conta bancária e trilha transacional.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={canEdit ? "rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800" : "rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600"}>
            {canEdit ? "Edição autorizada" : "Somente leitura"}
          </span>
          <button type="button" className="erp-btn-secondary h-8" onClick={() => navigate("/financeiro/contas-pagar-receber")} disabled={saving}>Voltar à carteira</button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{error}</div>}

      {!titulo && !loading && (
        <div role="status" className="rounded-lg border border-[#d5e1e8] bg-white p-4 text-xs text-[#476273]">
          Selecione um título na carteira financeira para abrir a baixa. O identificador deve ser informado no parâmetro titulo_id.
        </div>
      )}

      <section className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Dados do título selecionado</div>
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-tipo-op">Tipo de operação</label><input id="bx-tipo-op" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo ? (titulo.tipo_operacao === "PAGAR" ? "Contas a pagar" : "Contas a receber") : loading ? "Carregando..." : ""} /></div>
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-documento">Documento / NF</label><input id="bx-documento" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo?.documento_nf ?? ""} /></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-parceiro">Fornecedor / Cliente</label><input id="bx-parceiro" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo?.parceiro_nome ?? ""} /></div>
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-emissao">Data de emissão</label><input id="bx-emissao" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo?.data_emissao ?? ""} /></div>
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-vencimento">Data de vencimento</label><input id="bx-vencimento" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo?.data_vencimento ?? ""} /></div>
            <div className="sm:col-span-2"><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-categoria">Categoria / Centro de custo</label><input id="bx-categoria" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs" readOnly value={titulo?.categoria_centro_custo ?? ""} /></div>
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-valor-orig">Valor original</label><input id="bx-valor-orig" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-slate-50 px-2 text-xs font-semibold" readOnly value={titulo ? formatBRL(titulo.valor_original) : ""} /></div>
            <div><label className="mb-1 block text-[11px] font-semibold text-[#234657]" htmlFor="bx-saldo-aberto">Saldo devedor / aberto</label><input id="bx-saldo-aberto" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-[#eaf4f8] px-2 text-xs font-bold text-[#123b50]" readOnly value={titulo ? formatBRL(titulo.saldo_aberto) : ""} /></div>
          </div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-[#cbdce4] bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#0d3449] to-[#14566e] px-3 py-2 text-xs font-bold text-white">Formulário de liquidação / baixa</div>
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
            <div><label htmlFor="bx-data-baixa" className="mb-1 block text-[11px] font-semibold text-[#234657]">Data da baixa / pagamento</label><input id="bx-data-baixa" type="date" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={dataBaixa} onChange={(e) => setDataBaixa(e.target.value)} disabled={!titulo || !canEdit || saving} /></div>
            <div><label htmlFor="bx-conta-bancaria" className="mb-1 block text-[11px] font-semibold text-[#234657]">Conta bancária / Caixa</label><select id="bx-conta-bancaria" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={contaBancariaId} onChange={(e) => setContaBancariaId(e.target.value)} disabled={!titulo || !canEdit || saving}><option value="">Selecione a conta / caixa</option>{contasBancarias.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
            <div><label htmlFor="bx-forma-pgto" className="mb-1 block text-[11px] font-semibold text-[#234657]">Forma de pagamento</label><select id="bx-forma-pgto" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-white px-2 text-xs" value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)} disabled={!titulo || !canEdit || saving}><option value="PIX">PIX</option><option value="TRANSFERENCIA">Transferência / TED</option><option value="BOLETO">Boleto bancário</option><option value="CARTAO">Cartão corporativo</option><option value="DINHEIRO">Dinheiro / Caixa</option></select></div>
            <div><label htmlFor="bx-principal" className="mb-1 block text-[11px] font-semibold text-[#234657]">Valor principal (R$)</label><input id="bx-principal" type="number" min="0" step="0.01" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={valorPrincipal} onChange={(e) => setValorPrincipal(e.target.value)} disabled={!titulo || !canEdit || saving} /></div>
            <div><label htmlFor="bx-juros" className="mb-1 block text-[11px] font-semibold text-[#234657]">Juros / Multa (+)</label><input id="bx-juros" type="number" min="0" step="0.01" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={jurosMulta} onChange={(e) => setJurosMulta(e.target.value)} disabled={!titulo || !canEdit || saving} /></div>
            <div><label htmlFor="bx-desconto" className="mb-1 block text-[11px] font-semibold text-[#234657]">Desconto (-)</label><input id="bx-desconto" type="number" min="0" step="0.01" className="h-8 w-full rounded-md border border-[#b8cdd5] px-2 text-xs" value={desconto} onChange={(e) => setDesconto(e.target.value)} disabled={!titulo || !canEdit || saving} /></div>
            <div><label htmlFor="bx-total-liquidado" className="mb-1 block text-[11px] font-semibold text-[#234657]">Total liquidado</label><input id="bx-total-liquidado" className="h-8 w-full rounded-md border border-[#b8cdd5] bg-[#eaf4f8] px-2 text-xs font-bold text-[#123b50]" readOnly value={formatBRL(valorTotalLiquidado)} /></div>
            <div className="flex items-end"><label className="flex items-center gap-2 text-xs font-semibold text-[#234657]"><input type="checkbox" checked={baixaParcial} onChange={(e) => setBaixaParcial(e.target.checked)} disabled={!titulo || !canEdit || saving} /> Baixa parcial</label></div>
            <div className="sm:col-span-2"><label htmlFor="bx-comprovante" className="mb-1 block text-[11px] font-semibold text-[#234657]">Comprovante</label><input id="bx-comprovante" type="file" accept=".pdf,image/*" className="block w-full rounded-md border border-[#b8cdd5] bg-white px-2 py-1 text-xs" onChange={(e) => setArquivoComprovante(e.target.files?.[0] ?? null)} disabled={!titulo || !canEdit || saving} />{arquivoComprovante && <p className="mt-1 text-[10px] text-[#476273]">{arquivoComprovante.name}</p>}</div>
            <div className="sm:col-span-2"><label htmlFor="bx-obs" className="mb-1 block text-[11px] font-semibold text-[#234657]">Observações da baixa</label><textarea id="bx-obs" rows={3} className="w-full rounded-md border border-[#b8cdd5] p-2 text-xs" value={observacoesBaixa} onChange={(e) => setObservacoesBaixa(e.target.value)} disabled={!titulo || !canEdit || saving} /></div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#d5e1e8] bg-[#f5f9fb] p-3">
            <button type="button" className="erp-btn-secondary h-8" onClick={() => navigate("/financeiro/contas-pagar-receber")} disabled={saving}>Cancelar</button>
            <button type="button" className="erp-btn-primary h-8" onClick={() => void confirmarBaixa()} disabled={!canEdit || !titulo || saving || loading}>{saving ? "Confirmando..." : "Confirmar baixa"}</button>
          </div>
        </article>
      </section>
    </main>
  )
}

