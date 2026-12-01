# Auditoria de referências ERP — 2026-11-29

## Escopo e método

Leitura via GitHub API de README, árvore de pastas, metadados/licenças disponíveis e amostras de código listadas por projeto. Isto é uma auditoria comparativa de amostra, não revisão de todos os arquivos dos cinco repositórios nem aprovação para copiar código. Data: 29/11/2026 (America/Sao_Paulo).

Foram examinados 12 arquivos de código/configuração explicitamente listados abaixo, os 5 READMEs e árvores de diretórios dos projetos. Também foram consultadas informações de licença/metadados quando disponíveis.

## Projetos

### LivreOS

- Link e branch observados: https://github.com/viniciusvams/LivreOS (main), acessado em 29/11/2026.
- Leitura: `README.md`, árvore raiz e pastas de modelos/views; `LivreOS-Vercel/app/Models/Produto.php`; `LICENSE`.
- Módulos encontrados: produtos, categorias, estoque/depósitos, composições, fornecedores, variações, pedidos/vendas, OS/serviços e financeiro.
- Padrões aproveitáveis como referência: produto reúne SKU/EAN, unidade, dimensões, tributação, estoque mínimo/máximo, composição e relacionamentos; casts explícitos e soft delete; README descreve fluxo de OS com etapas, filtros e paginação.
- Licença: AGPL-3.0 confirmada no arquivo LICENSE e cabeçalho do modelo. Não copiar trechos sem analisar obrigações AGPL, especialmente distribuição/uso em serviço de rede.
- Comparação SYSNQRA: útil para checklist de cadastro industrial e composição; manter os modelos de dados e contratos próprios do SYSNQRA.
- Recomendação: validar campos equivalentes contra esquema Supabase antes de propor controles; não adicionar colunas por analogia.

### open-erp

- Link e branch observados: https://github.com/Purple-Stock/open-erp (main), acessado em 29/11/2026.
- Leitura: `README.md`, árvores de `app/models`, `app/controllers`, `app/views`; `app/models/product.rb`, `app/models/stock.rb`, `app/controllers/stocks_controller.rb`, `app/controllers/products_controller.rb`, `LICENSE`.
- Módulos encontrados: produtos, compras, vendas, produção, estoque, etiquetas/QR, relatórios e integração Bling.
- Padrões observados: `acts_as_tenant`, filtros por conta/tenant, includes para reduzir N+1, Pagy e exportação CSV; cadastro de produto ligado a estoque, produção e vendas.
- Achado de segurança na amostra: `ProductsController` declara `skip_before_action :verify_authenticity_token` para o controlador inteiro; o índice de etiquetas também consulta produtos ativos sem filtro explícito de conta. Não aproveitar esse padrão sem corrigir/entender o contexto.
- Licença: MIT confirmada em `LICENSE`.
- Comparação SYSNQRA: paginação e escopo de tenant são padrões úteis; o SYSNQRA já usa `empresa_id` e `fetchAllPages` nas rotinas auditadas, com um caso de catálogo sem paginação apontado abaixo.
- Recomendação: manter defesa multiempresa em cada consulta e ações mutáveis protegidas contra CSRF; verificar tenant em exportações e endpoints auxiliares.

### f2u-erp

- Link e branch observados: https://github.com/MarcusTechs/f2u-erp (main), acessado em 29/11/2026.
- Leitura: `README.md`, árvore raiz; `core.php`, `views.php`, `LICENSE`.
- Módulos encontrados: dashboard, PDV, vendas/NF-e, clientes, produtos, estoque, orçamentos, relatórios e configurações; modelo de lote tem validade, quantidade, custo, fornecedor e NF de compra.
- Padrões observados: declaração estrita de tipos, SQL com PDO e separação nominal entre core e views (apesar da implementação concentrada em arquivos grandes).
- Achado de segurança na amostra: `core.php` traz credenciais/chaves de fallback explicitamente marcadas para troca. Não reutilizar valores nem padrão de segredo fixo em produção.
- Licença: MIT confirmada em `LICENSE`.
- Comparação SYSNQRA: lote como unidade de rastreamento tem campos operacionais pertinentes; a implementação monolítica e os fallbacks de segredo não são referência para a arquitetura SYSNQRA.
- Recomendação: segredos exclusivamente no ambiente, validação de ambiente antes do deploy e domínios/componentes separados.

### ERPsb

- Link e branch observados: https://github.com/inematds/ERPsb (main), acessado em 29/11/2026.
- Leitura: `README.md`, árvores `src/modules` e `prisma`; `prisma/schema.prisma`, `src/modules/estoque/estoque.schema.ts`, `src/modules/estoque/estoque.service.ts`.
- Módulos encontrados: cadastros, estoque, financeiro, fiscal, vendas e WhatsApp; entidades de tenant, movimentos e produtos no schema Prisma.
- Padrões observados: schemas Zod para validar entradas, tenant ID explícito nas queries, paginação por `skip/take`, retorno de total/página e índices/relacionamentos declarados no Prisma.
- Limite/risco na amostra: `registrarSaidaVenda` cria movimentos em paralelo com `Promise.all`; não se observou transação nessa função. O serviço depende do chamador para validar que produto e venda pertencem ao tenant.
- Licença: MIT indicada nos metadados/README consultados; confirmar arquivo de licença vigente antes de qualquer reutilização.
- Comparação SYSNQRA: boa referência para schema de validação e contrato de paginação; não copiar serviço sem transação e validação de vínculos multiempresa.
- Recomendação: transação para movimentos compostos, validar relações no servidor e preservar tenant em todas as relações.

