---
AUTORIDADE: Proprietário do SYSNQRA ERP INDUSTRIAL
DATA_REVISAO: 2026-12-04
REVISAO: REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
STATUS: ATIVO — FONTE OPERACIONAL DE CONTINUIDADE
REPOSITORIO: plushbeauty/ERPSistemaIndustrial
---

# REGISTRO MESTRE DE ENGENHARIA — SYSNQRA ERP INDUSTRIAL

> **Este arquivo é a memória operacional persistente do trabalho.** Antes de qualquer tarefa, toda IA, Copilot, Qoder, agente ou desenvolvedor deve ler este registro, `AGENTS.md`, `.github/copilot-instructions.md` e o Padrão Visual preservado. Ao terminar qualquer alteração, deve atualizar este registro e o cabeçalho da página/arquivo alterado no mesmo conjunto de commits. Não confiar na memória da conversa.

## 1. Regra permanente: nada pode ficar apenas na conversa

Uma entrega só existe quando está gravada em:
1. **Código:** implementação efetiva na página, componente, serviço, migration, rota ou asset correspondente.
2. **Cabeçalho da própria página/arquivo:** autor, data, revisão única, finalidade, status e resumo do que mudou.
3. **Este registro mestre:** item do histórico com arquivos, motivo, dependências, commit, validações e estado real.
4. **GitHub:** commit na branch de trabalho correta; PR quando a integração exigir revisão.
5. **Vercel/CI:** resultado do SHA exato, com logs e URL do Preview. READY isoladamente não prova funcionamento visual ou operacional.

Não declarar "feito", "gravado", "integrado" ou "funcionando" se faltar qualquer evidência necessária. Não registrar como concluído trabalho apenas planejado, código ainda em PR aberto ou build não executado.

## 2. Procedimento obrigatório antes de editar

- Confirmar repositório `plushbeauty/ERPSistemaIndustrial`, branch, SHA e deployment Vercel relacionado.
- Ler este arquivo, `AGENTS.md`, `.github/copilot-instructions.md` e o documento visual preservado.
- Consultar histórico Git, PRs abertos/fechados e branches com trabalho relevante. A branch `main` não é automaticamente a fonte da última tela aprovada.
- Comparar o código atual com o último commit aprovado conhecido e identificar alterações ainda não integradas.
- Mapear rota → menu → página → componentes → hooks/serviços → Supabase/RPC/Edge Function → tabelas → RLS → testes.
- Conferir o manifesto de telas oficiais antes de tocar em qualquer arquivo protegido. As 223 telas do manifesto atual são protegidas: não recalcular hashes, remover entradas ou enfraquecer locks para fazer build passar.
- Verificar assets/imagens existentes e preservar os arquivos aprovados; não substituir imagem por placeholder nem criar cópia com nome diferente sem necessidade.
- Registrar causa raiz e escopo antes de corrigir. Fazer mudanças pequenas e revisáveis.

## 3. Procedimento obrigatório depois de editar

Para cada arquivo alterado:
- Atualizar o cabeçalho existente sem apagar autoria, aprovação ou histórico anterior.
- Acrescentar revisão única, data real, finalidade e status honesto.
- No próprio arquivo de página, incluir resumo curto das mudanças da revisão quando a alteração for funcional/visual; não sobrescrever revisões anteriores.
- Atualizar a seção "Histórico de alterações" deste documento com caminho exato, comportamento anterior, comportamento corrigido, dependências, commit e evidências.
- Se houver rota/menu, registrar origem e destino e testar navegação direta, refresh e guard de permissão.
- Se houver imagem, registrar caminho do asset, dimensão/formato quando verificados, tela que a utiliza e texto alternativo.
- Se houver integração de dados, registrar tabelas/RPCs/Edge Functions reais, tenant scope, RLS e migrations relacionadas.
- Executar os gates aplicáveis; registrar comando, código de saída e SHA testado. Se não puder executar, marcar **NÃO EXECUTADO** e explicar o bloqueio.
- Conferir diff e telas protegidas para evitar regressões.
- Criar commit; aguardar CI e Vercel Preview; abrir e testar o Preview real. Não promover produção sem os requisitos e autorização previstos.

## 4. Modelo obrigatório de cabeçalho para páginas novas ou revisadas

Manter o padrão de comentário compatível com o arquivo (`/** ... */` em TS/TSX ou comentário equivalente):

