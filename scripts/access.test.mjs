import test from 'node:test'
import assert from 'node:assert/strict'
import { accessPrompt, desktopAccess } from '../public/access.js'

const state = (permissions, screen = true) => ({
  permissions,
  prefs: { screen },
  can_reveal: true,
})

test('A stale approval points to the running app and names only unavailable controls', () => {
  const s = state({ monitor: true })
  const prompt = accessPrompt(s, 'Open Desktop setup to allow Accessibility')
  assert.equal(prompt.label, 'Permitir Acessibilidade')
  assert.deepEqual(prompt.steps, [['accessibility', 'Acessibilidade']])
  assert(prompt.reveal && prompt.hint.includes('esta cópia'))
  assert(!accessPrompt({ ...s, can_reveal: false }, '', true).reveal)
  assert.equal(accessPrompt(state({ accessibility: true }), '', true).label, 'Permitir Monitoramento de Entrada')
})

test('A granted but disconnected listener never shows Ready or asks for another permission', () => {
  const permissions = {
    accessibility: true,
    monitor_allowed: true,
    monitor: false,
  }
  const prompt = accessPrompt(state(permissions), 'Input monitor unavailable')
  assert.deepEqual(prompt.steps, [])
  assert.equal(prompt.label, 'Reconectando entrada')
  assert(!prompt.reveal)
  assert(!desktopAccess(permissions).ready)
  permissions.monitor = true
  assert(desktopAccess(permissions).ready)
  assert.equal(accessPrompt(state(permissions), 'Input monitor unavailable').label, '')
})

test('Voice and recording errors stay separate from desktop setup', () => {
  const s = state({}, false)
  assert.equal(accessPrompt(s, 'Enable screen access').label, 'Ativar computador')
  assert.equal(accessPrompt(s, 'Microphone unavailable').label, 'Permitir Microfone')
  assert.equal(accessPrompt(s, 'Allow Screen Recording').label, 'Permitir Gravação de Tela')
  assert.equal(accessPrompt(s, 'The model timed out').label, '')
  assert.equal(accessPrompt(s).label, '')
})


test('An access receipt from a voice tool asks for the permission that blocked it', () => {
  const s = state({})
  assert.deepEqual(accessPrompt(s, 'Check Accessibility in Desktop setup.').steps, [
    ['accessibility', 'Acessibilidade'],
  ])
  assert.deepEqual(accessPrompt(s, 'Check Screen Recording in Desktop setup.').steps, [
    ['capture', 'Gravação de Tela'],
  ])
})

test('Portuguese access receipts and errors resolve to the same permission', () => {
  const s = state({})
  assert.deepEqual(accessPrompt(s, 'Permita Acessibilidade em Configuração do desktop.').steps, [
    ['accessibility', 'Acessibilidade'],
  ])
  assert.deepEqual(accessPrompt(s, 'Permita Gravação de Tela em Configuração do desktop.').steps, [
    ['capture', 'Gravação de Tela'],
  ])
  assert.equal(accessPrompt(state({}, false), 'Ative o acesso à tela em Configuração do desktop.').label, 'Ativar computador')
  assert.equal(accessPrompt(s, 'Microfone indisponível').label, 'Permitir Microfone')
})
