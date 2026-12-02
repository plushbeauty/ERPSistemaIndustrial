# Histórico de itens concluídos — padronização ERP

- Data inicial: 2026-10-16
- Revisão: UI-DONE-R1

Nenhuma tela foi marcada como integralmente concluída por esta nova fila. Tokens compartilhados e ajustes anteriores em páginas específicas são evidência parcial, não comprovação de varredura completa ou padronização global.

## Formato por item concluído

- ID e módulo/rota;
- arquivo(s) realmente renderizado(s);
- resumo da correção e exceções justificadas;
- checks executados e resultados exatos;
- evidência visual/funcional;
- commit GitHub;
- bloqueios remanescentes.

## UI-001 — Auditoria estática de padronização (2026-11-11)

- Workflow: `ERP Industrial CI`, run `43044102410`, commit `a895eb88bc89c6b16408865388d5cfcbfb17967d` — concluído com sucesso.
- Etapas confirmadas: instalação determinística; auditoria estática; hash lock das telas aprovadas; type-check; lint; auditorias global, brutal e de interações; build; verificação do build; rotas; publicação do artefato.
- Artefato: `erp-ui-standardization-audit` (ID `13865828141`), gerado em 2026-11-11 15:01 UTC e inspecionado.
- Métricas: 244 arquivos analisados; 334 declarações de rota; 3 arquivos importam tokens compartilhados; 94 apresentam estilos locais; 208 possuem controles sem altura estática detectada.
- Limites: a análise é estática por regex; não comprova altura renderizada, responsividade, alinhamento, comportamento de negócio ou correspondência rota-componente. Essas verificações permanecem no backlog.


## UI-20261202 — Top Card azul e painéis flutuantes por módulo

- **Regressão confirmada:** `ERPHorizontalShell.tsx` calculava `pageIntro` mas não renderizava `PageIntroCard`; a home autenticada ficava sem o Top Card. O `PageIntroCard` exibia a arte como `<img>` sem ação, então clicar na imagem não abria painel.
- **Escopo compartilhado:** a falha da imagem afetava todas as rotas que usam o Top Card compartilhado; rotas com cabeçalho nativo permanecem fora do card para evitar duplicação.
- **Correção gravada:** shell restaura o Top Card antes do conteúdo; imagem vira botão acessível; clique abre o painel do setor correspondente. `ModuleTabletMenuModal` foi ampliado para 18 grupos de módulos.
- **Rotas:** 75 destinos únicos extraídos dos painéis foram cruzados com `AppEntryV2.tsx`; nenhum destino sem declaração encontrado. `verify-routes.mjs` agora valida esses destinos automaticamente.
- **Proteção anti-regressão:** manifesto atualizado para 225 itens e lock oficial atualizado para o shell, `PageIntroCard`, CSS do card e painel flutuante. O lock protege a versão nova; não impede revisões autorizadas.
- **Preservação:** `PublicIndustrialHome.tsx` e sua imagem estática aprovada de 2026-11-29 não foram alteradas.
- **Commits da revisão:** `5df045d`, `c9cfcd6`, `98d6569`, `d96e463`, `7106573`, `24e9d31`, `86611a5`, `0d6aa06`, `aa00e8d`.
- **Validação pendente:** Vercel retornou `build-rate-limit` no status do commit; o Preview consultado ainda estava executando um commit anterior. Não há aprovação de build para o HEAD mais recente, inspeção visual em navegador nem teste autenticado de clique nesta rodada.
- **Status:** IMPLEMENTAÇÃO REGISTRADA; QA/DEPLOYMENT ABERTO até executar `npm run verify:production`, confirmar Preview `READY` no HEAD atual e testar clique na home e em cada grupo de módulo.