```ts
/**
 * @AUTOR: FernandoSch
 * @DATA_REVISAO_APROVACAO: AAAA-MM-DD
 * @REVISAO: REV-NOME-DA-PAGINA-AAAAMMDD-NN
 * @FINALIDADE: Descrever objetivamente a finalidade operacional da tela.
 * @STATUS_APROVACAO: EM_VALIDACAO | APROVADO PELO PROPRIETARIO | BLOQUEADO
 * @REGISTRO_MUDANCAS: Resumo do que mudou nesta revisão e o motivo.
 * @CONTRATOS_PRESERVADOS: Rotas, permissões, Supabase, empresa_id/RLS e fluxos mantidos.
 */
```

Não declarar aprovação do proprietário sem aprovação explícita. Para telas oficiais congeladas, não editar cabeçalho/hash sem autorização específica e procedimento do lock.

## 5. Proteções técnicas e funcionais

- Preservar Supabase Auth, RBAC, RLS, isolamento multiempresa por `empresa_id` e `erp_current_empresa_id()`.
- Nunca usar `service_role` no browser; nunca inventar tabela, coluna, RPC, bucket ou dados reais.
- Não remover páginas, operações, trilhas de auditoria, migrations, policies, scripts de CI ou contratos para contornar erros.
- Não apagar telas antigas até comprovar ausência de imports, rotas, menus, deep links, referências em testes, manifesto e dependências de negócio.
- Não apagar documentos técnicos antes de inventariar conteúdo e referências. A solicitação do proprietário é consolidar a documentação, preservando o Padrão Visual; antes da remoção, migrar para este registro tudo que for necessário para continuidade, contratos e segurança. Git history não substitui instruções operacionais ativas.
- Não usar carrossel na abertura pública. A referência aprovada da Home é a imagem única `public/images/ImagemPrincipal/principal.png`; a navegação dos módulos deve abrir detalhe flutuante, não rolar a página.
- O login institucional deve ser apresentado como modal flutuante central quando aberto a partir da Home; preservar integralmente o contrato Supabase Auth.
- Não mostrar nome de organização/repositório GitHub como marca do produto. A marca visível é SYSNQRA ERP INDUSTRIAL.
- Preservar o shell horizontal e a barra inferior estilo Windows 11 aprovados, sem barras duplicadas ou elementos ocultos por CSS.

## 6. Referências de continuidade já identificadas

- Repositório: `plushbeauty/ERPSistemaIndustrial`.
- Projeto Vercel: `erp-sistema-industrial`, ID `prj_Dxf8Hg9DB2Jz70YJjxaktSn03ECc`, time `team_HQocQmxw6ctXcrLRfbbNEoMw`.
- Branch desta revisão: `chore/auditoria-global-loop-20261204`.
- HEAD observado no início desta revisão: `511c4d2f9b512ed21ffea53ede42da53bd88e139`.
- Preview observado no início desta revisão: `dpl_AhgTLWMPnBE2M9nyfJbMuNY5eqqH`, estado READY, branch `chore/auditoria-global-loop-20261204`. READY comprova apenas a conclusão do deploy, não os comportamentos descritos neste registro.
- Referência histórica da Home aprovada: deployment `5fd2Q8u6uRvmHY7vZLtmg6orhaHf`, commit `c568d59cb6c241655042576b1eb7369798202339`, branch `feat/moagem-reaproveitamento-it-ac-001-20261201`, imagem `public/images/ImagemPrincipal/principal.png`. Revalidar o conteúdo e o diff antes de transplantar.
- Manifesto atual: `scripts/telas-oficiais-manifest.json`, 223 telas. Não modificar os hashes por conveniência.
- Documento visual atualmente localizado nesta branch: `docs/visual-redesign-2026.md`. Confirmar se contém o padrão completo aprovado antes de qualquer limpeza documental; preservar o Padrão Visual do SYSNQRA.

## 7. Diagnóstico confirmado na branch `chore/auditoria-global-loop-20261204` em 2026-12-04

Estado lido diretamente no código do SHA `511c4d2f9b512ed21ffea53ede42da53bd88e139`:
- `src/PublicIndustrialHome.tsx`: a abertura usa imagem única `/images/ImagemPrincipal/principal.png`, mas `StaticHeroImage` não possui camada de hotspots; `openModule` define `selectedModule` e faz `scrollIntoView` para `#modulo-detalhe`, em vez de abrir janela flutuante. Portanto, a interação pedida não está implementada nesta branch.
- Planos: há dados de planos e seção pública, mas não foi comprovada a experiência aprovada de tiles com imagens e detalhes flutuantes; assets próprios dos planos ainda precisam ser inventariados.
- `src/AppBootstrap.tsx`: `/login` é tratado como rota pública própria e renderiza `LoginBootstrap`; `IndustrialLoginDirect` contém um layout `AuthFrame` de página inteira. O modal central ainda não está integrado nesta branch.
- `src/AppEntryV2.tsx`: contém o shell autenticado e o registro de muitas rotas lazy; alterações de shell/login devem ser avaliadas contra todos os consumidores.
- `package.json`: `build:vercel` chama `verify:production`, que executa muitos contratos e gates. Não simplificar essa cadeia.
- Vercel: deployment acima está READY; runtime errors observados na janela de 7 dias não apresentaram clusters. Isso não substitui a investigação de erros históricos de build nem os testes de UI.

