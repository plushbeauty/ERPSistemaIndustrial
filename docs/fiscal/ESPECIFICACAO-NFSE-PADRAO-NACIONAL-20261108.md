# SYSNQRA ERP INDUSTRIAL — Especificação funcional e técnica da NFS-e nacional

**Data de origem:** 08/11/2026  
**Data da revisão:** 05/12/2026  
**Revisão:** REV-NFSE-ESPEC-20261205-02  
**Status:** ESPECIFICAÇÃO — NÃO IMPLEMENTAR ATÉ DECISÃO DO PROPRIETÁRIO  
**Escopo:** DPS, emissão, consulta, eventos, carteira e integração com faturamento.
1. 
1. Pré-Requisitos Fiscais e Credenciamento da Empresa

• Certificado Digital e-CNPJ A1 (.pfx / .p12): Deve estar válido, dentro do prazo e com a senha administrativa disponível para gravação criptografada no cofre do servidor.
• Cadastro no Portal Nacional da NFS-e: Acesse o portal oficial (nfse.gov.br/EmissorNacional) com o certificado A1 da empresa (ex: Plastibor) e preencha os dados cadastrais obrigatórios (e-mail, telefone, regime tributário e opção pelo Simples Nacional, se aplicável).
• Convênio Municipal Ativo: Verifique na consulta de parâmetros municipais se o município prestador já está integrado ao Ambiente de Dados Nacional (ADN) para emissão via API da SEFIN Nacional.
• Habilitação da API: Como a comunicação direta usa autenticação mútua TLS (mTLS) com o próprio certificado A1 da empresa, não há necessidade de solicitar token manual a terceiros, mas o primeiro acesso no Portal Nacional ativa o perfil do contribuinte no ambiente.

2. Arquitetura Técnica no Supabase (Multi-Empresa e Segura)

• Cofre de Certificados (Edge Function Secrets + Storage Privado): Armazene o arquivo .pfx criptografado (AES-256) por empresa_id no bucket privado e mantenha a chave de descriptografia exclusivamente nos segredos das Edge Functions.
• Sequenciador Transacional (erp_fiscal_dps_sequencias): Crie a RPC PostgreSQL (SECURITY DEFINER) usando SELECT ... FOR UPDATE para gerar o número sequencial da DPS por empresa_id + ambiente + serie, impedindo numeração duplicada ou buracos.
• Assinatura XMLDSig e Compactação GZip: A Edge Function deve assinar a tag <infDPS> com RSA-SHA256, compactar o XML em GZip, converter para Base64 (dpsXmlGZipB64) e enviar via Deno.createHttpClient com cert e key extraídos do A1 em memória.
• Idempotência de Envio: Salve a chave de idempotência e o identificador da DPS (idDPS) antes de disparar o POST /nfse. Em caso de timeout ou erro 5xx, consulte obrigatoriamente GET /dps/{idDPS} antes de qualquer nova tentativa.

3. Roteiro de Testes Obrigatórios (Produção Restrita → Produção)

Antes de virar a chave para Produção (sefin.nfse.gov.br), valide estes 6 cenários no ambiente de Produção Restrita (sefin.producaorestrita.nfse.gov.br):
1. Consulta de Parâmetros Municipais: Validar alíquota de ISS, código de tributação nacional (LC 116) e exigência de retenção no município do tomador/prestador.
2. Emissão de DPS Válida: Gerar DPS a partir de um faturamento/ordem de serviço, assinar, transmitir e confirmar o retorno da Chave de Acesso da NFS-e e do XML autorizado.
3. Download de XML e DANFSe: Baixar o XML oficial autorizado e o PDF da DANFSe a partir do cofre imutável no Storage (fiscal-nfse-vault/{empresa_id}/...).
4. Rejeição Controlada: Enviar uma DPS com código de serviço inválido para confirmar que o sistema grava o código/mensagem de rejeição sem marcar a nota como autorizada e sem gerar título financeiro.
5. Cancelamento via Evento (e101101): Assinar e enviar o evento de cancelamento de uma NFS-e autorizada, confirmando o estorno auditável no Contas a Receber.
6. Isolamento Multi-Empresa: Confirmar que uma empresa logada não visualiza DPS, NFS-e, certificados ou sequências numéricas de outra empresa.

