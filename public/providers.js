import { $, all, icon, option, select, sw, providers, codexPresets, voices, fireIcon } from './layout.js'

const protocols = {
  chat: 'Chat Completions',
  responses: 'OpenAI Responses',
  messages: 'Anthropic Messages',
  ollama: 'Ollama nativo',
}
const providerNames = { codex: 'ChatGPT', claude: 'Claude', gws: 'Google' }
const descriptions = {
  gemini: 'Créditos do Google AI · Usa a mesma chave do Decision 2 e do Gemini Live.',
  carbon: 'Créditos do Google AI · Usa a mesma chave do Decision 2 e do Gemini Live.',
  codex: 'Usa sua assinatura do ChatGPT pelo Codex CLI.',
  claude: 'Usa a conta escolhida pelo Claude Code.',
  openai: 'Usa a Responses API com armazenamento desligado.',
  anthropic: 'Usa a Messages API com sua chave da Anthropic.',
  local: 'Use Ollama, LM Studio ou outro servidor de modelo neste computador.',
  compatible: 'Este endpoint HTTPS recebe seus pedidos. A chave fica presa à base de API salva.',
}
const accounts = ['codex', 'claude']
const statusLabels = {
  signed_out: 'Entre para conectar',
  subscription: 'Conectado',
  token: 'Token OAuth detectado',
  missing: 'CLI não instalado',
  api_key: 'CLI usa cobrança por API',
  other: 'Outro método de autenticação',
  unavailable: 'Não foi possível verificar o login',
}
const model = (name, hint) =>
  `<label class="model-field">ID do modelo<input id="${name}_model" spellcheck="false" autocomplete="off" maxlength="180" placeholder="${hint}"></label>`
function endpoint(name) {
  const local = name === 'local'
  return `<div id="${name === 'local' ? 'local' : 'remote'}-setup" class="server-setup" data-config="${name}" hidden>
    <div class="field-grid"><label>${local ? 'Endereço da API local' : 'Endereço da API HTTPS'}<input id="${name}_url" spellcheck="false" autocomplete="off" maxlength="1024"></label>
    <label>Protocolo${select(name + '_protocol', protocols, 'Protocolo da API')}</label></div>
    <div class="field-grid">${model(name, 'Digite um ID de modelo')}<div class="server-actions">${local ? `<button type="button" class="quiet" data-preset="ollama">Ollama</button><button type="button" class="quiet" data-preset="studio">LM Studio</button>` : `<button type="button" class="quiet" data-preset="router">OpenRouter</button><button type="button" class="quiet" data-panel="keys" data-jump>Chaves de API</button>`}</div></div>
    ${sw(name + '_json', 'Pedir modo JSON', 'Desligue para servidores que só aceitam prompt simples. As ações ainda exigem JSON válido.')}
  </div>`
}
// Distinct local linework lets people recognize their account without loading a remote image.
function emblem(name) {
  const petal = name === 'codex'
  const ink = petal ? '#a4dfce' : '#f3b594'
  const amount = petal ? 8 : 16
  const shape = petal
    ? '<ellipse cx="0" cy="-5.2" rx="5.2" ry="10.1" stroke-width="1.08"/>'
    : '<path d="M-.95 -3.1L-1.55 -14Q0 -17 1.4 -14L.92 -3.1Z" stroke="none" fill="currentColor"/>'
  return `<svg aria-hidden="true" class="account-symbol" viewBox="-19 -19 38 38" color="${ink}" fill="none" stroke="currentColor">${Array.from({ length: amount }, (_, i) => `<g transform="rotate(${(360 * i) / amount})">${shape}</g>`).join('')}</svg>`
}
function account(name) {
  const title = providerNames[name]
  return `<div class="account" data-account="${name}">
    <div class="account-name">${emblem(name)}<strong>${title} <span>${name === 'codex' ? 'Codex CLI' : 'CLI'}</span></strong><small id="${name}-auth" role="status">Verificando login local</small></div>
    <div class="account-controls">
      ${select(name + '_profile', { '': 'Padrão do CLI' }, 'Conta ' + title)}
      <button class="icon-button" data-add-account="${name}" title="Adicionar conta ${title}" aria-label="Adicionar conta ${title}" type="button">${icon('plus')}</button>
      <button class="soft" type="button" data-login="${name}">Entrar com ${title} ${icon('arrow-square-out')}</button>
      <button class="soft" type="button" data-guide="${name}" hidden>Instalar CLI ${icon('arrow-square-out')}</button>
      <button class="soft" type="button" data-use="${name}" hidden>Usar ${title}</button>
    </div>
  </div>`
}
export const pendingLogin =
  () => `<section class="group login-stage" id="login-stage" hidden aria-live="polite">
    <div class="button-row"><strong id="login-title"></strong><button type="button" class="soft push" data-auth="reopen" hidden>Reabrir navegador ${icon('arrow-square-out')}</button><button type="button" class="soft" data-auth="cancel">Cancelar login</button></div>
    <p class="hint">Termine no navegador. O CLI do provedor guarda seu login neste computador.</p>
    <details id="one-time" hidden><summary>O navegador deu um código de uso único?</summary>
      <div class="button-row"><input type="password" spellcheck="false" id="sign-in-code" aria-label="Código de login de uso único" autocomplete="off" placeholder="Cole o código" maxlength="4096"><button type="button" class="soft" data-auth="code">Continuar</button></div>
    </details>
  </section>`
