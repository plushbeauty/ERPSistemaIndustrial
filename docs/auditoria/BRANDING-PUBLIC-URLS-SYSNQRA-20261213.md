# Auditoria de identidade pública e URLs — SYSNQRA ERP & SGQ INDUSTRIAL

**Data:** 2026-12-13  
**Branch:** `feat/shell-windows11-a4-20261213`  
**PR:** #383 — permanece aberta; sem merge na `main`.

## 1. Implementado no código

- Criado `src/lib/siteUrl.ts`: usa `VITE_PUBLIC_SITE_URL` quando configurada e, caso contrário, usa `window.location.origin`.
- Metadados OpenGraph, Twitter e canonical são atualizados no bootstrap com a origem canônica calculada.
- Recuperação de senha usa `getPublicSiteUrl()`, sem host de produção fixo.
- `index.html` recebeu metadados sociais sem URL de host fixa.
- `supabase/functions/erp-user-admin/index.ts` removeu a origem de produção fixa; CORS e link de convite passam a aceitar somente origens explicitamente configuradas em `ERP_ALLOWED_ORIGINS` / `ERP_ALLOWED_ORIGIN` (localhost apenas para desenvolvimento).
- O fluxo de convite falha fechado com HTTP 503 quando a origem pública não está configurada; não envia link para origem arbitrária.
- `cors-options-test.js` lê as origens do ambiente, sem URL fixa de produção/Preview.
- `.env.example` documenta `VITE_PUBLIC_SITE_URL` como variável opcional; vazio usa a origem real do navegador.
- `scripts/verify-public-naming.mjs` agora verifica também `supabase/`, `index.html`, `vite.config.ts`, `README.md`, `.env.example` e o teste CORS, além de `src/`, `public/`, `scripts/`, `.github/`, `docs/` e `vercel.json`. O gate reprova o identificador anterior e variantes conhecidas.

## 2. Documentação revisada

Foram removidos identificadores internos e links de Preview antigos dos registros históricos, preservando os caminhos locais, IDs de deployment, hashes de commit e evidências úteis. Arquivos revisados:

- `README.md`
- `docs/erp-standardization/ROUTE-AUDIT-2026-10-16.md`
- `docs/EXECUTION-STATE.md`
- `docs/ESTADO_EXECUCAO.md`
- `docs/auditoria/PCP-ERROS.md`
- `docs/SGQ-ERP-Manual-Base-IA.md`
- `docs/STATUS_EXECUCAO_2026-09-12.md`
- `docs/erp-standardization/BACKLOG.md` e `LOOP.md`
- `docs/ARQUITETURA-SAAS-MULTIMERCADO.md`
- `docs/PLANO_GERAL_CORRECAO_FINAL_ERP_2026-09-28.md`
- `docs/ERP-CENTRAL-ERROS-PENDENCIAS.md`
- `docs/CONSULTA-TELAS-APLICADAS-2026-11-06.md`
- `docs/AUDITORIA-PAGES-2026-11-05.md`
- `docs/erp-standardization/COMANDO-AUDITORIA-CONTINUA.md`
- `docs/auditoria/CHECKLIST-RECUPERACAO-EXECUTIVA.md`
- `docs/audits/ERP_CONTINUOUS_AUDIT_2026-10-16.md`
- `docs/auditoria/AUDITORIA-VISUAL-PAGINAS-2026-10-26.md`
- `docs/auditoria/SHELL-WINDOWS11-A4-20261213.md`
- `docs/auditoria/VERCEL-DEPLOY-RISK-AUDIT-20261213.md`
- `scripts/quality_audit_backlog.json`

## 3. Vercel — estado e ação manual necessária

A consulta do projeto confirmou o domínio `sysnqra-erp-industrial.vercel.app` como verificado e associado ao projeto atual. O projeto ainda se chama `erp-sistema-industrial`.

Não há terminal/CLI Vercel disponível neste ambiente para executar `npx vercel whoami`; portanto, o CLI não foi declarado autenticado e não foi feita renomeação por API fora da condição solicitada.

Para adotar o nome curto solicitado:

1. Vercel Dashboard → projeto `erp-sistema-industrial` → **Settings → General → Project Name** → informar `sysnqra-erp` → Save.
2. **Settings → Domains** → adicionar `sysnqra.vercel.app`, confirmar disponibilidade/verificação e atribuir ao ambiente Production.
3. Manter `sysnqra-erp-industrial.vercel.app` ativo até confirmar que o novo domínio responde corretamente; só então decidir se o alias antigo deve ser removido.

A disponibilidade de `sysnqra.vercel.app` não foi presumida nem reservada.

## 4. Supabase Auth — configuração necessária antes de publicar a Edge Function

O projeto Supabase `zsklkydlawgvwgnvxwwx` está `ACTIVE_HEALTHY`. A Edge Function remota `erp-user-admin` está ativa na versão 1 e o código remoto consultado é anterior ao código versionado atual.

A versão versionada agora exige allowlist explícita. Antes de implantar essa função:

- Definir o secret `ERP_ALLOWED_ORIGIN` com a origem pública canônica verificada.
- Definir `ERP_ALLOWED_ORIGINS` com a lista exata de origens de produção e Preview que devem ser aceitas.
- Em Supabase Dashboard → Authentication → URL Configuration, atualizar **Site URL** e **Redirect URLs** para a origem oficial e as rotas `/ativar-acesso` e `/recuperar-senha`.
- Depois, implantar `erp-user-admin` a partir do código versionado e testar convite, ativação e recuperação de senha.

A Edge Function não foi implantada nesta rodada: as credenciais/configurações de secrets não são legíveis por esta conexão, e implantar sem confirmar a allowlist poderia interromper o envio de convites. A versão remota antiga permanece um item de implantação pendente.

## 5. Auditorias da pasta docs — execução e pendências

Os documentos de auditoria foram lidos e cruzados com o backlog. Os itens estáticos diretamente relacionados a URLs/identidade foram corrigidos nesta rodada. Os itens operacionais remanescentes do backlog não foram marcados como concluídos, pois exigem validação funcional em navegador autenticado, confirmação de schema/RLS no Supabase, ou evidência de Preview Vercel.

Permanecem abertos no backlog, entre outros:

- Auditoria funcional completa das rotas, wrappers, aliases e CRUDs.
- Testes de sessão, RBAC, multiempresa e RLS em fluxos reais.
- Validação de tabelas/migrations e integrações por setor no Supabase ativo.
- Liberação/bloqueio transacional de lotes e evidências SGQ.
- Homologação visual de desktop/tablet e impressão A4 no Preview.
- Validação de deployment READY no HEAD final.

Nenhum desses itens foi marcado como validado sem evidência.

## 6. Validação desta rodada

Comandos exigidos para a validação final:

```bash
npm run type-check
npm run lint:check
npm run audit:all
npm run verify:lazy-imports
npm run verify-routes
npm run build
```

Não há terminal de checkout local nesta sessão; esses comandos não foram alegados como executados localmente. O commit na branch dispara o workflow CI do repositório, que deve ser consultado para confirmar os passos equivalentes e o resultado final. O gate de nomenclatura ampliado também deve passar antes de considerar a varredura textual aprovada.

## 7. Integridade de branch

- Branch de trabalho: `feat/shell-windows11-a4-20261213`.
- PR #383 permanece aberta.
- Nenhuma alteração foi feita na `main`.
- Locks de telas oficiais, UI aprovada, RLS e contratos de tenant não foram desativados.
