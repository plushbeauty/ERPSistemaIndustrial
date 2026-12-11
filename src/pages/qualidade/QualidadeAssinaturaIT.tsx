/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: 2026-12-11
 * @REVISAO: REV-SGQ-ASSINATURA-IT-TENANT-PERMISSAO-20261211-01 — consulta e gravação explicitamente isoladas por empresa; assinatura exige permissão Aprovar/Liberar no módulo de documentos.
 * @STATUS_APROVACAO: REVISÃO AUTORIZADA PELO PROPRIETÁRIO EM 2026-12-11; RLS e trilha de assinatura preservadas.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { EntityCodeLookup, type LookupRecord } from '../../components/industrial/EntityCodeLookup'

type QmsSession = {
  usuario_id: string
  empresa_id: string
  setor_id: string | null
  nivel_admin: number
}
type QmsPermission = {
  usuario_id: string | null
  setor_id: string | null
  aprovar: boolean | null
  liberar: boolean | null
}

export default function QualidadeAssinaturaIT() {
  const [records, setRecords] = useState<LookupRecord[]>([])
  const [codigo, setCodigo] = useState('')
  const [rev, setRev] = useState('')
  const [hash, setHash] = useState('')
  const [empresaId, setEmpresaId] = useState('')
  const [canSign, setCanSign] = useState(false)
  const [busy, setBusy] = useState(true)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')

  useEffect(() => {
    let alive = true
    void (async () => {
      setBusy(true)
      setErr('')
      try {
        const session = await supabase.rpc('erp_qms_current_user')
        if (session.error) throw session.error
        const current = (session.data as QmsSession[] | null)?.[0]
        if (!current?.empresa_id || !current.usuario_id) {
          throw new Error('Sessão ERP inválida: usuário e empresa não identificados.')
        }
        const companyId = current.empresa_id
        const [documents, permissions] = await Promise.all([
          supabase.from('erp_qualidade_documentos_revisoes')
            .select('id,codigo_documento,titulo_documento,revisao,status')
            .eq('empresa_id', companyId)
            .eq('status', 'VIGENTE')
            .order('codigo_documento'),
          supabase.from('erp_permissoes_modulos')
            .select('usuario_id,setor_id,aprovar,liberar')
            .eq('empresa_id', companyId)
            .eq('modulo', 'qualidade_documentos'),
        ])
        if (documents.error) throw documents.error
        if (permissions.error) throw permissions.error
        const rows = (permissions.data ?? []) as QmsPermission[]
        const permission = rows.find(row => row.usuario_id === current.usuario_id)
          ?? rows.find(row => row.usuario_id === null && current.setor_id && row.setor_id === current.setor_id)
        const authorized = Number(current.nivel_admin ?? 0) >= 9
          || Boolean(permission?.aprovar || permission?.liberar)
        if (!alive) return
        setEmpresaId(companyId)
        setCanSign(authorized)
        setRecords((documents.data ?? []).map(row => ({
          id: row.id,
          codigo: row.codigo_documento,
          nome: row.titulo_documento,
        })))
        if (!authorized) {
          setErr('Seu usuário não possui permissão Aprovar ou Liberar no módulo de documentos da Qualidade.')
        }
      } catch (cause) {
        if (alive) setErr(cause instanceof Error ? cause.message : 'Falha ao carregar a assinatura de IT.')
      } finally {
        if (alive) setBusy(false)
      }
    })()
    return () => { alive = false }
  }, [])

  const sign = async (event: FormEvent) => {
    event.preventDefault()
    if (!canSign || !empresaId) {
      setErr('Assinatura bloqueada: empresa ou permissão não identificada.')
      return
    }
    setBusy(true)
    setErr('')
    setOk('')
    try {
      const auth = await supabase.auth.getSession()
      if (!auth.data.session) throw new Error('Gestor não autenticado.')
      const row = records.find(record => record.codigo === codigo)
      if (!row) throw new Error('Documento vigente não encontrado.')
      const revision = Number(rev)
      if (!Number.isInteger(revision) || revision < 1) throw new Error('Informe uma revisão válida.')
      const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(row.id + '|' + codigo + '|' + revision + '|' + auth.data.session.user.id + '|' + new Date().toISOString()),
      )
      const signatureHash = Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, '0')).join('')
      const update = await supabase.from('erp_qualidade_documentos_revisoes')
        .update({ assinatura_digital_hash: signatureHash })
        .eq('id', row.id)
        .eq('empresa_id', empresaId)
        .eq('revisao', revision)
        .eq('status', 'VIGENTE')
        .is('assinatura_digital_hash', null)
        .select('id')
      if (update.error) throw update.error
      if (!update.data?.length) {
        throw new Error('A revisão informada não está disponível para assinatura ou já foi assinada.')
      }
      setHash(signatureHash)
      setOk('Revisão assinada. A imutabilidade da assinatura continua protegida pelo banco.')
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Falha ao assinar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#F4FBFD] p-3 text-[#123B50]">
      <form onSubmit={sign} className="mx-auto max-w-4xl border border-[#D3E3EA] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D3E3EA] pb-4">
          <div>
            <div className="flex items-center gap-2 text-[#176487]">
              <ShieldCheck />
              <span className="text-xs font-black uppercase tracking-widest">SGQ · Homologação</span>
            </div>
            <h1 className="text-xl font-black text-[#123B50]">Assinatura Eletrônica de IT</h1>
            <p className="mt-1 text-xs text-slate-500">Acesso condicionado à permissão Aprovar ou Liberar no módulo de documentos.</p>
          </div>
          <button
            type="submit"
            disabled={busy || !canSign || !codigo || !rev || !!hash}
            className="inline-flex h-[34px] items-center border border-[#2D8DB8] bg-[#123B50] px-4 text-xs font-black text-white hover:bg-[#18516B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Lock size={15} className="mr-2 inline" />
            {busy ? 'CARREGANDO…' : 'ASSINAR E LIBERAR'}
          </button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <EntityCodeLookup
            label="DOCUMENTO VIGENTE"
            value={records.find(record => record.codigo === codigo)?.id ?? ''}
            records={records}
            required
            onChange={id => {
              const selected = records.find(record => record.id === id)
              if (selected) setCodigo(selected.codigo ?? '')
            }}
            onSelect={record => setCodigo(record.codigo ?? '')}
          />
          <label className="grid gap-2 text-xs font-black uppercase">
            REVISÃO
            <input
              type="number"
              min="1"
              step="1"
              required
              className="h-[34px] border border-[#D3E3EA] bg-white px-3 text-sm font-bold text-[#123B50] focus:border-[#2D8DB8] focus:outline-none"
              value={rev}
              onChange={event => setRev(event.target.value)}
            />
          </label>
        </div>
        {(err || ok) && (
          <div role="status" className="mt-5 border border-[#D3E3EA] bg-[#F4FBFD] p-4 text-sm font-semibold text-[#123B50]">
            {err || ok}
          </div>
        )}
        {hash && (
          <div className="mt-5 border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="text-emerald-700" />
            <p className="mt-2 break-all font-mono text-xs text-emerald-900">{hash}</p>
          </div>
        )}
      </form>
    </main>
  )
}