export const providerForm = () => `<div class="group planner-settings">
  <div class="panel-head"><h2>Modelo de execução</h2><span class="plan-kind" id="planner-billing"></span></div>
  <p class="hint">Executa tarefas de várias etapas e responde perguntas. Comandos simples rodam direto. A pesquisa na web usa o Firecrawl. Buscas no Grok rodam no seu navegador.</p>
  <div class="button-row planner-controls"><div class="plan-choice"><span id="plan-symbol"></span>${select('planner', providers, 'Escolha um modelo de execução')}</div>
    <button type="button" data-action="probe" class="soft" title="Testar conexão" aria-label="Testar conexão">${icon('pulse')} Testar</button>
  </div>
  <div class="planner-info"><p class="hint" id="planner-hint"></p><button class="quiet" type="button" data-panel="keys" data-jump id="planner-key">Chaves de API ${icon('arrow-right')}</button></div>
  <div class="test-report" id="probe-result" role="status" hidden></div>
  <div class="planner-model">
  ${endpoint('local') + endpoint('compatible')}
  <div class="model-config" data-config="codex" hidden>
    <label>Modelo e velocidade do Codex${select('codex_preset', codexPresets, 'Modelo e velocidade do Codex')}</label>
    ${model('codex', 'Padrão do CLI')}
    <p class="hint" id="speed-hint" hidden>Rápido e Ultrarrápido gastam mais da sua cota do ChatGPT. A disponibilidade depende da conta conectada.</p>
  </div>
  ${['claude', 'openai', 'anthropic'].map((name) => `<div class="model-config" data-config="${name}" hidden>${model(name, accounts.includes(name) ? 'Padrão do CLI' : 'Digite o ID do modelo')}</div>`).join('')}
  <button type="button" data-action="models" class="quiet" hidden>${icon('list')} Listar modelos</button>
  </div>
  <div id="model-list" hidden><label>Modelos disponíveis${select('discovered-models', {}, 'Modelos disponíveis')}</label></div>
  <div class="connection-path" role="group" aria-label="Serviços desta configuração">
    <span>${icon('crosshair')}<span id="target-info"></span></span>
    <button type="button" class="quiet" data-panel="voice" data-jump>${icon('waveform')}<span id="voice-info"></span></button>
    <button type="button" class="quiet" data-panel="keys" data-jump>${fireIcon}<span id="research-info"></span></button>
  </div>
</div>
<div class="group subscriptions">
  <div class="panel-head"><h2>Assinaturas</h2>${icon('fingerprint')}</div>
  <div id="account-rows">${accounts.map(account).join('')}</div>
  <p class="hint account-tip">Adicione um perfil para separar logins de trabalho e pessoais.</p>
  <div id="token-source" hidden>${sw('claude_use_token', 'Usar token OAuth do Claude', 'Usa o token da configuração na sua pasta pessoal em vez do perfil de CLI escolhido.')}</div>
  <p id="subscriptions-off" class="hint" hidden>Contas na nuvem pausadas. Desligue Só no dispositivo e salve para reconectar.</p>
</div>
<div class="group privacy-control">
  <h2>Política de conexão</h2>
  ${sw('local_only', 'Só no dispositivo', 'Usa modelo local, entrada por texto e memória local. Bloqueia pedidos à nuvem feitos pelo app. Confira se o servidor do modelo também roda localmente.')}
  ${sw('reflex', 'Gemini Decision 2', 'Escolhe a próxima ação conforme a tarefa avança. Usa sua chave da API do Google durante tarefas ativas.')}
  <div class="field-grid" id="budget-line"><label>Orçamento diário do Decision em USD<input id="budget" type="number" step="0.001" min="0" max="10000"></label><p class="hint">Estimado em US$ 0,10 por milhão de tokens de entrada. O contador zera à meia-noite UTC.</p></div>
</div>`