## 8. Histórico de alterações e evidências

### REV-REGISTRO-MESTRE-ENGENHARIA-20261204-01
- Data: 2026-12-04.
- Branch/base: `chore/auditoria-global-loop-20261204` / `511c4d2f9b512ed21ffea53ede42da53bd88e139`.
- Arquivos de código auditados: `src/PublicIndustrialHome.tsx`, `src/AppBootstrap.tsx`, `src/IndustrialLoginDirect.tsx`, `src/AppEntryV2.tsx`, `package.json`, `scripts/verify-official-screens-lock.mjs`, `scripts/telas-oficiais-manifest.json`.
- Resultado: diagnóstico de Home, navegação de módulos e login registrado; nenhuma alteração funcional nesses arquivos nesta revisão.
- CI/type-check/lint/build local: **NÃO EXECUTADOS nesta sessão**; o conector GitHub/Vercel não fornece checkout local nem execução npm.
- Deploy de referência: READY antes desta alteração documental; novo deploy ainda precisa ser observado após o commit.
- Status: REGISTRO CRIADO; correções funcionais e limpeza documental pendentes.

## 9. Fila de execução — manter estado verdadeiro

| ID | Entrega | Estado | Critério para concluir |
|---|---|---|---|
| SYS-001 | Consolidar documentação e definir fonte única de continuidade | EM ANDAMENTO | Inventariar docs, migrar conhecimento necessário, preservar Padrão Visual, remover apenas artefatos sem dependências |
| SYS-002 | Restaurar Home aprovada e hotspots da imagem | PENDENTE | Comparar commit aprovado, manter imagem única e abrir modais reais de módulo por hotspots acessíveis |
| SYS-003 | Planos com imagens e detalhes flutuantes | PENDENTE | Assets versionados, cards de imagem, modal de detalhes, links/cadastro funcionais |
| SYS-004 | Login como modal central | PENDENTE | Login abre modal na Home, rotas/returnTo/guards preservados e Supabase Auth validado |
| SYS-005 | Catálogo e telas tablet por setor | PENDENTE | Auditar branches/PRs e integrar sem duplicar rotas ou perder contratos |
| SYS-006 | Auditoria funcional/visual de todas as rotas | PENDENTE | Matriz completa rota-menu-página-contrato-teste, sem omissões |
| SYS-007 | Corrigir todos os gates e erros Vercel | PENDENTE | Corrigir causa raiz por SHA, gates verdes e Preview real testado |
| SYS-008 | Auditoria e limpeza de telas/documentos legados | PENDENTE | Dependências, rotas, imports, histórico e locks conferidos antes de remoção |

Atualizar os estados acima somente com evidência. Acrescentar linhas de histórico em cada commit relevante; não apagar entradas antigas.


## 10. Revisão funcional da Home e governança documental — 2026-12-04

### REV-HOME-HOTSPOTS-MODAL-MODULOS-20261204-02
- Arquivo alterado: `src/PublicIndustrialHome.tsx`.
- Asset preservado: `public/images/ImagemPrincipal/principal.png`; nenhum carrossel foi reintroduzido.
- Implementação: oito hotspots sobre os cartões da arte (PCP, Qualidade, Estoque, Compras, Vendas, Expedição, RH e Relatórios); clique abre modal acessível com detalhes, fluxo e resultados; Esc/backdrop fecham e o foco retorna; removido o `scrollIntoView` como ação do clique.
- Rotas dos oito cartões conferidas no roteador `src/AppEntryV2.tsx`: `/pcp`, `/qualidade`, `/estoque`, `/compras`, `/vendas`, `/expedicao/portaria`, `/rh`, `/relatorios`.
- CSS novo: `src/styles/home-module-hotspots-20261204.css`.
- Lock oficial atualizado em ambos os contratos: `scripts/telas-oficiais-manifest.json` e a lista `oficiais` em `scripts/verify-official-screens-lock.mjs`. Hash Git blob da Home: `c5733072b1b33388117b5b806dae3c1f7f382d9b`. A atualização foi restrita à Home, por ordem explícita do proprietário; nenhum outro hash foi alterado.
- Commits: `5c74556b0574e19613e8c5806d1f8926a917ec27` (Home); `b56c54238e879176ec00ebe95136bbe7a70d59a6` (CSS); `b62785913064396f581ebc901f46d89d87f716c1` (import CSS); `9064497f5594cbe76bac1ddbb1c6a7c5424ca373` (manifesto); `ed9c0fe7abf3fc0199e6c35f5ab09b169a089c32` (lock executável).
- Falha CI observada no SHA `9064497f5594cbe76bac1ddbb1c6a7c5424ca373`: `verify:official-screens-lock` ainda continha o hash anterior em uma lista hardcoded separada; o manifesto sozinho não era suficiente. Corrigido no commit `ed9c0fe7`. O novo CI e o novo Preview ainda precisam confirmar o resultado.
- Último Preview após a correção do lock, no momento do registro: deployment `dpl_8e71a4ZxsHzS1Yhj6pktfp4LhHJG`, URL `https://erp-sistema-industrial-420n1plkz-plushbeauty.vercel.app`, estado QUEUED. Não declarar build validado.

