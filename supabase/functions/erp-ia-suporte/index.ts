import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";



function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: getCorsHeaders(req) });
}
function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  if (req.method !== "POST") return json(req,{ ok: false, error: "METHOD_NOT_ALLOWED" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRole) return json(req,{ ok: false, error: "SERVER_CONFIGURATION_ERROR" }, 500);

  const db = createClient(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json(req,{ ok: false, error: "AUTH_REQUIRED" }, 401);

    const token = authorization.slice(7).trim();
    if (!token) return json(req,{ ok: false, error: "AUTH_REQUIRED" }, 401);

    const { data: authData, error: authError } = await db.auth.getUser(token);
    if (authError || !authData.user) return json(req,{ ok: false, error: "AUTH_INVALID" }, 401);

    const { data: profile, error: profileError } = await db
      .from("erp_usuarios")
      .select("id,nome,empresa_id,nivel_admin,ativo")
      .eq("auth_user_id", authData.user.id)
      .eq("ativo", true)
      .maybeSingle();

    if (profileError || !profile) return json(req,{ ok: false, error: "ERP_PROFILE_REQUIRED" }, 403);
    if (!profile.empresa_id && Number(profile.nivel_admin) < 100) return json(req,{ ok: false, error: "ERP_COMPANY_REQUIRED" }, 403);

    const body = await req.json(req,);
    const pergunta = text(body?.pergunta ?? body?.question);
    const modulo = text(body?.modulo ?? body?.module);
    if (!pergunta) return json(req,{ ok: false, error: "PERGUNTA_REQUIRED" }, 400);

    const manualQuery = db
      .from("erp_manual_ia")
      .select("id,modulo,titulo,conteudo,link_acao,texto_acao")
      .eq("ativo", true)
      .limit(8);

    const { data: manual, error: manualError } = await (profile.empresa_id
      ? manualQuery.eq("empresa_id", profile.empresa_id).ilike("modulo", modulo ? `%${modulo}%` : "%")
      : manualQuery.is("empresa_id", null).ilike("modulo", modulo ? `%${modulo}%` : "%"));

    if (manualError) return json(req,{ ok: false, error: "MANUAL_LOOKUP_ERROR" }, 500);

    return json(req,{
      ok: true,
      usuario: { id: profile.id, nome: profile.nome, empresa_id: profile.empresa_id, nivel_admin: profile.nivel_admin },
      pergunta,
      modulo: modulo || null,
      contexto: manual ?? [],
      resposta: manual?.length
        ? "Encontrei conteúdo relacionado no manual do ERP."
        : "Não encontrei conteúdo suficiente no manual para responder com segurança.",
      linkAcao: manual?.[0]?.link_acao ?? null,
      textoAcao: manual?.[0]?.texto_acao ?? null,
    });
  } catch (error) {
    console.error("ERP_IA_SUPORTE_ERROR", error);
    return json(req,{ ok: false, error: error instanceof Error ? error.message : "IA_SUPPORT_ERROR" }, 500);
  }
});
