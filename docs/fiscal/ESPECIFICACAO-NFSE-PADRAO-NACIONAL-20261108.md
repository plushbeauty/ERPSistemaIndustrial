# SYSNQRA ERP INDUSTRIAL — Especificação funcional e técnica da NFS-e nacional

**Data:** 05/12/2026  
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

## 2. Modelo de dados proposto

### 2.1 erp_fiscal_nfse_documentos

Uma linha por DPS/NFS-e, sempre isolada por empresa_id.

Campos propostos:
- Identidade: id, empresa_id, faturamento_id, ordem_servico_id, cliente_id.
- DPS: dps_id, dps_serie, dps_numero, dps_competencia, dps_data_emissao, dps_xml, dps_payload_json, dps_hash, versao_leiaute.
- Prestador: CNPJ, inscrição municipal quando aplicável, município IBGE e regime tributário.
- Tomador: tipo e número de documento, nome/razão social, endereço e contatos necessários ao leiaute.
- Serviço: município de incidência, item da Lista Nacional, código de serviço municipal quando aplicável, NBS quando exigido, descrição e local da prestação.
- Valores: valor dos serviços, deduções legais, descontos, base de cálculo, alíquota, ISS devido/retido e demais tributos previstos no leiaute vigente.
- NFS-e retornada: chave de acesso, número, data de autorização, XML oficial, payload, protocolo e recibo quando disponibilizados.
- Integração: provedor, ambiente, status, tentativas, chave de idempotência, último envio e último retorno.
- Rejeição: código, mensagem, detalhe técnico e indicação de campo para correção.
- Auditoria: created_at, updated_at, created_by, updated_by.

Restrições:
- Unicidade por empresa + série + número da DPS.
- Unicidade da chave de acesso quando preenchida.
- Não permitir alteração do conteúdo fiscal da DPS após autorização sem fluxo formal de substituição/cancelamento.
- XML e payload originais devem ser preservados como evidência imutável.

### 2.2 erp_fiscal_nfse_eventos

Uma linha por evento fiscal vinculado à NFS-e:
- id, empresa_id, nfse_documento_id, tipo do evento, sequência e status.
- XML/payload do pedido de evento e retorno oficial.
- protocolo, código/mensagem de rejeição, datas de envio e processamento.
- ator responsável e trilha de auditoria.

### 2.3 Configuração e credenciais

A configuração fiscal da empresa deverá guardar somente referências seguras ao segredo/certificado, ambiente e provedor. Senhas, chaves privadas e certificados não poderão ser expostos ao navegador nem gravados em tabelas acessíveis ao cliente. Segredos devem permanecer em Edge Function secrets ou cofre do provedor, com rotação e trilha de acesso.

## 3. Contrato de emissão por DPS

1. O faturamento/ordem de serviço confirma cliente, serviço prestado, município, valores e competência.
2. O ERP consulta parâmetros municipais e valida os dados fiscais antes de permitir a emissão.
3. O backend reserva série e número sequencial da DPS de forma transacional por empresa.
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

## 6. Integração com faturamento e financeiro

- Uma NFS-e deve apontar para o documento de faturamento/ordem de serviço que originou a prestação.
- O valor fiscal autorizado deve ser conciliado com o valor faturado, sem criar recebível duplicado.
- O contas a receber deve ser criado/atualizado conforme o contrato financeiro existente e somente após a regra fiscal aprovada.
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

## 8. Segurança e conformidade

- RLS em todas as tabelas por empresa_id, respeitando o contrato Master existente.
- Escrita fiscal privilegiada somente por RPC/Edge Function validada no servidor.
- service_role e certificados nunca no browser.
- Assinatura digital e autenticação conforme o manual e o ambiente do emissor/provedor.
- Guardar XML original, retorno, eventos, hash, versão de XSD e trilha de auditoria.
- Separar homologação e produção; bloquear emissão de produção até credenciais, credenciamento e testes aprovados.
- Validar retenção de ISS e regras municipais por prestador/tomador/local da prestação.

## 9. Decisão pendente do proprietário

Não iniciar implementação de integração até definir o caminho:

1. SEFIN Nacional diretamente: maior controle do contrato, mas exige credenciamento prévio para API, certificado/autenticação e manutenção própria dos leiautes, XSD, eventos e regras.
2. Provedor intermediário (Focus NFe ou Webmania): reduz a integração direta com os endpoints fiscais, mas exige contratação, credenciais, análise de cobertura municipal, custos, limites e validação do contrato de serviço.

A escolha deve considerar municípios de emissão, volume mensal, custo por documento, suporte a cancelamento/substituição, armazenamento de XML, homologação, SLA e propriedade dos dados.

## 10. Critérios de aceite antes de liberar