### REV-PADRAO-VISUAL-SYSNQRA-OURO-2026-02
- Documento preservado e consolidado: `docs/visual-redesign-2026.md`.
- Conteúdo consolidado: paleta navy/teal, dimensões do shell e taskbar, controles 32px, raio 8px, hierarquia tipográfica compacta, ações azul/teal, Home com arte única, modal de módulos/login, tablets por setor e WCAG 2.2 AA.
- Commit: `f0b2fccef0b8bac1be0074cc7a207c5cad50769f`.
- Instruções permanentes atualizadas: `AGENTS.md` commit `22f06471952569665ba78da0f3cbf129223353b4`; `.github/copilot-instructions.md` commit `f0c5978f1b169c8a25f7436b9c39db149ba41493`. Ambas exigem consultar este registro e gravar a revisão na própria página e neste histórico.

### Inventário de documentação para limpeza solicitada
- Inventário recursivo desta branch encontrou **171 itens** sob `docs/`, entre arquivos e diretórios.
- A árvore contém documentos antigos de arquitetura, auditoria, erros/backlog, matrizes de rota/teste, instruções de banco, SQL auxiliar e arquivos Vue legados arquivados.
- O proprietário ordenou remover a documentação antiga, preservando o Padrão Visual e este registro operacional. A limpeza ainda não foi executada: antes de excluir, concluir a consolidação das informações de segurança, contratos de banco, pendências, aprovações e evidências que ainda não foram resumidas aqui. Não apagar migrations ativas em `supabase/migrations`, scripts de CI, manifestos, políticas ou código-fonte.
- Referências de continuidade encontradas nos documentos antigos:
  - Auditoria estática anterior: 392 declarações de rota; 243 fontes de página em `src/pages`; 223 telas no manifesto oficial.
  - Auditoria visual anterior: 105 arquivos com estilos locais detectados e 231 arquivos com controles sem altura estática detectável; são alertas heurísticos, não falhas visuais comprovadas.
  - Backlog de 2026-12-04 aponta reconciliação da branch `main`: run 47396388869 falhou no lock por páginas sem alcançabilidade e hashes divergentes em `FormFichaTecnica.tsx` e `ModuloCadastroProdutos.tsx`; não recalcular esses hashes.
  - Run 47391147690 registrou `EISDIR` no resolvedor de imports lazy; PR #354 está aberto e deve ser avaliado contra a branch-base antes de integrar.
  - Run 47399144458 teve sucesso no SHA `2f6e4a55264231e329c35af4b77ff150fbf51ff9`; é evidência daquele SHA, não do HEAD atual.
  - PRs relevantes consultados em 2026-12-04: #331 (Home hotspots, draft), #338 (Home aprovada/lock), #352 (tablets, draft), #353 (login modal/tela teste, draft), #349 (PCP/MES), #354 (lazy imports) e #275 (Planos/cadastro). Todos estavam abertos e não mesclados no momento da consulta; suas bases são diferentes e não podem ser mescladas em lote sem reavaliar diffs/dependências.
- Assets existentes em `public/images` no inventário atual: 16 arquivos; a imagem principal está presente. Não foram encontrados assets próprios por plano Start/Industrial/Enterprise nem imagens de cada módulo em `public/images/tela-principal/modulos`; as pastas criadas no PR #331 tinham apenas placeholders. O acervo pesquisado na Library trouxe capturas de Cadastro de Produto, não as artes dos planos. Não inventar ou substituir por imagens fictícias; localizar os originais enviados antes de concluir os tiles de planos.

### Estado após esta revisão
- Home: código corrigido e commitado; validação CI/Preview pendente após a correção do lock hardcoded.
- Planos com imagens próprias: pendente por ausência de assets confirmados.
- Login modal central: pendente; PR #353 contém uma tentativa ainda não integrada.
- Tablets por setor: pendente de integração e validação; PR #352 draft.
- Auditoria completa de 392 rotas e testes autenticados: pendente.
- Limpeza de 171 itens de documentação: pendente de consolidação final e execução controlada.