Próximo Passo Imediato

Agora que o roteiro da SEFIN Nacional já está documentado e pronto para a fase fiscal, mantenha o foco no agente que está rodando a recuperação da branch fix/auditoria-pages-recovery-20261204.
	• A Seção 2.1 cita apenas "ISS devido/retido e demais tributos previstos no leiaute vigente".
	• Melhoria: Exigir explicitamente colunas e tags XML compatíveis com o período de transição da Reforma Tributária (IBS Estadual/Municipal, CBS Federal, CST/cClassTrib e alíquotas de teste), alinhando a NFS-e com a tela FiscalIbsCbsScreen.tsx que já existe no seu projeto.
2. Sequenciador Transacional Sem Buracos (erp_fiscal_dps_sequencias)
	• A Seção 3 exige série e número sequencial por empresa sem reaproveitamento indevido.
	• Melhoria: Especificar uma tabela dedicada de controle de numeração (empresa_id, ambiente, serie, ultimo_numero) manipulada exclusivamente via SELECT ... FOR UPDATE dentro de uma RPC PostgreSQL (SECURITY DEFINER), impedindo que dois usuários emitam a mesma DPS simultaneamente.
3. Storage Imutável com Hash SHA-256 para XML e DANFSe
	• Guardar XMLs grandes direto dentro de colunas de texto na tabela erp_fiscal_nfse_documentos deixa a carteira lenta quando houver milhares de notas.
	• Melhoria: Armazenar os arquivos XML e PDFs da DANFSe em um bucket privado do Supabase Storage (fiscal-nfse-vault/{empresa_id}/{ano}/{mes}/...) com políticas RLS por empresa_id e gravar na tabela o storage_path + sha256_hash para auditoria fiscal de 5 anos.
4. Regras de Retenção na Fonte e Simples Nacional (CSOSN / ISS Retido)
	• Melhoria: Detalhar o cálculo automático de retenções federais (IRRF, PIS, COFINS, CSLL, INSS) e ISS retido conforme o regime tributário do prestador (Simples Nacional vs. Lucro Presumido/Real) e o município de incidência (LC 116/2003), refletindo o valor líquido exato no Contas a Receber.
