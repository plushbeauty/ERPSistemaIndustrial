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


## REV-AUDITORIA-GLOBAL-SYSNQRA-20261204-01 — Registro documental

- **Concluído:** criado `docs/erp-standardization/AUDITORIA-GLOBAL-SYSNQRA.md` com governança, ciclo LOOP, critérios de aceite, fases, inventário de domínios, política de preservação e registro de revisões.
- **Concluído:** consolidado `docs/erp-standardization/LOOP.md` como ponto de entrada para o documento mestre.
- **Branch:** `chore/auditoria-global-loop-20261204`.
- **Commits:** `aa576b64fe258528dde15218e04bcd9f4629d200` (documento mestre); `24753ebaabf6b46cfab69006f15102173a62bd8c` (LOOP único).
- **Validação:** conteúdo criado/atualizado via GitHub e branch confirmada. Build, type-check, testes, inventário de rotas, protótipo e auditoria de páginas NÃO executados nesta etapa.
- **Limites:** não foi apagado nenhum documento ou módulo de auditoria. A exclusão indiscriminada poderia remover auditorias funcionais, trilhas de auditoria, scripts CI, migrations e políticas de segurança. A classificação e remoção apenas de documentos temporários substituídos permanecem pendentes em GLOB-003/GLOB-004.
- **Não declarar:** nenhuma página ERP ou etapa de auditoria funcional está concluída.


## REV-HOME-IMAGEM-UNICA-20261204-01 — correções aplicadas, aguardando CI
- Restaurada a implementação da home pública do commit de referência `c568d59cb6c241655042576b1eb7369798202339`, com metadados da revisão atualizados.
- Reintroduzida a imagem aprovada em `public/images/ImagemPrincipal/principal.png`.
- Atualizado o contrato da home para verificar a arte única e bloquear retorno de carrossel/temporizador.
- Atualizados o manifesto e o lock oficial com o hash da revisão, mantendo as travas habilitadas.
- Removido somente o texto bloqueado dos comentários de `FormFichaTecnica.tsx`; nenhuma lógica de negócio alterada.
- Execução local de npm scripts não disponível nesta sessão; validação pendente pelo CI/Vercel após o commit global.


## REV-RECUPERACAO-BUILD-PCP-20261204-01 — correções submetidas, aguardando CI
- Corrigido o erro de sintaxe no cabeçalho de `ModuloCadastroProdutos.tsx` e sincronizado o manifesto oficial desse arquivo.
- Corrigida a expressão de endpoint e o nome do CSV no controlador de Capacidade Fabril.
- Removido texto espúrio do controlador de Programação Finita.
- Reescritas as áreas JSX incompletas de Controle de Moagem/Mistura, Troca de Molde/Setup e Inspeção de Processo, mantendo handlers e integrações Supabase existentes.
- Restauradas versões funcionais com permissão/isolamento preservados para Explosão MRP, Ordens de Produção, MES, Cadastro de Moldes e Terminal de Máquina.
- Validação ainda pendente no Vercel; não declarar build aprovado até READY.


## REV-RECUPERACAO-LINT-20261204-02 — correções submetidas, aguardando CI
- Reconectadas as entradas de Comercial, Compras e Estoque às páginas canônicas já existentes com gates sales.read, purchases.read e export default preservados.
- Reconstruídas as áreas JSX de Ordens de Serviço, Moagem/Mistura e Setup SMED; corrigida a interpolação de exportação da Capacidade Fabril.
- Aguardando novo resultado do Vercel para identificar o próximo gate sem desativar validações.


## REV-MOAGEM-MISTURA-SINTAXE-20261204-01
- Corrigida a declaração duplicada/incompleta do handler de confirmação da mistura rastreável, preservando a RPC `erp_prod_criar_mistura_rastreavel` e as validações de 100% da composição.
- O preview anterior isolou este como o último erro de parsing do lint; aguardar o novo ciclo para confirmar os gates seguintes.
