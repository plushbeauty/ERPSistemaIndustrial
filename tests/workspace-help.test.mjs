/*
@REVISAO: REV-AJUDA-CONTEXTUAL-TESTES-20261129-01
@DATA_REVISAO: 2026-11-29
@ALTERACOES: cobre rotas canônicas, consultas, barras finais e supressão de card nativo.
@STATUS_APROVACAO: PENDENTE_VALIDACAO
*/
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  resolveWorkspaceHelp,
  workspaceRouteFromIntroPath,
} from '../src/help/workspaceHelp.ts'

test('a rota principal resolve introdução e ajuda contextual exatas', () => {
  const help = resolveWorkspaceHelp('/pageprincipal')
  assert.equal(help.source, 'exact')
  assert.equal(help.verified, true)
  assert.equal(help.intro?.title, 'Central de Comando Industrial')
  assert.equal(help.contextual.title, 'Painel principal')
})

test('consulta e barra final não alteram a rota canônica', () => {
  const help = resolveWorkspaceHelp('/pageprincipal/pcp/fichas-processo/?origem=menu#processo')
  assert.equal(help.source, 'exact')
  assert.equal(help.verified, true)
  assert.equal(help.intro?.title, 'Fichas de Processo')
})

test('a introdução pública do cadastro master não recebe prefixo indevido', () => {
  assert.equal(workspaceRouteFromIntroPath('/cadastro-master'), '/cadastro-master')
  const help = resolveWorkspaceHelp('/cadastro-master')
  assert.equal(help.intro?.title, 'Cadastro Master da Empresa')
  assert.equal(help.verified, false)
})

test('tela com card nativo não duplica a introdução do shell', () => {
  const help = resolveWorkspaceHelp('/pageprincipal/compras')
  assert.equal(help.intro, null)
  assert.equal(help.contextual.title, 'Central de Compras')
  assert.equal(help.source, 'contextual')
})

test('rota sem orientação curada permanece explicitamente não verificada', () => {
  const help = resolveWorkspaceHelp('/pageprincipal/rota-inexistente')
  assert.equal(help.intro, null)
  assert.equal(help.source, 'fallback')
  assert.equal(help.verified, false)
  assert.match(help.contextual.title, /^Ajuda —/)
  assert.equal(help.contextual.verified, false)
})