### Consolidação e limpeza documental — execução 2026-12-04
- Ordem do proprietário executada na branch `chore/auditoria-global-loop-20261204`: removida a documentação histórica dispersa da árvore atual; preservados somente `docs/visual-redesign-2026.md` e este registro mestre.
- Commit de consolidação: `0998fbbeb199a96b486446b23d8d932ee90c6a8e`; 142 arquivos documentais removidos e diretórios vazios eliminados. O histórico Git anterior permanece disponível nos commits antigos; os arquivos removidos não são mais referências ativas nesta branch.
- SQL auxiliar somente leitura preservado fora de `docs/`: `supabase/diagnosticos/VERIFICACAO-POS-MIGRATIONS-20261204.sql` (commit `2d2275b83c2057c493e6bab52e4475a17ddb9479`).
- SQL de função ainda não aplicada preservado fora de `docs/`: `supabase/rascunhos/erp_scan_barcode_metadata-nao-aplicado.sql` (commit `910e1053ea1f0b07943bde8bcfce8283c36f9ab1`). Não foi movido para migrations nem executado.
- README atualizado com links para as duas fontes de documentação ativas; commit `51a6902bc12d06aadebc2faee61018382f6e1d70`.
- A limpeza não removeu migrations, Edge Functions, policies, scripts de CI, manifestos, código ou dados do Supabase.


## 11. Login modal e Tela de Teste — revisão 2026-12-04

### REV-HOME-HOTSPOTS-LOGIN-MODAL-20261204-03
- Arquivo: `src/PublicIndustrialHome.tsx`; a Home agora também abre o login como modal central.
- O modal reutiliza `IndustrialLoginDirect` e mantém o fluxo existente do Supabase Auth, `returnTo` e modo Master. Não foi criado formulário paralelo nem autenticação simulada.
- A rota direta `/login` passa a carregar a Home com o modal aberto; o botão "Entrar" na Home abre o mesmo modal. Esc, backdrop, foco inicial, ciclo de Tab e restauração de foco estão implementados.
- CSS: `src/styles/industrial-login-modal.css`, com paleta navy/teal e raios ajustados ao Padrão Ouro.
- Commits: `a5a9809e0328c764c892cc3e43625da03a715036` (Home); `18761fa8eecfe1341acfb28d4f59804ad92c3b49` (AppBootstrap /login); `879381b0f4ca8a57a8b749b365c31fd23a876cab` (CSS); `a377373755a4996c0f71abd7221c1b07dcbede6f` (revisão do CSS).
- O lock da Home foi atualizado nos dois contratos com SHA Git blob `c2e0f94ee01af3145071828c4eaa0a57f88b2e71`; commits `2974e5394da8c9d803b50e4349363cf0d2eeb390` (manifesto) e `2c048537f036807c94b32cb8895bf74928c1633e` (lock fixo).

### REV-TELA-TESTE-CADASTRO-PRODUTO-20261204-02
- Nova página: `src/pages/CadastroProdutoDemo.tsx`; CSS: `src/styles/cadastro-produto-demo.css`.
- Rota pública: `/tela-teste-cadastro-produto`, registrada em `src/AppEntryV2.tsx` e `src/AppBootstrap.tsx`; botão "Tela de Teste" adicionado ao topo público.
- A página é explicitamente uma demonstração visual isolada, não persiste dados e não chama Supabase. Removidos nomes Plastibor e CNPJs fictícios; campos de exemplo sensíveis usam placeholders.
- Commits: `0ca09db03c13f671eee9238b3d9dd558524e5b8f` (página); `14abf7e462158b56228fa170e250d0b4f305c7d9` (CSS); `54cd8a7e3cdbe172ff1498c6dc1ffc8bb94b16c4` (revisão CSS); `674313376df76dde0d8fe082a5e52593f095e75a` (cabeçalho); `6bf2b75c96d6352ffab13eb8c720b4ece729ecc5` (rota).
- Página registrada no manifesto de aprovação com SHA `87e830b8d07d59bea804267f57c66fe202894d41`; commit `9348c10e7514d426100a3d3344feb5ee2b9cfc27`.
- O campo `totalTelas` do manifesto estava inconsistente (223 declarado, 279 registros reais); foi corrigido para 280 após inclusão da nova página. A contagem correta de entradas inclui páginas, features, módulos, componentes e arquivos críticos de UI, não apenas arquivos `src/pages`.
- O resumo do lock foi ajustado para informar separadamente as entradas com hash do manifesto e os 26 locks críticos redundantes; commit `05a385b6c2543fb8d73fe706b16ad57b0bfd7904`.
- **CI e Vercel para estes commits: NÃO EXECUTADOS AINDA**; a validação READY do commit anterior `b95166a` não cobre estas alterações.

