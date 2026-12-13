import { getCorsHeaders } from "../_shared/cors.ts"

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) });
  }

  return new Response(
    JSON.stringify({
      error: "ENDPOINT_RETIRED",
      message: "O provisionamento legado de usuários foi desativado. O ERP deve provisionar usuários por fluxo administrativo autenticado e sem credenciais embutidas no código.",
    }),
    {
      status: 410,
      headers: getCorsHeaders(req),
    },
  );
});
