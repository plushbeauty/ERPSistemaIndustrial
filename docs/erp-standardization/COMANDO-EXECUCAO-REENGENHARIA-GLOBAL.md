# COMANDO DE EXECUÇÃO — REENGENHARIA GLOBAL SYSNQRA ERP INDUSTRIAL
## Documento único para Qoder — PR #329

Repositório: plushbeauty/ERPSistemaIndustrial  
Branch: fix/consolidacao-global-padrao-ouro-20261124  
PR: #329  
HEAD conhecido na preparação: dff07f5dcdb3e7986c1ec77289b9de2dd275a045

## ORDEM PRINCIPAL

Recupere os requisitos das conversas e confronte cada um com o código atual. Não entregue apenas auditoria ou plano: implemente o que estiver pendente, conecte as telas aos dados reais, teste e registre evidências.

**Não exclua páginas React, rotas ou módulos para diminuir a quantidade de telas.** O objetivo é consolidar documentação, componentes compartilhados, CSS, padrões visuais e fluxos duplicados. Só remova página comprovadamente duplicada, sem dependências, com migração segura de links/permissões e registro da decisão.

Não invente acesso a conversas indisponíveis. Pesquise histórico acessível, documentos, issues, PRs, commits, código e migrations. Registre origem de cada requisito e sinalize o que não foi possível recuperar.

## 1. ESTADO E INVENTÁRIO

1. Confirmar branch, HEAD, working tree e estado da PR #329.
2. Permanecer na branch indicada; não fazer merge/rebase, não abrir outra PR e não alterar a base.
3. Recontar rotas de src/AppEntryV2.tsx, páginas, aliases, redirects, layouts, componentes compartilhados e telas únicas. Não equiparar automaticamente número de rotas a número de páginas.
4. Inventariar as 223 telas homologadas e os locks. Não recalcular hashes em massa.
5. Ler recursivamente docs/erp-standardization/, docs/engineering/, src/pages/, src/components/, src/tests/, scripts/, supabase/migrations/ e estilos.
6. Comparar relatórios antigos com código e banco atuais; não tratar snapshots antigos como estado atual.

## 2. RECUPERAÇÃO DAS CONVERSAS

Pesquisar termos e requisitos sobre cadastro, ficha técnica, editar, anexos, fotos, desenhos técnicos, código de barras, Zebra, SEUIC, iData, DataWedge, Cordova, QR, inventário, bin, lotes, validade, XML, chave NF-e, recebimento, etiquetas Argox, PRN, PCP, molde, setup, SGQ, sino, ajuda, card azul, alinhamento, campos Edit, Padrão Ouro 2026 e reforma tributária 2027.

Gerar matriz única: ID, pedido original, data/referência, origem (pedido expresso ou sugestão aceita), módulo, rota, arquivo, situação real, gap, implementação, teste e evidência. Estados: IMPLEMENTADO E TESTADO, IMPLEMENTADO SEM TESTE, PARCIAL, PENDENTE, BLOQUEADO, NÃO LOCALIZADO, NÃO APLICÁVEL. Não marcar concluído pela mera existência de botão, componente, arquivo ou migration.

## 3. REENGENHARIA VISUAL DE TODAS AS TELAS

Auditar todas as telas alcançáveis: cadastro, consulta, novo, edição, detalhes, modais, grids, relatórios, impressão, configurações e estados vazios/erro. Não limitar ao dashboard.

Comparar padrões de qualidade e fluxos com ERPNext, Odoo, Dolibarr, TOTVS, Senior, Sankhya, Nomus, SoftExpert e Qualiex. “Clonar” significa reproduzir padrões de qualidade, densidade, organização e funcionalidades equivalentes; não copiar marca, ativos protegidos ou código sem licença compatível. Registrar fontes, licença, telas consultadas e adaptações.

Em cada tela verificar:
- hierarquia visual, cabeçalho, navegação e excesso de cards;
- card azul redundante: remover quando excedente, preservando informação e ações úteis;
- alinhamento de labels, campos, botões, colunas e grids;
- dimensões, padding, tipografia, line-height e espaçamentos;
- coerência entre Novo, Editar, Visualizar e Detalhes;
- CRUD, pesquisa, filtros, paginação, ordenação, exportação;
- anexos, fotos, desenhos, documentos e pré-visualização;
- loading, erro, vazio, sucesso e confirmação;
- responsividade, teclado, foco, contraste e WCAG 2.2 AA.

O usuário apontou controles de edição visualmente muito grandes (cerca de 35 px contra referência próxima de 10 px). Descubra se a diferença é font-size, altura, padding, line-height ou escala. Compare screenshots na mesma resolução. Não imponha 10 px como tamanho universal: padronize de forma compacta, legível e consistente.