## 12. Pendências Vercel encontradas no build READY anterior
- Build do commit `b95166a97234a12e38af68469012e61eff5c5523`: READY após 3 minutos; GitHub Actions Production Gate também PASS.
- Preview protegido por Vercel Authentication: a leitura externa redirecionou para login Vercel. Proteção não foi desabilitada. Sem sessão autenticada do proprietário, a validação visual/interativa do navegador permanece pendente.
- Runtime logs filtrados por erro/fatal para o deployment READY: nenhum log encontrado no intervalo consultado.
- Aviso de build: `src/styles/industrial-public-restoration.css` referencia `/images/sgq/sgq-erp-dashboard.png`, asset inexistente no repositório. O arquivo CSS contém apenas seletores legados `.home-v2`; a busca por referências de markup encontrou apenas imports de CSS, sem uso da classe em páginas. Corrigir removendo o CSS legado e seu import, após conferir os imports globais.
- Aviso npm: configuração `cache-dir` desconhecida/depreciada. Não bloqueou o build.
- ESLint: warnings de variáveis/imports não usados em páginas existentes; não bloquearam o build. Não tratar warnings como erros nem aplicar Find/Replace global.


## 13. Correção do gate após migração do login para modal — 2026-12-04
- O deployment `dpl_5XfBXNogEmPgzTPam97BkxruS7sv` (commit `18761fa8eecfe1341acfb28d4f59804ad92c3b49`) falhou em `verify:approved-ui-lock`, porque o teste antigo exigia `IndustrialLoginDirect` dentro de `AppBootstrap` (arquitetura de página inteira).
- A falha não foi causada por remoção do Supabase Auth; o componente `IndustrialLoginDirect` foi movido para o modal da Home, e o gate `AccessGate` continuou consultando `supabase.auth.getSession()`.
- O teste foi corrigido de forma semântica: agora exige `/login` → Home + modal acessível, `returnTo`, modo Master, `signInWithPassword`, `AccessGate` e sessão Supabase. Também verifica a rota pública da Tela de Teste e sua declaração de não persistência. Não removeu nenhuma verificação de segurança.
- Arquivo alterado: `scripts/verify-approved-ui-lock.mjs`; commit `dd1b1eb4eb8d01037b41d6fea4fa15bac32ba0ed`.
- CI e novo Preview para o commit corretivo: aguardando execução; não marcar como aprovado até ambos terminarem.


## 14. Correção do import da Tela de Teste — 2026-12-04
- Deployment `dpl_7ZH9KtEkHRTgYMobtuTqTqbNJutu`, commit `a5a9809e0328c764c892cc3e43625da03a715036`, falhou no gate `verify:lazy-imports`: a página `src/pages/CadastroProdutoDemo.tsx` importava `./cadastro-produto-demo.css`, mas o CSS foi versionado em `src/styles/cadastro-produto-demo.css`.
- Corrigido o caminho relativo para `../styles/cadastro-produto-demo.css`; cabeçalho da página avançado para `REV-TELA-TESTE-CADASTRO-PRODUTO-20261204-03`.
- Hash Git blob atualizado no manifesto para `ddec946cfb518edb6db43e5d3330de63cc649a53`; commits `d8c767007bf979913ab303e63268ad1329e6e98b` (caminho) e `e9a9cfb4559d16210b19d2f96e0fc885c96cb215` (cabeçalho), manifesto `856e50d70b86b4b027a2ed8dd5061503ee247354` e `3f90c1a7212f4056b976f081ff1447a49916bd96`.
- Nenhuma alteração no banco, Supabase ou regras de negócio. O CI e o Preview do HEAD atual precisam reexecutar todos os gates.

### Nota de continuidade — bootstrap da sessão
- Commit `bfc13889cfa5b40b37847eec1c53b091f6066d00` acrescentou `LoginBootstrap` que aguarda `supabase.auth.getSession()` antes de montar a Home com modal em `/login`. Manter essa leitura de sessão; não simplificar para montar a Home sem bootstrap.


