# Auditoria de risco de deploy — SYSNQRA ERP Industrial

**Data:** 2026-12-13  
**Repositório:** `plushbeauty/ERPSistemaIndustrial`  
**Projeto Vercel:** `erp-sistema-industrial`  
**Branch auditada:** `feat/shell-windows11-a4-20261213`  
**SHA auditado:** `f6f4a66dd5254bf77a0f69b1b79f7d90c7f71043`  
**PR:** [#383](https://github.com/plushbeauty/ERPSistemaIndustrial/pull/383) — aberta, não mesclada.

## 1. Falha observada na Vercel

Deployment Preview `dpl_3BiP7tjjrofYV1vAsY28Gh8LPV44`, commit `420c249c201d2708f96d8eb0fd3b38993d4598b4`, terminou em `ERROR` porque `npm run build:vercel` saiu com código 2.

O TypeScript apontou em `src/PublicIndustrialHome.tsx`:
- `TS2393`: implementação duplicada de `HeroCarousel` (linhas 95 e 198 no snapshot do commit).
- `TS2304`: `heroSlides` não declarado (linhas 200, 216 e 237).
- `TS7006`: parâmetros `item` e `i` sem tipo inferível no mapa do carrossel antigo.

## 2. Correção encontrada na branch

A correção já está aplicada no histórico posterior do mesmo branch: a versão atual de `src/PublicIndustrialHome.tsx` usa `PrincipalHero` com `/images/principal.png` e não contém a segunda implementação antiga do carrossel nem referências a `heroSlides`. A comparação entre `420c249` e `f6f4a66` confirma a alteração focalizada no arquivo (49 remoções e 3 adições).

O manifesto oficial de telas também foi sincronizado no commit `f6f4a66` (`chore(ui-lock): sincronizar seis hashes oficiais com os blobs atuais`). O contrato oficial de integridade permanece ativo; nenhum gate foi desabilitado.

## 3. CI e comandos

GitHub Actions: [ERP Industrial CI #13728](https://github.com/plushbeauty/ERPSistemaIndustrial/actions/runs/49128625477) — **SUCCESS**, SHA `f6f4a66dd5254bf77a0f69b1b79f7d90c7f71043`, job `P0 — Full Release Gate`, 31 etapas concluídas com sucesso.

Etapas aprovadas: instalação determinística Node 24/npm ci, lockfile, configuração Vercel, política CI, linhagem de release, contratos tenant/reset, lock de telas oficiais, SQL migrations, autenticação Master, nomenclatura pública, ambiente e guard Supabase, integridade do deploy, TypeScript, ESLint, auditorias global/brutal/interações, lazy imports, build de produção, saída do build, rotas, regressões do tablet Qualidade e shell horizontal, assets de logo, lock UI aprovado e política de segurança.

O `package.json` não declara script `test`; portanto, não há comando `npm test` disponível nessa revisão. Não foi inventada uma suíte de testes.

## 4. Configuração de deploy

- `vercel.json` usa framework `vite`, `npm ci --legacy-peer-deps --no-audit --no-fund`, saída `dist` e build command `npm run build:vercel`.
- `build:vercel` executa `verify:production`, que encadeia os contratos de Supabase, integridade/linhagem, migrations, lockfile/configuração Vercel, CI policy, auth/reset, UI aprovada, shell, ajuda, tablet, naming, TypeScript, ESLint, auditorias, lazy imports, official screens lock, build, build output e rotas.
- O contrato de ambiente Supabase identificou a URL canônica do projeto `zsklkydlawgvwgnvxwwx` e chave pública configurada; o gate registrou zero falhas.
- Avisos npm de configuração `cache-dir` e dependências depreciadas foram registrados como avisos não bloqueantes; não causaram a falha de compilação.

## 5. Bloqueio de publicação do Preview

O Preview no commit `420c249` está em `ERROR`. A busca por deployment no SHA atual `f6f4a66dd5254bf77a0f69b1b79f7d90c7f71043` não retornou deployment associado.

A criação direta de um novo deployment pelo endpoint da Vercel retornou HTTP 402: limite do plano Hobby `api-deployments-free-per-day` excedido (mais de 100 deploys no período de 24 horas), com `retryAfter=86400`. Nenhuma configuração de cobrança/limite foi alterada.

O push deste registro na branch ativa deve permitir que a integração Git da Vercel avalie o novo SHA. Se não criar Preview automaticamente, será necessário aguardar a janela de 24 horas ou resolver o limite da conta; não há autorização para alterar plano/cobrança.

## 6. Salvaguardas

- Nenhum merge na `main`.
- Nenhuma alteração em migrations, dados, RPCs ou policies RLS do Supabase.
- Nenhum dado fictício ou mock introduzido.
- Nenhum lock oficial, script de validação ou gate de segurança removido/enfraquecido.
- PR #383 permanece aberta.

## Resultado

**CI P0: PASS.**  
**TypeScript / ESLint / auditorias / lazy imports / build / rotas: PASS no SHA auditado.**  
**Preview Vercel READY: PENDENTE por limite externo de deploy; o deployment defeituoso de `420c249` permanece ERROR.**  
**Homologação visual autenticada: PENDENTE.**