Testar cada Editar: carregar registro correto, valores persistidos, validação, salvar no banco, mensagem de erro real, atualização da listagem e permissões. Testar também cancelar, excluir, anexar, visualizar e imprimir. Nenhum botão decorativo/inoperante.

## 4. CADASTROS INDUSTRIAIS E ANEXOS

Comparar cadastro de produto e Ficha Técnica com ERP industrial de referência. Incluir, conforme aplicabilidade:
- foto do produto e fotos de molde/ferramental;
- desenho técnico anexado (PDF/imagem e formatos permitidos), revisão e histórico;
- documentos técnicos, certificados e anexos;
- ficha técnica, BOM, roteiro e ficha de processo;
- unidade, grupo, família, classificação, código interno e código de barras;
- dados fiscais, fornecedor/fabricante e código do fornecedor;
- atributos condicionais para injetado, prensado, borracha e cobre.

Estender o padrão a clientes, fornecedores, máquinas, moldes, ferramentas, materiais e outros cadastros somente quando fizer sentido ao domínio. Usar storage seguro, metadados, RLS, validação de tipo/tamanho e URLs assinadas. Não inventar colunas; conferir schema antes.

## 5. DESIGN SYSTEM GLOBAL

Inspecionar tailwind.config.ts, sysnqra-premium-tokens.css, sysnqra-components.css, src/styles/form-system-2026.css, componentes e CSS local/global. Consolidar tokens e componentes sem reescrever cegamente telas aprovadas. Remover estilos conflitantes e CSS duplicado. Preservar identidade SYSNQRA ERP INDUSTRIAL, paleta industrial do projeto, formulários compactos, grids legíveis, botões coerentes, cabeçalhos objetivos e responsividade. Não misturar PRISMAPRES. Remover comentários/banners visuais de autoria ou revisão Co-Pilot conforme pedido anterior.

## 6. ESTOQUE, WMS E CÓDIGO DE BARRAS

Recuperar referências anteriores:
- pages/baseinfo/baseinfo.vue
- pages/stock/handcount.vue

Implementar equivalência em React/TypeScript, sem copiar cegamente Vue legado:
- leitor físico tipo teclado no desktop;
- câmera no celular;
- Zebra, SEUIC e iData, conforme compatibilidade comprovada;
- DataWedge/Cordova apenas quando aplicável;
- EAN/UPC/Code128 e formatos suportados;
- busca por código interno ou código de barras;
- produto, descrição, unidade, lote, endereço e saldo;
- inventário por endereço/bin, contagem física, divergência, justificativa, aprovação e histórico;
- leitura nunca movimenta estoque automaticamente.

Adicionar ícone de celular no Estoque. Abrir painel flutuante com QR temporário, expiração e vínculo seguro à sessão autenticada. O celular abre scanner e devolve código ao ERP. QR não contém senha, segredo nem token duradouro.

No cadastro, gerar e persistir código de barras único conforme regra do produto, mostrar prévia na Ficha Técnica e permitir imprimir; não criar aba manual redundante.

Na barra de ações do Estoque, oferecer ações funcionais para saldo, entrada, saída, transferência, movimentações, lotes, inventário, scanner, importação NF-e, recebimentos, etiquetas e divergências. Cada ação respeita permissões.

## 7. NF-e E ENTRADA AUTOMÁTICA DE MATERIAIS

Auditar e reutilizar:
- XmlInvoiceReceiptScreen.tsx
- PurchaseOrderScreen.tsx
- RecebimentoMateriais.tsx
- RecebimentoNFeService.ts
- rota /pageprincipal/recebimento-nfe
- RPC erp_confirmar_recebimento_nfe
- migration 20261006090000_erp_atomic_operations_stock_integrity.sql

Criar acesso visível IMPORTAR NOTA FISCAL no fluxo Estoque/Recebimento. Aceitar XML e chave de 44 dígitos. Extrair fornecedor/CNPJ, número/série/chave, datas, itens, código do fornecedor, SKU, descrição, NCM, CFOP, unidade, quantidade, preços, totais, descontos, frete, impostos, lotes/validade e parcelas quando presentes.

Fazer de-para com produto interno, sem duplicar cadastro e sem exigir redigitação de dados do XML. Conferir três vias: pedido de compra, NF-e e recebimento físico/qualidade. Exibir divergências de item, quantidade, unidade, preço, fornecedor, imposto, lote e validade; bloquear homologação quando exigir aprovação.

