/*
@REVISAO: REV-NFE-EMISSAO-EDGE-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: aplica validações fiscais compartilhadas, confere emitente e totais antes do claim e só autoriza com XML fiscal compatível.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  assertNfeTenantAccess,
  assertNfeTransmissionAllowed,
  buildNfeProviderItem,
  classifyNfeTransmission,
  selectNfeTaxRule,
  validateNfeDestination,
  validateNfeIssuer,
  validateNfeTotals,
  type NfeEmissionItem,
  type NfeTaxRule,
} from "../../../src/lib/nfeEmission.ts";

type JsonRecord = Record<string, unknown>;
type FiscalConfig = {
  empresa_id: string;
  ambiente: string | null;
  provedor: string | null;
  regime_tributario: string | null;
  habilitado_nfe: boolean | null;
};

type ItemRow = NfeEmissionItem;
type TaxRule = NfeTaxRule;

const BASE = "https://platform.notaas.com.br/api/v1";
const BUCKET = "documentos-erp";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(body: JsonRecord, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function text(value: unknown): string { return String(value ?? "").trim(); }
function digits(value: unknown): string { return text(value).replace(/\D/g, ""); }
function numberValue(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}
function validationFailure(error: unknown, status = 422): Response {
  return response({ error: error instanceof Error ? error.message : "Dados fiscais inválidos." }, status);
}
function xmlElement(xml: string, name: string): string {
  const match = xml.match(new RegExp(`<(?:(?:[\\w.-]+):)?${name}\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${name}\\s*>`, "i"));
  return text(match?.[1]);
}
async function readJson(res: Response): Promise<JsonRecord> {
  const raw = await res.text();
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed as JsonRecord : { raw };
  } catch { return { raw }; }
}
async function notasRequest(apiKey: string, path: string, init: RequestInit = {}): Promise<{status:number;body:JsonRecord}> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { "Content-Type": "application/json", "x-api-key": apiKey, ...(init.headers ?? {}) },
  });
  return { status: res.status, body: await readJson(res) };
}
function resolveApiKey(): string {
  const serverKey = text(Deno.env.get("NOTAAS_API_KEY"));
  if (serverKey.startsWith("ntaas_")) return serverKey;
  throw new Error("INTEGRAÇÃO EXTERNA PENDENTE: configure NOTAAS_API_KEY somente como segredo da Edge Function.");
}
async function saveDocument(admin: ReturnType<typeof createClient>, path: string, data: Uint8Array, contentType: string): Promise<void> {
  const result = await admin.storage.from(BUCKET).upload(path, data, { contentType, upsert: true });
  if (result.error) throw result.error;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return response({ error: "Método não permitido." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRole) throw new Error("Segredos Supabase não configurados.");

    const authHeader = req.headers.get("Authorization") ?? "";
    const publishable = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const userClient = createClient(supabaseUrl, publishable, { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(supabaseUrl, serviceRole);
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return response({ error: "Não autenticado." }, 401);

    const body = await req.json() as JsonRecord;
    const documentoId = text(body.documento_id);
    if (!documentoId) return response({ error: "documento_id é obrigatório." }, 400);

    const permission = await userClient.rpc("erp_has_permission", {
      p_modulo: "fiscal",
      p_acao: "emitir",
    });
    if (permission.error) throw permission.error;
    if (permission.data !== true) return response({ error: "Usuário sem permissão fiscal para emitir NF-e." }, 403);

    const { data: perfil, error: perfilError } = await admin.from("erp_usuarios")
      .select("id,empresa_id,is_master,ativo,deleted_at").eq("auth_user_id", authData.user.id).maybeSingle();
    if (perfilError) throw perfilError;
    if (!perfil) return response({ error: "Usuário ERP não encontrado." }, 403);

    const { data: doc, error: docError } = await admin.from("erp_documentos_fiscais").select("*").eq("id", documentoId).single();
    if (docError || !doc) return response({ error: "Documento fiscal não encontrado." }, 404);
    try {
      assertNfeTenantAccess({ profile: perfil, documentEmpresaId: doc.empresa_id });
    } catch (error) {
      return validationFailure(error, 403);
    }
    if (doc.status !== "Rascunho") {
      return response({ error: "Somente rascunhos podem ser enviados; confira o status atual antes de tentar novamente." }, 409);
    }
    try {
      assertNfeTransmissionAllowed({ document: doc, permitted: true });
    } catch (error) {
      if (text(doc.tipo) !== "NF-e") {
        return response({ error: "Este integrador transmite somente NF-e de saída; documentos de entrada devem seguir o fluxo de importação e recebimento de XML." }, 422);
      }
      return validationFailure(error);
    }

    const { data: config, error: configError } = await admin.from("erp_config_fiscal")
      .select("empresa_id,ambiente,provedor,regime_tributario,habilitado_nfe")
      .eq("empresa_id", doc.empresa_id).single() as {data:FiscalConfig|null;error:{message:string}|null};
    if (configError || !config) return response({ error: "Configuração fiscal não encontrada." }, 422);
    if (!config.habilitado_nfe) return response({ error: "NF-e não está habilitada para a empresa." }, 422);
    if (!config.regime_tributario) return response({ error: "CONFIGURAÇÃO FISCAL PENDENTE: informe o regime tributário do emitente na configuração fiscal." }, 422);
    const ambiente = text(config.ambiente).toLowerCase();
    if (!["homologacao", "producao"].includes(ambiente) || text(doc.ambiente).toLowerCase() !== ambiente) {
      return response({ error: "O ambiente do rascunho deve corresponder exatamente ao ambiente fiscal configurado para a empresa." }, 422);
    }
    if (text(config.provedor).toLowerCase() !== "notaas") {
      return response({ error: "INTEGRAÇÃO EXTERNA PENDENTE: o provedor fiscal configurado não corresponde ao adaptador Notaas disponível." }, 422);
    }
    const apiKey = resolveApiKey();

    const { data: empresa, error: empresaError } = await admin.from("erp_empresas")
      .select("razao_social,cnpj,documento,endereco,cidade,uf,cep")
      .eq("id", doc.empresa_id).single();
    if (empresaError || !empresa) return response({ error: "Cadastro da empresa emitente não encontrado." }, 422);
    try {
      validateNfeIssuer({
        razao_social: empresa.razao_social,
        cnpj: empresa.cnpj ?? empresa.documento,
        endereco: empresa.endereco,
        cidade: empresa.cidade,
        uf: empresa.uf,
        cep: empresa.cep,
      });
    } catch (error) {
      return validationFailure(error);
    }

    const { data: itens, error: itensError } = await admin.from("erp_documentos_fiscais_itens")
      .select("item_numero,codigo_produto,descricao_produto,ncm,cfop,origem,quantidade,valor_unitario,valor_total,valor_desconto,unidade,cst_csosn,icms_aliquota,ipi_aliquota,pis_aliquota,cofins_aliquota,pis_cst,cofins_cst,lote")
      .eq("documento_id", documentoId).eq("empresa_id", doc.empresa_id).order("item_numero") as {data:ItemRow[]|null;error:{message:string}|null};
    if (itensError) throw itensError;
    if (!itens?.length) return response({ error: "A NF-e precisa de pelo menos um item." }, 422);

    const uf = text(doc.destinatario_uf).toUpperCase();
    let documento: string;
    try {
      documento = validateNfeDestination({
        nome: doc.destinatario_nome,
        documento: doc.destinatario_documento,
        endereco: doc.destinatario_endereco,
        bairro: doc.destinatario_bairro,
        cep: doc.destinatario_cep,
        cidade: doc.destinatario_cidade,
        uf,
      });
    } catch (error) {
      return validationFailure(error);
    }
    const isCnpj = documento.length === 14;
    const destinatarioNome = text(doc.destinatario_nome);
    const destinatarioEndereco = text(doc.destinatario_endereco);
    const destinatarioCidade = text(doc.destinatario_cidade);
    const destinatarioBairro = text(doc.destinatario_bairro);
    const destinatarioCep = digits(doc.destinatario_cep);
    if (isCnpj && /[A-Z]/.test(documento)) {
      return response({ error: "INTEGRAÇÃO EXTERNA PENDENTE: o suporte do provedor Notaas a CNPJ alfanumérico ainda não foi confirmado." }, 422);
    }
    if (!text(doc.natureza_operacao) || !/^\d{4}$/.test(digits(doc.cfop)) ||
        !doc.data_emissao || !Number.isFinite(new Date(String(doc.data_emissao)).getTime()) ||
        doc.valor_total === null || doc.valor_total === undefined || !Number.isFinite(Number(doc.valor_total))) {
      return response({ error: "Dados de operação fiscal incompletos no rascunho." }, 422);
    }

    const rules: TaxRule[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error: pageError, count } = await admin.from("erp_regras_fiscais")
        .select("id,ncm,cfop,regime_empresa,uf_destino,icms_aliquota,cst_csosn_icms,ipi_aliquota,cst_ipi,pis_aliquota,pis_cst,cofins_aliquota,cofins_cst", { count: "exact" })
        .eq("empresa_id", doc.empresa_id).eq("ativo", true).order("id").range(from, from + 999) as {
          data: TaxRule[] | null;
          error: { message: string } | null;
          count: number | null;
        };
      if (pageError) throw pageError;
      rules.push(...(page ?? []));
      if (!page?.length || page.length < 1000 || (count !== null && rules.length >= count)) break;
    }
    if (!rules.length) return response({ error: "CONFIGURAÇÃO FISCAL PENDENTE: cadastre regras tributárias para os itens antes da transmissão." }, 422);

    const apiItems: JsonRecord[] = [];
    const taxedItems: NfeEmissionItem[] = [];
    for (const item of itens) {
      try {
        const ncm = digits(item.ncm);
        const cfop = digits(item.cfop);
        const rule = selectNfeTaxRule({
          rules,
          ncm,
          cfop,
          regime: text(config.regime_tributario),
          uf,
        });
        apiItems.push(buildNfeProviderItem(item, rule, text(config.regime_tributario)));
        taxedItems.push({
          ...item,
          ncm,
          cfop,
          icms_aliquota: Number(rule.icms_aliquota),
          ipi_aliquota: Number(rule.ipi_aliquota),
          pis_aliquota: Number(rule.pis_aliquota),
          cofins_aliquota: Number(rule.cofins_aliquota),
        });
      } catch (error) {
        return validationFailure(error);
      }
    }
    try {
      validateNfeTotals(taxedItems, doc);
    } catch (error) {
      return validationFailure(error);
    }

    const payload: JsonRecord = {
      modelo: 55,
      naturezaOperacao: text(doc.natureza_operacao),
      dataEmissao: doc.data_emissao,
      dest: {
        ...(isCnpj ? { cnpj: documento } : { cpf: documento }),
        nome: destinatarioNome,
        ...(text(doc.destinatario_ie) ? { inscricaoEstadual: text(doc.destinatario_ie) } : {}),
        ...(text(doc.destinatario_email) ? { email: text(doc.destinatario_email) } : {}),
        endereco: {
          logradouro: destinatarioEndereco,
          bairro: destinatarioBairro,
          cep: destinatarioCep,
          cidade: destinatarioCidade,
          uf,
        },
      },
      items: apiItems,
      valorFrete: numberValue(doc.valor_frete),
    };

    const claim = await userClient.rpc("erp_iniciar_emissao_nfe", { p_documento_id: documentoId });
    if (claim.error || claim.data !== true) {
      return response({ error: claim.error?.message ?? "Não foi possível reservar o documento para transmissão." }, 409);
    }

    const emitted = await notasRequest(apiKey, "/nfe/emitir", { method: "POST", body: JSON.stringify(payload) });
    if (emitted.status !== 202) {
      const detail = text(emitted.body.message ?? emitted.body.error ?? emitted.body.xMotivo);
      const message = `O integrador respondeu HTTP ${emitted.status} sem confirmação fiscal verificável. O documento permanece em processamento; confirme a situação no integrador antes de qualquer reenvio.${detail ? ` Retorno: ${detail}` : ""}`;
      return response({ ok: false, status: "Processando", error: message, integrator_http_status: emitted.status }, 202);
    }

    const invoiceId = text(emitted.body.invoiceId ?? emitted.body.id);
    if (!invoiceId) {
      return response({ ok: false, status: "Processando", error: "O integrador aceitou a solicitação, mas não forneceu invoiceId. O documento permanece em processamento para evitar duplicar a emissão." }, 202);
    }

    const invoiceWrite = await admin.from("erp_notas_fiscais").upsert({
      empresa_id: doc.empresa_id, documento_id: documentoId, modelo:"55", serie:Number(doc.serie),
      numero:doc.numero, ambiente,
      status:"Processando", referencia_externa:invoiceId, focus_response:emitted.body,
      transmitted_at:new Date().toISOString(), updated_at:new Date().toISOString(),
    }, {onConflict:"documento_id"});
    if (invoiceWrite.error) throw invoiceWrite.error;

    let last: JsonRecord = emitted.body;
    for (const delay of [1000,2000,4000,8000]) {
      await new Promise((resolve)=>setTimeout(resolve,delay));
      const poll=await notasRequest(apiKey,"/nfe/invoices/"+encodeURIComponent(invoiceId)+"/status",{method:"GET"});
      last=poll.body;
      const current=text(last.status);
      if(current==="issued" || current==="error" || current==="cancelled") break;
    }

    const current=text(last.status);
    let chave=digits(last.chaveAcesso ?? last.chave_acesso);
    let protocolo=text(last.nProt ?? last.protocolo);
    if(current==="issued") {
      const xmlRes=await fetch(BASE+"/nfe/invoices/"+encodeURIComponent(invoiceId)+"/xml",{headers:{"x-api-key":apiKey}});
      if (!xmlRes.ok || chave.length !== 44 || !protocolo) {
        const message = "O provedor informou emissão, mas não retornou chave, protocolo e XML; a NF-e permanece em processamento sem indicação de autorização.";
        const [noteUpdate, documentUpdate] = await Promise.all([
          admin.from("erp_notas_fiscais").update({status:"Processando",mensagem_sefaz:message,focus_response:last,updated_at:new Date().toISOString()}).eq("documento_id",documentoId),
          admin.from("erp_documentos_fiscais").update({status:"Processando",mensagem_retorno:message,updated_at:new Date().toISOString()}).eq("id",documentoId),
        ]);
        if (noteUpdate.error) throw noteUpdate.error;
        if (documentUpdate.error) throw documentUpdate.error;
        return response({ok:false,status:"Processando",error:message},202);
      }
      const xml = await xmlRes.text();
      const transmission = classifyNfeTransmission({ httpStatus: 202, body: last, xml });
      const xmlStatus = transmission.cStat ?? "";
      if (!transmission.ok || !["100", "150"].includes(xmlStatus)) {
        const message = `O XML retornado não contém protocolo de autorização compatível com a chave e o código cStat 100/150; status mantido em processamento.${transmission.error ? ` ${transmission.error}` : ""}`;
        const [noteUpdate, documentUpdate] = await Promise.all([
          admin.from("erp_notas_fiscais").update({status:"Processando",mensagem_sefaz:message,focus_response:last,updated_at:new Date().toISOString()}).eq("documento_id",documentoId),
          admin.from("erp_documentos_fiscais").update({status:"Processando",mensagem_retorno:message,updated_at:new Date().toISOString()}).eq("id",documentoId),
        ]);
        if (noteUpdate.error) throw noteUpdate.error;
        if (documentUpdate.error) throw documentUpdate.error;
        return response({ok:false,status:"Processando",error:message},202);
      }
      chave = transmission.chave_acesso ?? chave;
      protocolo = transmission.protocolo_autorizacao ?? protocolo;
      const xmlPath=doc.empresa_id+"/fiscal/"+documentoId+"/nfe-"+chave+".xml";
      await saveDocument(admin,xmlPath,new TextEncoder().encode(xml),"application/xml");
      let pdfPath:string|null=null;
      const pdfRes=await fetch(BASE+"/nfe/invoices/"+encodeURIComponent(invoiceId)+"/danfe",{headers:{"x-api-key":apiKey}});
      if(pdfRes.ok){pdfPath=doc.empresa_id+"/fiscal/"+documentoId+"/danfe-"+chave+".pdf";await saveDocument(admin,pdfPath,new Uint8Array(await pdfRes.arrayBuffer()),"application/pdf");}

      const authorizationTime = text(last.dhRecbto);
      const authorizationMessage = text(last.xMotivo) || xmlElement(xml, "xMotivo");
      const [noteUpdate, documentUpdate, audit] = await Promise.all([
        admin.from("erp_notas_fiscais").update({
          status:"Autorizada", chave_acesso:chave, protocolo_autorizacao:protocolo,
          mensagem_sefaz:authorizationMessage || null, xml_autorizado_path:xmlPath, danfe_pdf_path:pdfPath,
          authorized_at:authorizationTime || null, focus_response:last, updated_at:new Date().toISOString(),
        }).eq("documento_id",documentoId),
        admin.from("erp_documentos_fiscais").update({
          status:"Autorizada", ambiente,
          chave_acesso:chave, mensagem_retorno:authorizationMessage || "Protocolo de autorização comprovado no XML retornado pelo integrador.",
          xml_storage_path:xmlPath, pdf_storage_path:pdfPath, updated_at:new Date().toISOString(),
        }).eq("id",documentoId),
        admin.from("erp_logs_sistema").insert({
          empresa_id:doc.empresa_id,usuario_id:perfil.id,modulo:"Fiscal",acao:"NFE_AUTORIZADA",
          entidade:"erp_documentos_fiscais",entidade_id:documentoId,
          dados:{chave_acesso:chave,protocolo_autorizacao:protocolo,cStat:xmlStatus},
        }),
      ]);
      if (noteUpdate.error) throw noteUpdate.error;
      if (documentUpdate.error) throw documentUpdate.error;
      if (audit.error) throw audit.error;
      return response({ok:true,status:"Autorizada",invoiceId,chave_acesso:chave,protocolo_autorizacao:protocolo,xml_storage_path:xmlPath,pdf_storage_path:pdfPath,danfe_disponivel:Boolean(pdfPath)});
    }
    const processMessage = current === "error"
      ? "O integrador retornou falha sem confirmação SEFAZ verificável; documento mantido em processamento para reconciliação."
      : "Aguardando confirmação final do integrador fiscal.";
    const [noteUpdate, documentUpdate] = await Promise.all([
      admin.from("erp_notas_fiscais").update({status:"Processando",mensagem_sefaz:processMessage,focus_response:last,updated_at:new Date().toISOString()}).eq("documento_id",documentoId),
      admin.from("erp_documentos_fiscais").update({status:"Processando",mensagem_retorno:processMessage,updated_at:new Date().toISOString()}).eq("id",documentoId),
    ]);
    if (noteUpdate.error) throw noteUpdate.error;
    if (documentUpdate.error) throw documentUpdate.error;
    return response({ok:true,status:"Processando",invoiceId,error:current === "error" ? processMessage : undefined});
  } catch (error: unknown) {
    return response({ok:false,error:error instanceof Error ? error.message : "Falha na emissão NF-e."},500);
  }
});