- decisão formal do provedor;
- credenciais e certificado disponíveis em ambiente seguro;
- XSD e leiaute de produção conferidos com a documentação oficial vigente;
- testes de DPS válida, rejeitada, consulta, comunicação indeterminada, cancelamento e substituição;
- teste de isolamento multiempresa e permissões;
- conciliação com faturamento/contas a receber;
- homologação com prestador e município reais;
- autorização explícita para produção.

## 11. Referências oficiais consultadas

- Documentação Atual de Produção (atualizada em 04/11/2026): https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual
- Manual de Contribuintes — API Emissor Público Nacional: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual/manual-contribuintes-emissor-publico-api-sistema-nacional-nfs-e-v1-2-out2025.pdf
- O que é DPS: https://www.gov.br/nfse/pt-br/saiba-mais/como-a-nfs-e-e-gerada/o-que-e-dps
- Serviço oficial de emissão NFS-e padrão nacional e credenciamento para API: https://www.gov.br/pt-br/servicos/emitir-nota-fiscal-de-servico-eletronica

**Situação final:** especificação registrada. Nenhuma tela, migration, integração, credencial ou emissão NFS-e foi criada ou executada por este documento.


---

## Registro de próxima etapa — retomada do módulo Fiscal

**Data do registro:** 07/12/2026  
**Revisão deste registro:** REV-FISCAL-ROADMAP-NFSE-20261207-01  
**Origem:** especificação funcional e técnica fornecida pelo proprietário em 08/11/2026, revisão `REV-NFSE-ESPEC-20261108-01`.  
**Estado:** DOCUMENTADO NO ROADMAP — AGUARDANDO DECISÃO — NÃO IMPLEMENTAR.

### Objetivo da próxima etapa fiscal

Quando o proprietário autorizar a retomada do módulo Fiscal, iniciar pela análise e planejamento da NFS-e nacional com DPS como documento de origem, carteira fiscal, eventos e integração com faturamento/financeiro, conforme a especificação de origem. Este registro é uma fila de trabalho e não habilita emissão.

### Ordem obrigatória antes de desenvolver

1. **Revalidar a documentação oficial vigente:** leiautes, XSD, domínios, manual, endpoints e regras do ambiente de produção restrita. Não assumir que versão, endpoint ou autenticação descritos em rascunhos antigos continuam válidos.
2. **Resolver a decisão de arquitetura com o proprietário:** SEFIN Nacional diretamente ou provedor intermediário (Focus NFe/Webmania ou outro escolhido formalmente). Não fixar SEFIN direto, Notaas ou outro provedor por inferência.
3. **Auditar o Fiscal existente no checkout e no Supabase remoto:** tabelas, migrations aplicadas, RLS, RBAC, helpers de tenant, Edge Functions, carteira NF-e/NFS-e, faturamento, contas a receber, auditoria e integrações. Distinguir código local de schema realmente implantado.
4. **Produzir desenho de dados e contratos aditivos:** DPS/documento NFS-e, eventos, numeração/idempotência, XML/payload original, armazenamento privado e hashes, histórico de estados e conciliação. Evitar duplicar estruturas fiscais existentes.
5. **Definir segurança e operação:** isolamento por `empresa_id`, autorização no servidor, segredos/certificados exclusivamente server-side, ambientes separados, rotação e trilha de acesso. Nunca expor `service_role`, certificado ou chave privada ao navegador.
6. **Planejar testes e homologação:** DPS válida/rejeitada, consulta, timeout/comunicação indeterminada, idempotência, cancelamento/substituição, conciliação financeira, permissões e isolamento multiempresa.
7. **Só após decisão e autorização explícitas:** implementar em etapas pequenas, com migration aditiva, validação local/CI, inspeção visual da tela, teste no ambiente de homologação e aprovação antes de produção.

### Critérios para liberar a implementação

- Decisão formal do provedor/rota de integração registrada.
- Documentação e XSD vigentes identificados e versionados.
- Schema remoto e migrations aplicadas confirmados.
- Contrato de autenticação, credenciamento, certificados e ambientes validado.
- Modelo de dados sem duplicidade e com isolamento/RLS/RBAC demonstrados.
- Fluxos de DPS, autorização, rejeição, comunicação indeterminada e eventos definidos.
- Conciliação com faturamento e contas a receber aprovada.
- Plano de testes de homologação e critérios de produção aprovados.

### Limites deste registro

Este registro **não** cria tela, rota, migration, tabela, RPC, Edge Function, credencial, certificado ou emissão. Não escolhe provedor. Não autoriza mudança de status fiscal, transmissão ou produção. A especificação original permanece como requisito do proprietário; propostas técnicas adicionais no documento devem ser revalidadas e não são decisões aprovadas automaticamente.