5. Contrato Visual e de Registro no Manifesto Oficial
	• Como o seu build bloqueia telas fora do manifesto (verify:official-screens-lock), a especificação já deve definir:
		• Nome canônico da tela: src/pages/fiscal/FiscalNfseNacionalScreen.tsx
		• Conformidade obrigatória com docs/erp-standardization/PADRAO-VISUAL-GLOBAL.md (workspace horizontal azul #2d8db8 / #123b50, controles 34px, sem duplicar Sino/Ajuda).
		• Registro obrigatório no manifesto oficial de telas e nas permissões RBAC do módulo Fiscal antes de liberar o merge.

## 1. Decisão de arquitetura

O módulo deverá adotar o padrão nacional da NFS-e e manter a DPS como documento de origem do contribuinte. O SYSNQRA não deverá montar uma NFS-e final por conta própria: deverá gerar e validar a DPS conforme os leiautes/XSD vigentes e enviar ao emissor autorizado, que executa as regras fiscais e retorna a NFS-e ou a rejeição.

A documentação oficial de produção consultada em 08/11/2026 foi atualizada em 04/11/2026 e disponibiliza Manual de Contribuintes, XSD v1.01, anexos de domínio e leiautes DPS/NFS-e. A implementação deverá fixar a versão efetivamente homologada e manter versionamento dos esquemas.

## 2. Auditoria cruzada do schema atual (Supabase)

Auditoria somente de leitura executada em 05/12/2026 no projeto Supabase `zsklkydlawgvwgnvxwwx`, schema `public`, consultando `information_schema`, constraints e `pg_policies`.

### 2.0.1 Entidades existentes confirmadas

| Entidade real | Campos relevantes confirmados | Relação / observação |
|---|---|---|
| `erp_empresas` | `id`, `cnpj`, `razao_social`, `crt`, `tp_regime_ibs_cbs` | PK `id`; escopo da empresa |
| `erp_clientes` | `id`, `empresa_id`, `nome`, `documento`, `inscricao_municipal`, `codigo_municipio_ibge`, endereço e contatos | `empresa_id` referencia `erp_empresas.id` |
| `erp_pedidos_venda` | `id`, `empresa_id`, `cliente_id`, `numero`, `total`, `data_entrada`, `status` | `cliente_id` referencia `erp_clientes.id`; não é uma tabela de faturamento fiscal |
| `erp_contas_receber` | `id`, `empresa_id`, `cliente_id`, `descricao`, `documento`, `valor`, `vencimento`, `recebimento`, `status` | `cliente_id` referencia `erp_clientes.id`; não possui `faturamento_id` |
| `erp_fiscal_documentos` | `id`, `empresa_id`, `pedido_origem`, `datas_venda`, `termo_legal`, `tp_regime_ibs_cbs`, `v_bc_ibs_cbs`, `v_ibs`, `v_cbs`, `evento_tributacao_sn` | Existe hoje para documentos fiscais/IBS-CBS; não possui vínculo FK de NFS-e nem `faturamento_id` |
| `erp_produtos` | `id`, `empresa_id`, `c_ativ_sn`, `cst_ibs_cbs`, `c_class_trib` | Campos fiscais de produto existentes |

**Ausências relevantes verificadas:** não foi encontrada tabela `erp_faturamento` no schema público. Também não foram encontradas tabelas `erp_fiscal_nfse_documentos`, `erp_fiscal_nfse_eventos` ou `erp_fiscal_dps_sequencias`. A tabela legada `clientes` também existe, mas a entidade ERP multiempresa confirmada é `erp_clientes`; novas relações desta especificação devem usar a entidade ERP, não a tabela legada.

**Contrato de chaves para o futuro:** toda nova tabela fiscal terá `empresa_id NOT NULL` referenciando `erp_empresas(id)`. O tomador será relacionado por `cliente_id` referenciando `erp_clientes(id)`. A origem comercial, quando for pedido de venda, será `pedido_venda_id` referenciando `erp_pedidos_venda(id)`. Não usar `faturamento_id` até existir uma entidade/tabela canônica de faturamento com PK e FK efetivamente implantadas. `ordem_servico_id` só poderá ser FK após identificar e validar a tabela real de ordens de serviço; não criar referência polimórfica fingindo integridade referencial.

### 2.0.2 IBS/CBS existente e integração futura

A tela `src/pages/Fiscal/FiscalIbsCbsScreen.tsx` declara consultas às tabelas reais `erp_empresas`, `erp_produtos` e `erp_fiscal_documentos`, incluindo os campos listados acima. Ela não deve ser tratada como implementação de NFS-e: os campos de IBS/CBS existentes são base de integração do motor fiscal, não substituem o documento DPS/NFS-e nem comprovam que a tela esteja roteada/homologada.

No schema consultado, as políticas RLS de `erp_fiscal_documentos` aplicam `erp_current_empresa_id()` e verificações RBAC de permissões `finance.read/create/update/approve`, com exceção explícita para `erp_is_master()`. `erp_contas_receber` segue o mesmo padrão de isolamento e permissões financeiras. `erp_pedidos_venda` usa escopo da empresa e permissões `sales.*`. A futura NFS-e deverá ter políticas próprias equivalentes, sem depender da política de outra tabela.

## 2. Modelo de dados proposto

### 2.1 `erp_fiscal_nfse_documentos` (tabela futura; ainda inexistente)

Uma linha por documento fiscal de serviço e seu ciclo DPS/NFS-e. Esta é uma proposta de DDL, não uma declaração de tabela já implantada.

**Identidade e vínculos**
- `id uuid primary key`, `empresa_id uuid NOT NULL REFERENCES erp_empresas(id)`.
- `cliente_id uuid REFERENCES erp_clientes(id)` para o tomador cadastrado no ERP.
- `pedido_venda_id uuid REFERENCES erp_pedidos_venda(id)` quando a prestação tiver origem em pedido de venda.
- Não declarar `faturamento_id` ou `ordem_servico_id` como FK enquanto suas tabelas/PKs canônicas não forem identificadas e implantadas. Se houver outra origem operacional, registrar tipo e referência somente com contrato de integridade aprovado.
- `dps_id`, `dps_serie`, `dps_numero`, `dps_competencia`, `dps_data_emissao`, `dps_xml`, `dps_payload_json`, `dps_hash_sha256`, `versao_leiaute`.

**Prestador, tomador e serviço**
- Snapshot fiscal do prestador: CNPJ, inscrição municipal, código IBGE do município, CRT e regime IBS/CBS vigentes na data da emissão.
- Snapshot fiscal do tomador: tipo/número do documento, nome/razão social, inscrição municipal quando aplicável, endereço e contatos exigidos pelo leiaute.
- Serviço: município de incidência, item da Lista Nacional, código municipal quando aplicável, NBS quando exigido, descrição, local/data da prestação e informações de exigibilidade.

**Tributação e valores**
- Valores de serviço, deduções legalmente admitidas, descontos, base de ISS, alíquota e ISS devido/retido.
- IBS/CBS conforme leiaute nacional vigente: CST, `cClassTrib`, base, alíquotas, valores, regime tributário e indicadores de tratamento tributário aplicáveis. Preservar também o snapshot das regras e versão do motor fiscal que calculou os valores.
- Retenções federais individualizadas e valor líquido esperado, sem substituir o valor bruto fiscal.

**Retorno e operação**
- NFS-e autorizada: chave de acesso, número, data/hora de autorização, XML oficial, payload de retorno, protocolo/recibo e representação DANFSe quando fornecida oficialmente.
- Integração: canal `SEFIN_NACIONAL_DIRETO`, ambiente, estado, tentativas, idempotency key, correlação, último envio/retorno.
- Rejeição: código, mensagem, detalhe técnico, campo e versão do leiaute.
- Auditoria: `created_at`, `updated_at`, `created_by`, `updated_by`, trilha de eventos.

**Restrições e índices**
- Unicidade por `empresa_id + ambiente + dps_serie + dps_numero), reforçada pela tabela de sequências e pela validação transacional.
- Unicidade de chave de acesso não nula, com índice parcial.
- FKs compostas/validações que impeçam cruzar empresa do documento com empresa do pedido/cliente.
- Após autorização, conteúdo fiscal e XML originais não podem ser sobrescritos; correção somente por evento legal de cancelamento/substituição e novo documento vinculado.
- O conteúdo original deve ser preservado com hash SHA-256 e trilha de auditoria.

### 2.2 erp_fiscal_nfse_eventos

Uma linha por evento fiscal vinculado à NFS-e:
- id, empresa_id, nfse_documento_id, tipo do evento, sequência e status.
- XML/payload do pedido de evento e retorno oficial.
- protocolo, código/mensagem de rejeição, datas de envio e processamento.
- ator responsável e trilha de auditoria.

### 2.3 Configuração e credenciais

A configuração fiscal da empresa deverá guardar somente referências seguras ao segredo/certificado, ambiente e provedor. Senhas, chaves privadas e certificados não poderão ser expostos ao navegador nem gravados em tabelas acessíveis ao cliente. Segredos devem permanecer em Edge Function secrets ou cofre do provedor, com rotação e trilha de acesso.

### 2.4 Campos IBS/CBS e integração com o motor fiscal do ERP

A integração futura deverá consumir o motor fiscal existente, sem duplicar regras nem presumir que a tela IBS/CBS seja o motor transacional. O motor deve receber os dados do serviço e do tomador, consultar tabelas legais versionadas e produzir um snapshot auditável de:
- CST IBS/CBS e `cClassTrib` aplicáveis ao serviço, com vigência e fonte normativa;
- regime do prestador e tratamento do Simples Nacional quando aplicável;
- base de cálculo, alíquotas, reduções/diferimentos, valores de IBS e CBS e indicadores exigidos no leiaute;
- vínculo com os campos atuais de cadastro: `erp_empresas.crt`, `erp_empresas.tp_regime_ibs_cbs`, `erp_produtos.c_ativ_sn`, `erp_produtos.cst_ibs_cbs`, `erp_produtos.c_class_trib` e `erp_fiscal_documentos.tp_regime_ibs_cbs/v_bc_ibs_cbs/v_ibs/v_cbs/evento_tributacao_sn`.

Os campos de produto são referência para mercadorias e não devem ser aplicados automaticamente a serviços. A classificação de serviço deve usar a tabela/de-para fiscal próprio para NFS-e e o enquadramento nacional vigente. Quando não houver classificação inequívoca, bloquear emissão e encaminhar para revisão fiscal; não inferir CST ou `cClassTrib`.

### 2.5 Controle transacional da numeração DPS — `erp_fiscal_dps_sequencias` (tabela futura)

Tabela proposta, ainda não existente, com:
- `id uuid primary key`, `empresa_id uuid NOT NULL REFERENCES erp_empresas(id)`;
- `ambiente` restrito a homologação/produção;
- `serie`, `ultimo_numero`, `updated_at`;
- restrição única `(empresa_id, ambiente, serie)`.

A reserva será realizada exclusivamente por RPC `SECURITY DEFINER` executada no servidor, com `SET search_path` fixo, validação de sessão/tenant, autorização RBAC e rejeição de `empresa_id` divergente de `erp_current_empresa_id()` (exceto fluxo Master explicitamente autorizado e auditado). Dentro de uma única transação:
1. criar a linha da chave se ainda não existir, sem sobrescrever contador existente;
2. selecionar a linha correspondente com `SELECT ... FOR UPDATE`;
3. incrementar e retornar o próximo número, persistindo o contador;
4. registrar ator, empresa, ambiente, série e número reservado em auditoria.

A RPC deve ser idempotente por chave de requisição quando houver retry, não pode permitir decremento/reuso e não deve conceder execução a `anon`/PUBLIC. A role `service_role` não será usada no navegador. Falha após reserva não libera o número para reutilização.

### 2.6 Cofre de XML/DANFSe no Supabase Storage

Bucket privado proposto: `fiscal-nfse-vault`. Convenção de objeto: `{empresa_id}/{ano}/{documento_id}/{tipo}/{sha256}.{ext}`, com tipos separados para DPS, XML autorizado, retorno, eventos e DANFSe.

Controles obrigatórios:
- upload somente pelo backend/Edge Function autenticada e autorizada; validar que o `empresa_id` do caminho corresponde ao tenant;
- bloquear leitura entre empresas por Storage RLS; downloads por URL assinada de curta duração após checagem de permissão;
- proibir overwrite/upsert e impedir UPDATE/DELETE para usuários de aplicação; cada versão gera novo objeto imutável referenciado no banco;
- calcular SHA-256 no backend no recebimento e verificar hash em leitura/rotina de integridade;
- registrar tamanho, MIME, hash, data, documento, ator, origem e versão; preservar o XML recebido sem normalização;
- política operacional de retenção mínima de 5 anos, sujeita à validação do prazo legal aplicável e de obrigações fiscais específicas, com rotina de retenção/bloqueio de exclusão e backups testados.

**Limite técnico:** políticas RLS e ausência de overwrite reduzem alteração acidental e acesso indevido, mas não equivalem por si só a armazenamento WORM certificado. Se o requisito jurídico exigir imutabilidade inviolável contra administradores, usar cofre externo com Object Lock/WORM e manter no Supabase apenas metadados, hash e referência segura.

### 2.7 Matriz de retenções tributárias e conciliação financeira

A apuração deve ocorrer por serviço, município, tomador, prestador, data do fato gerador e regime tributário, com regras versionadas e vigência. Não codificar alíquotas universais nem presumir retenção automática.

| Tributo | Regra de decisão que o motor deve avaliar | Resultado a registrar |
|---|---|---|
| ISS | LC 116/2003, item de serviço, município competente, local da incidência, legislação municipal, regime do prestador e responsabilidade do tomador | base, alíquota, ISS devido, ISS retido, responsável e fundamento |
| IRRF | natureza do serviço, beneficiário, regime, hipóteses de incidência, limites/dispensas e legislação vigente | base, alíquota, valor retido e fundamento |
| PIS/COFINS/CSLL | hipótese legal de retenção na fonte, natureza do pagamento, regime das partes, limites e exceções vigentes | valores individuais e/ou agrupados conforme obrigação, com memória de cálculo |
| INSS | cessão de mão de obra/empreitada, natureza do serviço, condições legais, base e hipóteses de dispensa | base, percentual, valor retido, enquadramento e fundamento |

O motor deverá distinguir valor bruto da prestação/documento fiscal, deduções, tributos próprios, retenções do tomador e valor líquido esperado a receber. A retenção não reduz silenciosamente o valor bruto autorizado da NFS-e. O contas a receber deve conciliar o valor líquido contratualmente devido, com parcelas/retensões identificadas e sem duplicar títulos. Toda divergência entre XML autorizado, pedido de venda e título financeiro deve gerar pendência auditável, não ajuste silencioso.

## 3. Contrato de emissão por DPS

1. O faturamento/ordem de serviço confirma cliente, serviço prestado, município, valores e competência.
2. O ERP consulta parâmetros municipais e valida os dados fiscais antes de permitir a emissão.
3. O backend reserva série e número sequencial da DPS pela RPC transacional descrita na Seção 2.5, com lock `SELECT ... FOR UPDATE` por empresa + ambiente + série.
4. O backend monta o XML da DPS na versão XSD vigente, valida o XSD e calcula hash do documento.
5. O backend envia a DPS ao adaptador do provedor escolhido, sem expor certificado ou segredo ao browser.
6. O retorno deve ser interpretado como:
   - autorizada: guardar XML oficial, chave, número e data;
   - rejeitada: guardar código/mensagem e permitir correção controlada;
   - comunicação indeterminada: consultar pelo identificador da DPS antes de reenviar, evitando duplicidade.
7. Somente após autorização a carteira fiscal e o faturamento recebem o vínculo definitivo da NFS-e.
8. Toda tentativa, resposta e evento deve ser auditável e vinculada ao tenant.

O identificador da DPS deverá respeitar o leiaute nacional vigente. A série e numeração devem ser sequenciais, controladas e sem reaproveitamento indevido.

## 4. Contrato mínimo do adaptador

Interface interna independente de fornecedor:
- consultarParametrosMunicipais(municipioIbge, codigoServico, cnpj)
- validarDps(dps, versaoXsd)
- emitirDps(xmlDps, idempotencyKey)
- consultarNfse(chaveAcesso)
- consultarDps(idDps)
- verificarDps(idDps)
- registrarEvento(chaveAcesso, eventoAssinado)
- consultarEventos(chaveAcesso)

O adaptador deverá traduzir autenticação, endpoints, códigos de retorno, limites e retentativas do provedor, sem contaminar as páginas com regras específicas de fornecedor.

## 5. Carteira NFS-e

Filtros:
- período de emissão/competência;
- cliente/tomador;
- número da DPS e da NFS-e;
- chave de acesso;
- ordem de serviço/faturamento;
- status fiscal;
- município;
- valor e ISS retido.

Ações condicionadas ao estado e à autorização:
- visualizar/imprimir DANFSe ou representação oficial;
- baixar XML da DPS e da NFS-e;
- consultar situação;
- registrar evento permitido;
- solicitar cancelamento ou substituição quando permitido;
- abrir faturamento/contas a receber de origem.

A carteira deverá separar documentos autorizados, rejeitados, pendentes, cancelados e com comunicação indeterminada. Não exibir uma nota como autorizada apenas porque a DPS foi salva localmente.

## 6. Integração com pedido de venda, faturamento futuro e financeiro

- No schema atual, a origem comercial confirmada é `erp_pedidos_venda.id`; quando aplicável, usar `pedido_venda_id` com FK real. Não existe `erp_faturamento` nem `faturamento_id` confirmado nesta auditoria. Uma futura entidade de faturamento poderá ser vinculada por FK somente após sua implantação formal. A origem por ordem de serviço depende de localizar sua tabela canônica e sua FK.
- O valor fiscal autorizado deve ser conciliado com o valor faturado, sem criar recebível duplicado.
- O contas a receber atual é `erp_contas_receber`, com `empresa_id`, `cliente_id`, `documento`, `valor`, vencimento, recebimento e status. Não possui `faturamento_id`; vinculação futura deverá usar FK dedicada aprovada ou documento de origem auditável, sem criar relação fictícia. Criar/atualizar título somente após regra financeira/fiscal aprovada.
- Cancelamento deve gerar estorno/reversão auditável dos lançamentos relacionados, sem apagar histórico.
- Substituição deve manter o vínculo entre documento original, evento de cancelamento por substituição e NFS-e substituta.
- A integração deve ser idempotente e transacional dentro do banco do ERP; chamadas externas devem usar chave de idempotência e reconciliação por DPS.

## 7. Status propostos

RASCUNHO → VALIDANDO_DPS → PRONTA_PARA_ENVIO → ENVIANDO → AUTORIZADA.

Estados alternativos:
- REJEITADA: retorno fiscal de rejeição; requer correção.
- COMUNICACAO_INDETERMINADA: sem confirmação; consultar DPS antes de reenviar.
- CANCELAMENTO_PENDENTE / CANCELADA.
- SUBSTITUICAO_PENDENTE / SUBSTITUIDA.
- ERRO_TECNICO: falha local ou do adaptador, sem afirmar rejeição fiscal.

A transição de status deverá ocorrer no backend, com registro de histórico; o cliente não poderá definir diretamente status fiscal.

## 8. Segurança, UI e conformidade

- RLS em todas as tabelas futuras por `empresa_id`, usando `erp_current_empresa_id()` e exceção Master estritamente auditada via `erp_is_master()`; aplicar permissões RBAC específicas do módulo Fiscal, separando leitura, emissão, cancelamento/substituição e aprovação.
- As tabelas atuais consultadas possuem políticas tenant-scoped: `erp_fiscal_documentos` e `erp_contas_receber` usam permissões financeiras; `erp_pedidos_venda` usa permissões `sales.*`. Não reutilizar permissões genéricas de Financeiro como substituto permanente das permissões fiscais de NFS-e.
- Escrita fiscal privilegiada somente por RPC/Edge Function validada no servidor; validar empresa, cliente e origem no mesmo tenant e impedir FK cruzada entre empresas.
- A futura UI canônica será `src/pages/fiscal/FiscalNfseNacionalScreen.tsx`, sem versões paralelas soltas. Deve obedecer ao contrato visual global vigente e aos componentes/layouts compartilhados do SYSNQRA. Antes de ser exposta, precisa de rota canônica, item de menu Fiscal, RBAC do módulo Fiscal, testes de RLS e registro no manifesto `scripts/telas-oficiais-manifest.json` pelo fluxo oficial de validação. O caminho visual global citado pelo proprietário deverá ser reconciliado com os documentos efetivamente presentes no repositório na data da implementação; não criar CSS/documento vazio para satisfazer referência.
- service_role e certificados nunca no browser.
- Assinatura digital e autenticação conforme o manual e o ambiente do emissor/provedor.
- Guardar XML original, retorno, eventos, hash, versão de XSD e trilha de auditoria.
- Separar homologação e produção; bloquear emissão de produção até credenciais, credenciamento e testes aprovados.
- Validar retenção de ISS e regras municipais por prestador/tomador/local da prestação.

## 9. Decisão do proprietário e trava de implementação

**Decisão registrada pelo proprietário em 05/12/2026: SEFIN Nacional direta**, com certificado digital A1 e autenticação mTLS executados exclusivamente no backend por Edge Function. Não utilizar Focus NFe, Webmania ou outro intermediário no desenho aprovado, salvo nova decisão expressa do proprietário.

A decisão de arquitetura está registrada, mas **não autoriza iniciar a implementação**. Manter exatamente o status: **ESPECIFICAÇÃO — NÃO IMPLEMENTAR ATÉ DECISÃO DO PROPRIETÁRIO**. A decisão de canal foi tomada; a trava permanece até autorização específica para abrir a fase de implementação, concluir credenciamento, validar endpoints/contratos oficiais e aprovar a homologação.

Requisitos do canal direto:
- certificado A1 e chave privada armazenados em cofre/segredos do backend; nunca no browser, repositório, logs ou tabelas acessíveis ao cliente;
- mTLS e demais mecanismos exigidos pelo ambiente SEFIN Nacional implementados somente na Edge Function/serviço seguro, com rotação, validade, revogação e trilha de acesso;
- credenciamento, endpoints e contratos conferidos na documentação oficial vigente antes de codificar;
- nenhuma emissão de produção antes de homologação formal e autorização explícita.

## 10. Critérios de aceite antes de liberar

- autorização específica do proprietário para iniciar a implementação, além da decisão de arquitetura registrada na Seção 9;
- confirmação de credenciamento direto SEFIN Nacional, contrato vigente, endpoints e requisitos mTLS/A1;
- credenciais e certificado disponíveis em ambiente seguro;
- XSD e leiaute de produção conferidos com a documentação oficial vigente;
- testes de DPS válida, rejeitada, consulta, comunicação indeterminada, cancelamento e substituição;
- teste de isolamento multiempresa e permissões para leitura, emissão, cancelamento, substituição e Storage; 
- validação das FKs reais `empresa_id`, `cliente_id` e, quando aplicável, `pedido_venda_id`; nenhuma FK para `faturamento_id` antes de existir tabela canônica;
- contrato de UI, rota, menu, RBAC e manifesto oficial validados antes de expor a tela;
- conciliação com faturamento/contas a receber;
- homologação com prestador e município reais;
- autorização explícita para produção.

## 11. Referências oficiais consultadas

- Documentação Atual de Produção (atualizada em 04/11/2026): https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual
- Manual de Contribuintes — API Emissor Público Nacional: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/manual-contribuintes-emissor-publico-api-sistema-nacional-nfs-e-v1-2-out2025.pdf
- O que é DPS: https://www.gov.br/nfse/pt-br/saiba-mais/como-a-nfs-e-e-gerada/o-que-e-dps
- Serviço oficial de emissão NFS-e padrão nacional e credenciamento para API: https://www.gov.br/pt-br/servicos/emitir-nota-fiscal-de-servico-eletronica

**Histórico de revisão:** REV-NFSE-ESPEC-20261108-01 (08/11/2026) — especificação inicial; REV-NFSE-ESPEC-20261205-02 (05/12/2026) — auditoria cruzada com schema real, contrato IBS/CBS, numeração transacional DPS, cofre XML/DANFSe, matriz de retenções, integração financeira e contrato futuro de UI.

**Situação final:** especificação documental. Nenhuma tabela, migration, tela, rota, integração, credencial, chamada SEFIN ou emissão NFS-e foi criada ou executada por esta revisão. Status mantido: **ESPECIFICAÇÃO — NÃO IMPLEMENTAR ATÉ DECISÃO DO PROPRIETÁRIO**.
