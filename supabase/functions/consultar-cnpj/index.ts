import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { getCorsHeaders } from "../_shared/cors.ts"
const json=(req:Request,body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...getCorsHeaders(req),"Content-Type":"application/json"}})
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{status:204,headers:getCorsHeaders(req)})
 if(req.method!=="POST")return json(req,{error:"POST obrigatório."},405)
 const auth=req.headers.get("Authorization");if(!auth)return json(req,{error:"Autenticação obrigatória."},401)
 try{
  const body=await req.json(req,);const cnpj=String(body?.cnpj??"").replace(/\D/g,"");if(cnpj.length!==14)return json(req,{error:"CNPJ inválido."},400)
  const response=await fetch("https://brasilapi.com.br/api/cnpj/v1/"+cnpj,{headers:{accept:"application/json"}})
  const data=await response.json(req,).catch(()=>({}));if(!response.ok)return json(req,{error:"CNPJ não localizado na consulta pública.",details:data},response.status)
  return json(req,{razao_social:data.razao_social??data.nome_fantasia??"",nome_fantasia:data.nome_fantasia??"",cnpj:data.cnpj??cnpj,logradouro:data.logradouro??"",municipio:data.municipio??"",uf:data.uf??""})
 }catch(error){return json(req,{error:error instanceof Error?error.message:"Falha na consulta de CNPJ."},500)}
})