## 15. Estado de CI e bloqueio de publicação Vercel — 2026-12-04
- Production Gate GitHub Actions no commit `b1c65d53fd1bf96b1cb8b3bd80a579ee0285e600`: **PASS** em todas as etapas, incluindo TypeScript, ESLint, auditorias, lazy imports, build de produção, rotas, tablets, shell, locks e segurança.
- A tentativa de criar um Preview explícito para esse SHA retornou Vercel API `402 payment_required`: limite `api-deployments-free-per-day` excedido (mais de 100 deploys; retry informado em 24 horas).
- Fallback CLI foi verificado; este ambiente não possui Vercel CLI nem checkout local do repositório. Nenhuma configuração de cobrança/limite foi alterada.
- Último deployment Vercel READY validado: SHA `b95166a97234a12e38af68469012e61eff5c5523`, URL `https://erp-sistema-industrial-1k170ltx8-plushbeauty.vercel.app`; ele não contém as alterações de login/modal e Tela de Teste feitas depois.
- Deployments posteriores falharam antes da correção: `18761fa` por contrato antigo do LoginBootstrap; `a5a9809` por import CSS incorreto da Tela de Teste. Os dois problemas foram corrigidos em commits posteriores e passaram no CI do SHA `b1c65d5`.
- **Ação necessária do proprietário:** resolver o limite/capacidade Vercel na conta/equipe ou aguardar o período informado; depois disparar um Preview para o HEAD atual. Não tentar contornar o limite por outra equipe/conta.
- Estado honesto: CI atual verde; Preview do HEAD atual não publicado por limite da plataforma; validação visual/interativa em deployment atual continua pendente.


## 16. Integração Fiscal IBS/CBS e endurecimento RLS — 2026-12-04/05
- A página `src/pages/FiscalIbsCbsScreen.tsx` e a migração IBS/CBS já existiam no branch, mas a página estava órfã: não havia import/rota no `AppEntryV2` nem link na `FiscalSidebar`.
- Integração concluída: rota autenticada `/pageprincipal/fiscal/ibs-cbs`, alias `/fiscal/ibs-cbs`, item "IBS/CBS · NT 2026.005" na navegação Fiscal e gate `QualityPlanGate` (plano DIAMANTE) + `ModulePermissionGate('finance.read')`.
- Arquivos/commits: `src/AppEntryV2.tsx` `52cdb234145199271ab45a53a24b3cc402f35859`; `src/components/fiscal/FiscalSidebar.tsx` `01454312dd137bcc6e0623aae59274adf80fde08`; página com carimbo `REV-FISCAL-IBS-CBS-NT2026005-20261204-03` `0687b2f5a4db619f543fd5c16cfc3d03becaec1a`; manifesto com 281 entradas `14863ce670677bcf64b5996769f7b1d6810e9c17`; gate de regressão `068c17f55cc1874f25098c0f98e1bd9b4c0d089f`.
- A migração `20261204175210_fiscal_ibs_cbs_nt_2026_005_20261204.sql` corresponde à migração já aplicada no Supabase remoto (versão `20261204175210`); permanece versionada no repositório, sem reaplicação.
- Auditoria do Supabase remoto confirmou que `erp_fiscal_documentos` e os campos IBS/CBS existem e que as policies de leitura/escrita exigem `finance.read/create/update`; `erp_produtos` exige `products.read/update`.
- Encontrada policy permissiva antiga `erp_empresas_update` que aceitava qualquer usuário da mesma empresa sem permissão explícita. Criada policy RESTRICTIVE `erp_empresas_update_permission_gate`: exige `companies.update` e empresa ativa, ou bypass Master por `erp_is_master()`. A permissão `companies.update` está atribuída ao papel ADMIN; Master é reconhecido pela função central.
- Migração aplicada no Supabase pelo fluxo de migrações, sucesso confirmado; versão registrada pelo Supabase: `20261205005418`. Arquivo no repositório renomeado para `supabase/migrations/20261205005418_erp_empresas_update_requires_companies_update.sql` para manter a mesma versão; commits de criação/renomeação `16bfc4af9dbfb3a7d9556ea184d9929deeba8a75`, `21160c6aac78fcf7883bbaca038ce7f12a238924`, remoção do nome local divergente `28e4e495c2458ec218e199aa4efb28b381005ad1`.
- O status da página continua **EM VALIDAÇÃO; NÃO HOMOLOGADA**. A rota foi integrada e protegida; a validação visual e funcional final depende de Preview Vercel novo, atualmente bloqueado pelo limite diário da plataforma.


