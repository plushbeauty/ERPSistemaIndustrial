/**
 * CORS compartilhado das Edge Functions SYSNQRA.
 * Produção e Preview devem ser configurados explicitamente em ERP_ALLOWED_ORIGIN(S).
 * Origem não listada não recebe Access-Control-Allow-Origin.
 */
export function getCorsHeaders(req: Request): Record<string, string> {
  const configured = [
    Deno.env.get("ERP_ALLOWED_ORIGIN"),
    Deno.env.get("ERP_ALLOWED_ORIGINS"),
  ]
    .filter(Boolean)
    .flatMap((value) => (value || "").split(","))
    .map((value) => {
      try {
        const parsed = new URL(value.trim())
        return parsed.origin === value.trim().replace(/\/+$/, "") ? parsed.origin : null
      } catch {
        return null
      }
    })
    .filter((value): value is string => Boolean(value))

  const origin = req.headers.get("Origin")?.trim() ?? ""
  const localOrigin = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  const allowed = Boolean(origin) && (configured.includes(origin) || localOrigin)

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version, x-requested-with",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  }
  if (allowed) headers["Access-Control-Allow-Origin"] = origin
  return headers
}