### iDempiereLBR

- Link e branch observados: https://github.com/idempierelbr/idempierelbr (master; `main` não existe), acessado em 29/11/2026.
- Leitura: `README.md`, árvore raiz, `org.idempierelbr.nfe/pom.xml`, pacote `org.idempierelbr.nfe.model` e `NFTaxProvider.java`.
- Módulos encontrados na árvore: localização fiscal brasileira, NF-e, NFS-e, MDF-e, SPED, RTC/tributos, documentos em aberto e CNAB240 por banco.
- Padrão técnico observado: provider fiscal plugável ligado a modelos de documento/linhas/impostos e cálculo explícito com `BigDecimal`; retorno de falha propagado quando cálculo ou persistência não conclui.
- Licença: não foi localizado `LICENSE` na raiz consultada. O README contém indicação/badge GPL-2.0, mas isso não substitui confirmação dos direitos por módulo. Não copiar código; fazer revisão jurídica/licenças dos subprojetos antes de qualquer reutilização.
- Comparação SYSNQRA: serve como referência de cobertura fiscal brasileira e separação por providers; não implica compatibilidade de contratos com as RPCs fiscais do SYSNQRA.
- Recomendação: usar apenas como checklist de campos/fluxos e confirmar licença de cada bundle antes de qualquer dependência.

## Auditoria dos arquivos SYSNQRA solicitados

Arquivos locais lidos: `src/pages/EstoqueCurvaABC.tsx`, `src/pages/EstoqueEtiquetas.tsx` e `src/pages/EstoqueRastreabilidadeLotes.tsx`.

- **Curva ABC:** chama `erp_current_empresa_id`, filtra `empresa_id` e usa `fetchAllPages` para produtos, saldos e custos. Escolhe o primeiro custo por produto após ordenar por `created_at` decrescente. Risco: empate de `created_at` não tem critério secundário; validação da coluna/RPC e precisão do valor dependem do contrato existente. Erros aparecem em `role=alert`.
- **Etiquetas:** identifica usuário/empresa e filtra produtos ativos por `empresa_id`, mas usa uma consulta única sem `fetchAllPages`/limite explícito. Catálogos grandes podem ser truncados pelo limite padrão do PostgREST. Geração ZPL ocorre no cliente e comunica corretamente que não aciona a impressora.
- **Rastreabilidade:** escopo multiempresa via `erp_current_empresa_id`; pagina as consultas e expõe falhas parciais como pendências. Exibe relações de lote, componente, OP, pedido, cliente e retenção existentes, sem inferir vínculos ausentes. Riscos que exigem confirmação do contrato do banco: a seleção da genealogia compara somente código de lote, não produto; a expansão para destinos segue somente um nível de lote; e os vínculos de componente são procurados pelo ID do lote de rastreio, que deve ser confirmado contra FK/tabela de origem.
- Não foi feita consulta ao Supabase de produção; nenhum schema, RPC, FK ou política RLS foi alterado nesta auditoria.
- Não há prova suficiente nesta leitura para afirmar integridade ponta a ponta dos lotes nem o comportamento de RLS; isso depende da definição SQL das tabelas, constraints, RPCs e políticas.

## Matriz de melhorias recomendadas

| Prioridade | Área | Ação candidata | Proteção/critério de aceite |
| --- | --- | --- | --- |
| P1 | Etiquetas | Paginar produtos e mostrar total carregado | Preservar filtro da empresa; testar catálogo acima do limite PostgREST |
| P1 | Genealogia | Fazer vínculo com identificador de lote estável e expandir cadeia com ciclo/limite | Só após validar FKs, dados históricos e contratos Supabase; sem inferir elo |
| P1 | Multiempresa | Revisar tenant em mutações de venda/estoque e vínculos cruzados | Verificar RPC/RLS existente; não alterar contratos autorizados |
| P2 | Curva ABC | Ordenação determinística de custo e tratamento de custo ausente/negativo | Manter semântica financeira aprovada; validar com casos de dados reais anonimizados |
| P2 | UI/tabelas | Estados vazios, paginação, alinhamento numérico e ações compactas | Aplicar tokens do Padrão Ouro sem tocar telas protegidas |
| P2 | Compras/recebimento | Checklist de fornecedor, pedido, documento, lote, inspeção e divergência | Adicionar só controles já cobertos pelo schema/RPC atual |
| P3 | Referências fiscais | Checklist de impostos/documentos e provedor fiscal desacoplado | Sem reutilizar código de licença incerta ou mudar RPCs fiscais |

## Decisão de implementação

Esta leitura fundamenta recomendações, não autorização para copiar código ou alterar contratos. A mudança de home e os lotes locais do dia estão em branches de trabalho separadas e serão validados/submetidos por PR; não se altera a branch de produção diretamente. Auditoria tela a tela de todas as rotas do `AppEntryV2.tsx` e confronto completo de todos os campos contra o banco permanecem pendentes: isso exige examinar cada tela e o contrato SQL/RPC correspondente, e não pode ser declarado concluído com esta amostra.