Ação final: HOMOLOGAR ENTRADA E GERAR LOTES. Executar transacional e idempotentemente recebimento, lotes, estoque, custos, Contas a Pagar e auditoria. Preservar XML, separar validades diferentes, aplicar RLS por empresa. Consulta SEFAZ exige integração autorizada e segredo/certificado no backend ou Edge Function, nunca navegador. Não simular autorização.

## 8. ETIQUETAS E IMPRESSÃO

Verificar thermalLabelGenerator.ts, useDadosReaisEtiqueta.ts, ConfiguracaoEtiquetaModal.tsx, PrintLayoutManager.tsx, migration 20261126_etiquetas_e_setup_molde.sql e tabela erp_label_templates.

Validar Argox OS-214EX PRO, 203 DPI, largura 108 mm. Testar separadamente PPLB, PPLA, ZPL e TSPL; não alegar compatibilidade sem evidência. Implementar prévia, retrato/paisagem, duas colunas, QR, código de barras e PRN conforme protocolo suportado. Dados reais de empresa/produto/lote/quantidade/unidade. Templates com empresa_id e RLS. Confirmar aplicação real da migration no Supabase.

Verificar molde_anterior_id e molde_novo_id e vínculo com erp_pcp_paradas, máquina, molde, OP, setup e histórico.

## 9. PCP, PRODUÇÃO E SGQ

PCP: Central PCP, Fichas de Processo, PCP Prensados, PCP Injetados, Acabamento/Montagem, Apontamento/CPP, OP e Portal do Operador.

Domínio: BOM com tipo_suprimento COMPRADO/FABRICADO/TERCEIRIZADO; peso líquido/bruto; perdas; retorno de moagem; sucata de cobre; op_pai_id; máquina/molde N:N; ciclos, cavidades, GPM, setup e custos de máquina, energia e mão de obra.

SGQ: RNC/RPNC, Ishikawa, 5 Porquês, CAPA, evidências, auditorias, plano de controle, FMEA, inspeções, calibração, metrologia e rastreabilidade.

## 10. FISCAL BRASILEIRO E MUDANÇAS DE 2027

Criar/aperfeiçoar módulo fiscal brasileiro, com experiência didática inspirada na organização do SEBRAE. SEBRAE é orientação empresarial, não autoridade normativa. Confirmar regras na Receita Federal, Portal Nacional NF-e, Portal Nacional NFS-e, CONFAZ, SEFAZ, SPED, legislação e notas técnicas vigentes.

Situação oficial consultada em 29/11/2026: o cronograma da Receita Federal foi atualizado em 19/11/2026. A partir de 01/01/2027 começa nova etapa de CBS e IBS, e o Imposto Seletivo incide nos casos legais. PIS/Cofins são extintos na etapa de 2027 conforme a transição; IPI é reduzido a zero para a maioria dos produtos, ressalvadas exceções da Zona Franca de Manaus. ICMS/ISS passam por transição entre 2029 e 2032, com extinção prevista em 2033. Regras, leiautes e obrigações são escalonados por documento, regime e atividade: não aplicar uma única data a todos.

Acompanhar:
- NF-e/NFC-e: NT 2025.002-RTC e versões posteriores;
- NFS-e nacional e cronograma por atividade/regime;
- Simples Nacional: NFS-e nacional obrigatória para ME/EPP desde 01/11/2026; efeitos de IBS/CBS para optantes do Simples a partir de 01/01/2027 conforme hipóteses e regulamentação;
- apuração assistida CBS/IBS, apenas quando integração oficial estiver disponível e autorizada.

Fontes oficiais:
- https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/orientacoes-da-reforma-tributaria/cronograma
- https://www.nfe.fazenda.gov.br/portal/
- https://www.gov.br/nfse/pt-br
- https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/julho/receita-federal-e-comite-gestor-do-ibs-publicam-o-cronograma-de-implementacao-dos-documentos-fiscais-eletronicos-da-reforma-tributaria-do-consumo
- https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/simples-nacional-nfs-e-nacional-sera-obrigatoria-para-me-e-epp-a-partir-de-1o-de-novembro-de-2026/

Cobrir NF-e, NFC-e, NFS-e conforme negócio, NCM, CEST, CFOP, CST/CSOSN, ICMS, IPI, PIS/COFINS durante transição, ISS, IBS, CBS, IS, retenções, regime, UF/município, certificado, contingência e eventos aplicáveis. Criar motor fiscal versionado por vigência, com trilha de auditoria e testes. Não inventar alíquotas/enquadramentos, não expor certificados no navegador e não simular conexão fiscal.

## 11. DEMAIS MÓDULOS