## 17. Central de Engenharia — ciclo contínuo de conclusão (2026-12-06)
- Ordem do proprietário: criar/usar uma página interna para a engenharia acompanhar tudo que falta, conferir cada item e repetir correção/testes até concluir, sem depender de relatórios explicativos na conversa.
- Reconciliação do código: a página já existe em `src/pages/CentralEvolucao.tsx`, com rota `/pageprincipal/administracao/central-evolucao`, menu `Central de Evolução` (nível mínimo 8), filtros, histórico por evento, resumo via RPC e relatório A4. Não criar uma segunda página nem duplicar menu.
- Base de trabalho: PR #361, branch `chore/auditoria-global-loop-20261204`, SHA base `d5e567de74e92f1f0ad58f37d92b1f91afff1f71`; PR ainda aberta/não integrada no momento da criação desta branch.
- Branch de execução: `feat/central-engenharia-loop-pr361-20261206`.
- Migration adicionada: `supabase/migrations/20261206225052_erp_central_engenharia_loop_v1.sql`; inclui 20 itens idempotentes LOOP-001 a LOOP-020 cobrindo PR #361, limpeza segura, Home, hotspots, login, shell, rotas, RBAC, PCP/MRP, MES/terminal, Estoque, Financeiro, Fiscal IBS/CBS, tablets, testes, CI, Preview, documentação e reconciliação de requisitos anteriores.
- A migration usa as tabelas/RPCs/RLS existentes e mantém `empresa_id NULL` para tarefas globais do produto. Não cria policy permissiva nem altera tabelas de negócio.
- Documentos persistentes:
  - `docs/superpowers/specs/2026-12-06-central-engenharia-loop-design.md`
  - `docs/superpowers/plans/2026-12-06-central-engenharia-loop.md`
- Commits desta etapa: migration `ce9ec0e84556319962d5cc67fc5ddc1b1d55fd75`; design `cc6cefe26e011c5a473263c07aed02a57484e780`; plano `2337a2243154abeb8ce1b068a3bd23f79da04e05`.
- **Estado honesto:** arquivos versionados na branch; migration ainda NÃO aplicada/confirmada no Supabase; testes locais, GitHub Actions do novo HEAD, Vercel Preview e runtime ainda NÃO executados/confirmados. Os 20 itens permanecem pendentes/em andamento no banco até aplicação e validação.
- Regra de operação: nenhum item recebe status concluído sem causa raiz corrigida, evidência, teste correspondente e revisão do diff; bloqueios externos devem ser marcados como bloqueados, nunca concluídos artificialmente.


### Verificação de aplicação da Central de Engenharia — 2026-12-06
- Projeto Supabase conferido: `zsklkydlawgvwgnvxwwx`, estado `ACTIVE_HEALTHY`.
- Migration aplicada via Supabase MCP e registrada no banco como versão `20261206225052`, nome `erp_central_engenharia_loop_v1`.
- Arquivo canônico alinhado ao registro remoto: `supabase/migrations/20261206225052_erp_central_engenharia_loop_v1.sql`.
- Consulta de verificação pós-aplicação: 20 tarefas LOOP-001..020; 1 em andamento, 19 pendentes, 0 concluídas. Os status são intencionais; não há visto sem evidência.
- PR de execução: #362, draft, base dependente da PR #361. URL: https://github.com/plushbeauty/ERPSistemaIndustrial/pull/362.
- SHA mais recente consultado: `0c4a4a28414147bf801bc8d7cc6b9116f9fcf2b4`.
- GitHub Actions run `47712617349`: `ERP Industrial CI`, ainda `in_progress` no último polling; instalação determinística em execução.
- Status Vercel do mesmo SHA: `pending`, deployment `2hGuMb3udfv1fPfqJcjtj3YeGsSZ`; ainda não declarar READY.


### Verificação pós-restauração e alinhamento de migrations — 2026-12-06
- SHA validado: `8cb8019edf709febc43b58311a6492db4956d5c7`.
- GitHub Actions run `47715722233`: SUCCESS; type-check, ESLint, auditorias, lazy imports, SQL contract, build, rotas e locks oficiais passaram.
- Vercel Preview `dpl_ECQavYcvXuk5jjuRQYFBPtGS5toG`: READY.
- Rota `/pageprincipal/administracao/central-evolucao`: HTTP 200. Logs runtime error/fatal consultados: nenhum registro.
- Tela protegida `src/pages/CentralEvolucao.tsx` restaurada ao blob/hash aprovado `537650f5ea58c02cc516ff30c1360db86776721c`; lock passou sem recalcular manifesto.
- Migration de evidência renomeada atomicamente para corresponder ao histórico remoto: `supabase/migrations/20261206231657_erp_central_evolucao_evidencia_obrigatoria.sql`; migration version `20261206231657`.
- RPC `erp_central_evolucao_mudar_situacao` continua SECURITY INVOKER, mantém grants e RLS existentes e rejeita conclusão sem evidência. Teste SQL não mutável passou.
- 20 itens LOOP-001..020 persistidos; 1 em andamento, 19 pendentes, 0 concluídos.
- Matriz de testes restaurada/atualizada em `docs/engineering/TEST_MATRIX.md`. A matriz explicita que não há script `test` no package e que os testes de integração dependem de ambiente de teste; CI verde não prova os cenários manuais.
- PR #362 continua draft e depende da PR #361; nenhuma integração em main.