export function providerPanel({ current, send, notify, values, changed, probe, protect }) {
  let waiting = null,
    request = 0,
    lastHealth = null,
    expiry = null
  const writeStatus = (text, tone = 'neutral') => {
    const el = $('#probe-result')
    el.hidden = !text
    el.dataset.tone = tone
    el.textContent = text
  }
  function accountStatus(health) {
    lastHealth = health
    const blocked = health?.offline || $('#local_only').checked || current()?.prefs.local_only
    $('#account-rows').hidden = !!blocked
    $('#token-source').hidden = !!blocked || !(current()?.claude_token || $('#claude_use_token').checked)
    $('#subscriptions-off').hidden = !blocked
    $('.account-tip').hidden = !!blocked
    for (const name of accounts) {
      const status = health?.accounts?.[name]
      const state = status?.state
      const ready = ['subscription', 'token'].includes(state)
      const token = name === 'claude' && $('#claude_use_token').checked
      const box = $('[data-account="' + name + '"]')
      const value = $('#' + name + '_profile')
      const known = new Set(['', ...(health?.profiles?.[name] || []), value.value])
      const old = value.value
      value.innerHTML = [...known].map((p) => option(p, p || 'Padrão do CLI')).join('')
      value.value = old
      value.disabled = token
      box.querySelector('[data-add-account]').disabled = token
      box.dataset.ready = ready ? 'true' : 'false'
      $('#' + name + '-auth').textContent = [
        state ? statusLabels[state] || 'Verifique o login' : 'Verificando login local',
        status?.plan,
      ]
        .filter(Boolean)
        .join(' · ')
      box.querySelector('[data-login]').hidden = ready || state === 'missing' || token
      box.querySelector('[data-guide]').hidden = state !== 'missing'
      const use = box.querySelector('[data-use]')
      use.hidden = !ready
      use.textContent = $('#planner').value === name ? 'Escolhido' : 'Usar ' + providerNames[name]
      use.disabled = $('#planner').value === name
    }
  }
  const update = (invalidate = false) => {
    const { prefs, keys } = current() || {}
    if (!prefs) return
    const chosen = $('#planner').value
    const family = { openai: 'codex', anthropic: 'claude', carbon: 'gemini' }[chosen] || chosen
    $('#plan-symbol').innerHTML = accounts.includes(family)
      ? emblem(family)
      : icon({ gemini: 'compass', local: 'monitor', compatible: 'plugs-connected' }[family] || 'stack-simple')
    $('.planner-settings').dataset.family = family
    for (const node of all('[data-config]')) node.hidden = node.dataset.config !== chosen
    const locked = $('#local_only').checked
    for (const id of ['planner', 'reflex', 'embedding', 'allow-workspace', 'voice'])
      $('#' + id).disabled = locked
    const target = $('#reflex').checked && keys.google
    $('#target-info').textContent = target ? 'Decision 2' : 'Alvo pelo modelo'
    $('#voice-info').textContent = voices[$('#voice').value]
    $('#research-info').textContent = locked ? 'Nuvem desligada' : keys.firecrawl ? 'Firecrawl' : 'Conectar pesquisa'
    $('#budget-line').hidden = !$('#reflex').checked
    $('#planner-hint').textContent = descriptions[chosen]
    $('#planner-billing').textContent = accounts.includes(chosen)
      ? 'Conta do CLI'
      : chosen === 'local'
        ? 'Local'
        : chosen === 'compatible'
          ? 'Endpoint próprio'
          : 'Cobrança por API'
    $('#planner-key').hidden = !['gemini', 'carbon', 'openai', 'anthropic'].includes(chosen)
    const fast = chosen === 'codex' && $('#codex_preset').value !== 'standard'
    $('#codex_model').closest('label').hidden = fast
    $('#speed-hint').hidden = !fast
    $('[data-action="models"]').hidden =
      fast || !['local', 'compatible', 'openai', 'anthropic', 'codex'].includes(chosen)
    for (const name of ['local', 'compatible'])
      $('#' + name + '_json').closest('label').hidden = $('#' + name + '_protocol').value === 'messages'
    if (invalidate) {
      request++
      $('#model-list').hidden = true
      writeStatus('')
    }
    accountStatus(lastHealth)
  }
  async function check(list) {
    const draft = values()
    const req = ++request
    const name = providers[draft.vessel]
    writeStatus(list ? 'Buscando modelos…' : 'Aguardando ' + name + '…')
    try {
      const data = await send(list ? 'list_models' : 'test_provider', { draft })
      if (req !== request) return
      if (list) {
        const options = data.models || []
        $('#discovered-models').innerHTML =
          option('', 'Escolha um modelo') + options.map((v) => option(v, v)).join('')
        $('#model-list').hidden = false
        $('#discovered-models').focus()
        writeStatus(options.length + (options.length === 1 ? ' disponível' : ' disponíveis') + ' · Escolha um modelo abaixo.', 'good')
      } else {
        writeStatus(name + ' respondeu em ' + Number(data.ms).toLocaleString() + ' ms.', 'good')
      }
    } catch (e) {
      if (req === request) writeStatus(String(e), 'bad')
    }
  }
  function addProfile(name) {
    const d = $('#dialog')
    d.innerHTML = `<form id="profile-form"><h2>Adicionar conta ${providerNames[name]}</h2><p class="hint">Escolha um nome para este login. Seu CLI padrão fica separado. Use até 24 letras minúsculas, números, hífens ou sublinhados.</p>
      <label>Nome do perfil<input id="profile-slug" maxlength="24" autocomplete="off" placeholder="trabalho" required pattern="[a-z0-9_\\-]{1,24}"></label>
      <div class="button-row"><button type="button" class="quiet push" id="cancel-profile">Cancelar</button><button class="primary">Adicionar perfil</button></div></form>`
    $('#cancel-profile').onclick = () => d.close()
    $('#profile-form').onsubmit = (e) => {
      e.preventDefault()
      const nameField = $('#profile-slug')
      const slug = nameField.value.trim()
      if (!/^[a-z0-9_-]{1,24}$/.test(slug)) return
      const target = $('#' + name + '_profile')
      if (!Array.from(target.options).some((o) => o.value === slug))
        target.insertAdjacentHTML('beforeend', option(slug, slug))
      target.value = slug
      d.close()
      target.dispatchEvent(new Event('input', { bubbles: true }))
    }
    d.onclose = () => d.replaceChildren()
    d.showModal()
    $('#profile-slug').focus()
  }
  function showLogin(pending) {
    waiting = pending
    $('#login-stage').hidden = !pending
    $('#preferences').inert = !!pending
    $('[data-action="refresh"]').disabled = !!pending
    if (!pending) {
      $('#sign-in-code').value = ''
      $('#one-time').open = false
      clearTimeout(expiry)
      return
    }
    $('#login-title').textContent = 'Continuar com ' + providerNames[pending.name]
    $('#one-time').hidden = pending.name !== 'claude'
    $('[data-auth="reopen"]').hidden = !pending.can_reopen
    $('#scroll').scrollTop = 0
  }
  async function pollLogin(id, resumed) {
    if (waiting?.id !== id) return
    let v
    try {
      v = await send('login_state')
    } catch {
      v = null
    }
    if (waiting?.id !== id) return
    if (v?.id === id) {
      $('[data-auth="reopen"]').hidden = !v.can_reopen
      expiry = setTimeout(() => pollLogin(id, resumed), 950)
    } else if (resumed) {
      showLogin(null)
      await probe()
    }
  }
  async function start(name) {
    if (waiting) return
    $('#notice').hidden = true
    const id = crypto.randomUUID()
    showLogin({ id, name })
    expiry = setTimeout(() => pollLogin(id, false), 650)
    try {
      await send('login', { id, name, draft: values() })
      notify('Login do ' + providerNames[name] + ' verificado')
    } finally {
      showLogin(null)
      await probe()
    }
  }
  function health(v) {
    accountStatus(v)
    if (v?.login && !waiting) {
      showLogin(v.login)
      pollLogin(v.login.id, true)
    }
  }
  async function action(el) {
    const { auth, login, preset, guide, use, addAccount, action } = el.dataset
    if (action === 'probe' || action === 'models') return check(action === 'models')
    if (guide) return send('setup_guide', { name: guide })
    if (login) return start(login)
    if (auth && waiting) {
      const code = $('#sign-in-code').value.trim()
      $('#sign-in-code').value = ''
      await send('login_control', { id: waiting.id, action: auth, ...(auth === 'code' ? { code } : {}) })
      if (auth === 'code') $('#one-time').open = false
      return
    }
    if (addAccount) return addProfile(addAccount)
    if (use) {
      $('#planner').value = use
      changed()
      $('#scroll').scrollTop = 0
    }
    if (preset) {
      const target = preset === 'router' ? 'compatible' : 'local'
      const [url, protocol] = {
        ollama: ['http://127.0.0.1:11434', 'ollama'],
        studio: ['http://127.0.0.1:1234/v1', 'chat'],
        router: ['https://openrouter.ai/api/v1', 'chat'],
      }[preset]
      $('#' + target + '_url').value = url
      $('#' + target + '_protocol').value = protocol
      changed()
    }
  }
  function input(el) {
    if (el.id === 'local_only' && el.checked) {
      $('#planner').value = 'local'
      $('#voice').value = 'text'
      for (const k of ['reflex', 'embedding', 'allow-workspace']) $('#' + k).checked = false
    }
    if (el.id === 'discovered-models' && el.value) {
      $('#' + $('#planner').value + '_model').value = el.value
    }
    if (['claude_profile', 'codex_profile', 'claude_use_token', 'local_only'].includes(el.id)) {
      lastHealth = null
      queueMicrotask(() => protect(null, probe))
    }
  }
  return { health, update, input, action }
}