Auditar Vendas, Compras, Financeiro, RH, Engenharia, Manutenção, Expedição, Cadastros e Administração.

Compras: RPC erp_compras_salvar_pedido e campos centro_custo, local_entrega, referencia_cotacao, especificacao_tecnica.
Financeiro: contas a pagar/receber, conciliação, extratos, custos e timeline Dia/Semana/Mês/Ano. Falha de consulta deve mostrar “—”, nunca zero falso.
RH: corrigir /rh/funcionarios e /rh/turnos-escalas e permissões por perfil.
Vendas: corrigir importação de pedidos por e-mail e CORS.
Engenharia: fichas, estruturas, desenhos, revisões, ferramentas, moldes e máquinas.
Manutenção: preventiva/corretiva, ordens, histórico e calibração.
Expedição: separação, conferência, embalagem, etiquetas, rastreabilidade e baixa.

## 12. SINO, AJUDA E DASHBOARD

Auditar NotificacoesSetorBell.tsx e ERPHorizontalShell.tsx: sino no local correto, sem duplicidade, por empresa/setor, RLS, não lidas, badge, marcar lida e navegação.

Ajuda contextual para cada módulo/tela, com busca, campos, processos, permissões, validações, erros e FAQ, baseada no código real.

DashboardPrincipal e home-premium-20261102.css: KPIs reais, filtros de empresa, período, paginação e fórmulas corretas. Erro de consulta não pode virar zero. Reconciliar home estática public/images/ImagemPrincipal/principal.png com verificador antigo de carrossel sem regras contraditórias.

## 13. LIGAÇÃO DE TODAS AS TELAS AO BANCO

Para cada tela, rastrear componente → hook/service → Supabase → tabela/view/RPC → RLS → resposta → atualização da interface.

Testar SELECT/INSERT/UPDATE/DELETE conforme permissão, empresa_id, FKs, paginação, anexos, RPCs, persistência após recarregar, loading/erro/vazio/sucesso, transações e isolamento multiempresa.

Não presumir schema. Inspecionar banco antes de alterar. Não usar mocks, dados fictícios, fallback silencioso nem service_role no browser. Preservar empresa_id = erp_current_empresa_id(), Master e RBAC. Revisar contrato MASTER/SUPER_ADMIN sem bloquear o acesso principal.

## 14. SEGURANÇA E TELAS HOMOLOGADAS

Não desativar verify:official-screens-lock, verify:approved-ui-lock, verify:approved-ui-contract, verify:global-horizontal-shell ou outros gates. Não recalcular hashes globalmente. Tela protegida só pode mudar dentro do escopo autorizado, com screenshots antes/depois, testes e atualização individual da evidência conforme procedimento oficial.

Migrations aditivas, idempotentes e não destrutivas. Inspecionar estado remoto antes de aplicar. Não declarar migration aplicada sem confirmação no Supabase.

## 15. TESTES E ENTREGA

Executar TypeScript/type-check, ESLint, testes unitários/integração, CRUD por tela, rotas, RPC, RLS multiempresa, anexos, scanner, inventário, XML/recebimento, impressão, cenários fiscais por vigência, responsividade, WCAG 2.2 AA, screenshots antes/depois, build, gates e Preview Vercel do commit exato.

Consolidar documentação, sem dezenas de relatórios repetidos:
- docs/erp-standardization/AUDITORIA-MESTRA-PONTA-A-PONTA.md
- docs/erp-standardization/LOOP.md (somente se não existir equivalente)
- docs/erp-standardization/BACKLOG.md
- docs/erp-standardization/COMPLETED.md
- uma matriz única de requisitos/evidências.

Executar continuamente: recuperar requisitos; inventariar; mapear gaps; reengenharia visual por família; cadastro/anexos; Estoque/scanner; NF-e/recebimento; etiquetas; PCP/SGQ; fiscal 2027; demais módulos; ligação ao banco; testes; documentação.

Preparar um único commit global na branch da PR #329, sem merge e sem nova PR. Relatório final deve apresentar requisitos recuperados, telas/rotas auditadas, páginas alteradas, CRUD testado, card azul removido com justificativa, anexos e desenhos, ligações banco/tela, tabelas/RPCs/migrations, testes, screenshots, gates, Preview e commit SHA. Separar concluído, parcial e bloqueado.

**Resultado esperado:** todas as telas com qualidade visual de ERP industrial e de qualidade profissional; cadastros completos, anexos e desenhos técnicos quando aplicável, formulários compactos e alinhados, ações funcionais e dados reais ligados ao Supabase. Não apague páginas para esconder problemas: corrija-as, consolide duplicidades e prove o funcionamento.
