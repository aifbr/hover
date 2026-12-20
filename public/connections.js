import { geminiSettings, catalogDialog, catalog } from './voice-catalog.js'
import { bridgeForm, bridgePanel } from './bridge.js'
import { providerForm, providerPanel, pendingLogin } from './providers.js'
import { $, all, icon, safe, option, select, sw, header, voices, googleVoice, fireIcon } from './layout.js'

const services = {
  google: 'Google AI',
  fish: 'Fish Audio',
  firecrawl: 'Firecrawl',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  compatible: 'API compatível',
}
const permissionNames = {
  accessibility: 'Acessibilidade',
  monitor: 'Monitoramento de Entrada',
  capture: 'Gravação de Tela',
  microphone: 'Microfone',
}
const sections = {
  planner: 'Execução',
  voice: 'Voz',
  permissions: 'Acesso ao computador',
  keys: 'Chaves de API',
  integrations: 'Integrações',
}
const field = (key, title, hint = '', more = '') =>
  `<label>${title}<input id="${key}" placeholder="${hint}" autocomplete="off" ${more}></label>`
const consent = () => `<div class="group"><h2>Acesso ao computador</h2>
${sw('screen', 'Ler a janela ativa', 'Permite que seu modelo e o Decision 2 vejam o título da janela e os rótulos dos controles. O OCR lê controles personalizados.')}
${sw('incognito_shield', 'Proteção de janela anônima', 'Não lê nada em janelas anônimas, InPrivate ou de navegação privada: nem texto, controles, URLs ou capturas.')}
${sw('pixels', 'Incluir imagens da janela', 'Envia uma captura de tela quando possível. Esconda conteúdo privado antes de começar.')}
${sw('thumbnails', 'Salvar prévias locais', 'Guarda capturas pequenas no seu registro de atividade. As exportações incluem essas imagens.')}
</div>
<div class="group"><h2>Permissões do sistema</h2><p class="hint">O controle do computador usa Acessibilidade e Monitoramento de Entrada. O acesso atualiza sozinho. Imagens e voz são opcionais.</p>
<div class="provider-line" id="repair-access" hidden><span><strong>Já está ativo?</strong><small>Troque a entrada antiga do Ateliê por esta cópia.</small></span><button type="button" class="soft" data-action="reveal-app">Mostrar Ateliê no Finder</button></div>
${Object.entries(permissionNames)
  .map(
    ([kind, title]) =>
      `<div class="provider-line"><span><strong>${title}</strong><small id="permission-${kind}">Verificando</small></span><button class="soft" data-permission="${kind}" type="button">Abrir ajustes ${icon('arrow-square-out')}</button></div>`,
  )
  .join('')}
</div>`
function form() {
  return `${header('Conexões', 'Escolha o que executa tarefas, responde perguntas e pesquisa na web.', `<button data-action="refresh" class="soft">${icon('arrow-clockwise')} Atualizar</button>`)}
    <div class="config-tabs" aria-label="Ajustes de conexão" role="tablist">${Object.entries(sections)
      .map(
        ([name, label]) =>
          `<button class="tab" id="choose-${name}" role="tab" aria-controls="settings-${name}" data-panel="${name}">${label}</button>`,
      )
      .join('')}</div>
    ${pendingLogin()}
    <form id="preferences" aria-label="Preferências de conexão"><div class="group-wrap">
    <div data-section="planner">${providerForm()}</div>
    <div data-section="voice" hidden>
       <div class="group voice-setup">
       <aside class="voice-portrait"><img width="230" height="119" alt="" id="voice-print" loading="lazy">
         <h2 id="voice-title"></h2>
         <p id="voice-description"></p>
         <span id="audio-capabilities"></span>
       </aside>
       <div class="voice-fields">
       <div class="field-grid"><label>Serviço${select('voice', voices, 'Serviço de voz')}</label><label>Microfone${select('mic', { '': 'Padrão do sistema' }, 'Microfone')}</label></div>
        <div id="mic-options">${sw('direct_mic', 'Entrada direta', 'Aumenta interfaces com sinal baixo. Use fones e o padrão do sistema para um microfone de estúdio no Mac na entrada 1.')}</div>
        <div id="fish-voice">${field('fish_voice', 'ID de voz', 'Padrão da conta')}</div>
        <p class="hint" id="fish-live-note" hidden>Usa o Fish Realtime1-Mini com uma chave de API do Fish. Não precisa de agente privado. O tempo conectado é cobrado mesmo no mudo. Áudio, resultados de ferramentas e transcrições vão para o Fish conforme a retenção da sua conta.</p>
        <div id="agent">
          <p class="hint">As chamadas usam o saldo da sua conta Fish Audio.</p>
          <div class="field-grid">${field('agent_id', 'ID do agente privado', 'Criado na configuração')}</div>
          <p class="hint">A configuração liga seis ferramentas locais a um agente privado. A gravação fica desligada.</p>
          <div class="button-row"><button class="soft" type="button" data-action="setup-agent">Configurar agente privado</button><button type="button" class="soft" data-action="verify-agent">Verificar agente</button></div>
        </div>
        ${geminiSettings()}
        <p class="hint" id="text-hint" hidden>Digite um comando ou use o ditado no campo de comando.</p>
       </div>
      </div>
    </div>
    <div data-section="permissions" hidden>${consent()}</div>
    <div data-section="keys" hidden>
      <div class="group"><h2>Chaves de API</h2><p class="hint">Chaves novas ficam no gerenciador de credenciais do sistema. Remover uma restaura a chave do seu arquivo de ambiente na pasta pessoal. Chaves salvas nunca são exibidas.</p><p class="hint" id="bound-key"></p>
        ${Object.entries(services)
          .map(
            ([key, title]) =>
              `<div class="provider-line"><span><strong>${key === 'firecrawl' ? fireIcon : ''}${title}</strong><small id="key-${key}"></small></span><button class="soft" data-key="${key}" type="button">Gerenciar chave</button></div>`,
          )
          .join('')}
      </div>
    </div>
    <div data-section="integrations" hidden>
      <div class="group"><h2>Memória e Workspace</h2>
        ${sw('embedding', 'Busca semântica na memória', 'Gera vetores com o Google Embedding 2. Fatos salvos e termos de busca vão para o Google. A busca por palavra-chave fica local.')}
        ${sw('allow-workspace', 'Ativar Google Workspace', 'Usa o Workspace CLI local para e-mail e agenda. Rascunhos pedem uma revisão separada.')}
        <p id="gws-status" class="hint"></p>
        <div class="button-row"><button data-login="gws" type="button" class="soft" id="login-workspace" hidden>Entrar com Google ${icon('arrow-square-out')}</button><span class="hint" id="gws-note" hidden>Pede acesso de leitura ao Gmail e à Agenda.</span></div>
      </div>
      ${bridgeForm()}
      <div class="group"><h2>Perfil local</h2><div class="field-grid">${field('display_name', 'Nome de exibição', 'Opcional', 'maxlength="32"') + field('timezone', 'Fuso horário', 'local', 'maxlength="64"')}</div><p class="hint">Use local para o fuso do sistema ou digite um nome IANA, como America/Sao_Paulo.</p></div><div class="group"><h2>Aplicativo</h2><div class="button-row"><button class="quiet" type="button" data-action="licenses">Licenças da interface</button><button type="button" class="soft danger push" data-action="quit">Sair do Ateliê</button></div></div>
    </div>
    </div><footer class="save-bar"><span class="hint" id="save-hint">As mudanças valem quando você salva.</span><div class="button-row"><button type="button" class="quiet" id="discard-settings" data-action="discard" hidden>Descartar</button><button class="primary">Salvar ajustes ${icon('check')}</button></div></footer>
    </form>`
}
export function connections({ send, save, refresh, current, notify, protect }) {
  const root = $('#connections')
  root.innerHTML = form() + catalogDialog()
  const library = catalog({ current, changed, send })
  const micReady = !!navigator.mediaDevices?.getUserMedia
  const rtc = !!window.RTCPeerConnection,
    pcm = !!window.AudioWorkletNode
  const portraits = {
    fish_realtime: [
      'Fala para fala',
      'Fale à vontade ou interrompa. O Fish ouve sua voz direto e pode usar suas ferramentas.',
    ],
    fish: ['Full duplex', 'O Fish Audio usa o Live 3. Você pode interromper e mudar de rumo enquanto ele fala.'],
    duplex: ['Full duplex', 'Fale e ouça ao mesmo tempo. Otimizado para inglês.'],
    gemini: ['Multilíngue', 'Escolha uma voz e um sotaque para a conversa do dia a dia.'],
    gemini4: ['Live clássico', 'Mantém a experiência de voz anterior do Gemini.'],
    text: ['Só texto', 'Use o teclado sem sessão de voz na nuvem.'],
  }
  let dirty = false,
    activePanel = 'planner',
    version = null,
    generation = 0
  const bridge = bridgePanel({ send, current, notify, protect })
  const provider = providerPanel({ current, send, notify, values, changed, probe, protect })
  for (const x of all('[data-section]')) {
    x.id = 'settings-' + x.dataset.section
    x.setAttribute('role', 'tabpanel')
    x.setAttribute('aria-labelledby', 'choose-' + x.dataset.section)
    x.tabIndex = -1
  }
  const panel = (name = activePanel, focus = true) => {
    if (!(name in sections)) return
    bridge.conceal()
    activePanel = name
    const target = $('#settings-' + name)
    // Reattach the form after a native hide/show. This refreshes the accessibility
    // subtree in the hosted webview while keeping unsaved inputs and listeners.
    const form = $('#preferences')
    if (focus && form) {
      form.remove()
      root.appendChild(form)
    }
    for (const x of all('[data-section]')) x.hidden = x !== target
    for (const x of all('.config-tabs [data-panel]')) {
      const selected = x.dataset.panel === name
      x.classList.toggle('active', selected)
      x.setAttribute('aria-selected', String(selected))
      x.tabIndex = selected ? 0 : -1
    }
    if (focus) target.focus({ preventScroll: true })
    $('#scroll').scrollTop = 0
  }
  panel('planner', false)
  $('.config-tabs').onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const keys = Object.keys(sections)
    const i = keys.indexOf(activePanel)
    const next =
      keys[
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? keys.length - 1
            : (i + keys.length + (e.key === 'ArrowRight' ? 1 : -1)) % keys.length
      ]
    panel(next, false)
    $('#choose-' + next).focus()
  }
  const change = () => {
    const voice = $('#voice').value
    library.update(voice)
    const portrait = portraits[voice] || portraits.text
    $('#voice-title').textContent = portrait[0]
    $('#voice-description').textContent = portrait[1]
    const print = voice === 'fish_realtime' ? 'fish' : voice
    $('#voice-print').src = './instrument-' + (Object.hasOwn(portraits, print) ? print : 'text') + '.svg'
    const supported = micReady && (voice === 'fish' ? rtc : voice === 'duplex' ? rtc || pcm : pcm)
    const badge = $('#audio-capabilities')
    badge.textContent =
      voice === 'text' ? 'Microfone desligado' : supported ? 'Áudio suportado' : 'Áudio indisponível'
    badge.dataset.ready = voice === 'text' ? 'off' : String(supported)
    badge.title = supported ? 'Confere os recursos de áudio do navegador. Você ainda precisa liberar o microfone.' : ''
    $('#fish-voice').hidden = !['fish', 'fish_realtime'].includes(voice)
    $('#fish-live-note').hidden = voice !== 'fish_realtime'
    $('#agent').hidden = voice !== 'fish'
    $('#gemini-audio').hidden = !googleVoice(voice)
    $('#gemini-mode').textContent =
      voice === 'duplex'
        ? 'Só áudio. O Google cobra o tempo conectado, mesmo no mudo. Encerre a chamada para parar a cobrança.'
        : 'Aperte Espaço para interromper uma resposta. Seu microfone pausa durante a reprodução para evitar eco.'
    $('#text-hint').hidden = voice !== 'text'
    $('#mic').disabled = voice === 'text'
    $('#mic-options').hidden = voice === 'text'
    $('#pixels').disabled = $('#thumbnails').disabled = !$('#screen').checked
    provider.update(dirty)
  }
  const render = (s = current(), force = false) => {
    if (!s?.prefs) return
    const source = {
      vault: 'Credenciais do sistema',
      home: 'Configuração da pasta pessoal',
      environment: 'Ambiente do processo',
    }
    for (const name in services)
      $('#key-' + name).textContent = s.keys[name] ? source[s.sources?.[name]] || 'Chave disponível' : 'Sem chave'
    $('#bound-key').textContent =
      'Chaves da API compatível ficam presas ao endereço salvo ' + s.prefs.compatible_url
    if (s.router_key && !s.keys.compatible)
      $('#key-compatible').textContent = 'Chave OpenRouter · Só o endpoint padrão'
    for (const name in permissionNames)
      $('#permission-' + name).textContent = s.permissions[name]
        ? 'Disponível'
        : name === 'monitor' && s.permissions.monitor_allowed
          ? 'Reconectando'
          : 'Desligado'
    $('#repair-access').hidden =
      !s.can_reveal ||
      (s.permissions.accessibility && (s.permissions.monitor || s.permissions.monitor_allowed))
    if (!force && dirty) {
      if (version && s.settings_id !== version)
        $('#save-hint').textContent = 'Os ajustes mudaram. Descarte este rascunho para recarregar.'
      return
    }
    version = s.settings_id
    for (const [k, v] of Object.entries(s.prefs)) {
      const el = $('#' + (k === 'vessel' ? 'planner' : k === 'workspace' ? 'allow-workspace' : k))
      if (!el || !root.contains(el)) continue
      if (el.type === 'checkbox') el.checked = v
      else {
        if (el.tagName === 'SELECT' && v && !Array.from(el.options).some((o) => o.value === v))
          el.insertAdjacentHTML(
            'beforeend',
            option(
              v,
              k.endsWith('_profile') || ['gemini_locale', 'gemini_voice', 'duplex_voice'].includes(k)
                ? v
                : 'Escolhido antes',
            ),
          )
        el.value = v
      }
    }
    dirty = false
    $('#discard-settings').hidden = true
    $('#save-hint').textContent = 'As mudanças valem quando você salva.'
    change()
  }
  function values() {
    const next = { ...current().prefs }
    for (const key in current().prefs) {
      const el = $('#' + (key === 'vessel' ? 'planner' : key === 'workspace' ? 'allow-workspace' : key))
      if (el && root.contains(el))
        next[key] =
          el.type === 'checkbox' ? el.checked : el.type === 'number' ? el.valueAsNumber : el.value.trim()
    }
    if (!next.screen) {
      next.pixels = false
      next.thumbnails = false
    }
    return next
  }
  async function commit() {
    if (!$('#preferences').reportValidity()) throw Error('Confira seus ajustes.')
    const v = values()
    if (v.timezone && v.timezone !== 'local') {
      try {
        new Intl.DateTimeFormat([], { timeZone: v.timezone })
      } catch {
        throw Error('Digite um fuso horário válido ou use local.')
      }
    } else v.timezone = 'local'
    $('#preferences').inert = true
    try {
      await save({ ...v, onboarded: true }, version)
      render(current(), true)
    } finally {
      $('#preferences').inert = false
    }
    if (!v.workspace) $('#login-workspace').hidden = $('#gws-note').hidden = true
    probe().catch((e) => notify(e, true))
  }
  async function probe() {
    render()
    const id = ++generation
    await Promise.allSettled([
      send('auth_status', { draft: values() })
        .then((v) => {
          if (generation !== id) return
          provider.health(v)
          const enabled = current().prefs.workspace
          $('#gws-status').textContent = !v.gws
            ? 'Instale o Workspace CLI para entrar.'
            : !enabled
              ? 'Workspace instalado. Ative e salve para conferir o login.'
              : (v.workspace_signed_in ? 'Conectado ao Workspace. ' : 'Entre com o Workspace CLI. ') +
                (v.drafts ? 'Assistente de rascunho instalado.' : 'Falta o assistente de rascunho.')
          $('#gws-note').hidden = $('#login-workspace').hidden = !enabled || !v.gws || v.workspace_signed_in
        })
        .catch((error) => {
          if (id === generation) notify(error, true)
        }),
      bridge.sync().catch((error) => notify(error, true)),
      navigator.mediaDevices?.enumerateDevices().then((devices) => {
        if (generation !== id) return
        const prev = $('#mic').value
        $('#mic').innerHTML =
          option('', 'Padrão do sistema') +
          devices
            .filter((x) => x.kind === 'audioinput' && x.deviceId)
            .map((x, i) => option(x.deviceId, x.label || 'Entrada ' + (i + 1)))
            .join('')
        if (prev && !Array.from($('#mic').options).some((o) => o.value === prev))
          $('#mic').insertAdjacentHTML('beforeend', option(prev, 'Entrada salva'))
        $('#mic').value = prev
      }),
    ])
  }
  function editKey(name) {
    if (
      name === 'compatible' &&
      ($('#compatible_url').value.trim() !== current().prefs.compatible_url ||
        $('#compatible_protocol').value !== current().prefs.compatible_protocol)
    ) {
      notify('Salve o endpoint antes de gerenciar a chave dele.', true)
      return
    }
    const expected = current().settings_id
    const dialog = $('#dialog')
    dialog.innerHTML = `<form id="credential"><h2>Chave ${services[name]}</h2><p class="hint">Use uma chave separada para cada serviço. Sua chave atual continua oculta.</p>${name === 'compatible' ? '<p class="hint">Para ' + safe(current().prefs.compatible_url) + '</p>' : ''}<input type="password" required autocomplete="off" maxlength="2048" placeholder="Cole a chave" aria-label="Nova chave de API"><div class="button-row"><button class="quiet danger" type="button" id="remove-key">Remover chave salva</button><button type="button" class="soft push" id="cancel-key">Cancelar</button><button class="primary">Salvar chave</button></div></form>`
    const update = (value) =>
      protect(null, async () => {
        $('#credential input').value = ''
        dialog.close()
        await send('key', { name, value, expected })
        await refresh()
        notify(value ? 'Chave salva' : 'Chave salva removida')
      })
    $('#credential').onsubmit = (e) => {
      e.preventDefault()
      update($('#credential input').value.trim())
    }
    $('#remove-key').onclick = () => update('')
    $('#cancel-key').onclick = () => dialog.close()
    dialog.onclose = () => dialog.replaceChildren()
    dialog.showModal()
  }
  function changed() {
    dirty = true
    change()
    $('#discard-settings').hidden = false
    $('#save-hint').textContent = 'Mudanças não salvas'
  }
  $('#preferences').oninput = (e) => {
    if (e.target.closest('#client-access')) return
    provider.input(e.target)
    changed()
  }
  $('#preferences').onsubmit = (e) => {
    e.preventDefault()
    protect(e.submitter, async () => {
      await commit()
      notify('Ajustes salvos')
    })
  }
  root.onclick = (e) => {
    const el = e.target.closest('button')
    if (!el) return
    const { panel: name, login, key, permission, action } = el.dataset
    if (name) return panel(name)
    if (action === 'licenses')
      return protect(el, async () => {
        const { files } = await import('ui:licenses')
        const dialog = $('#dialog')
        if (dialog.open || !el.isConnected || root.hidden) return
        dialog.innerHTML = `<form method="dialog"><div class="panel-head"><h2>Licenças da interface</h2><button class="soft" autofocus>Concluir</button></div><div class="license-list">${files.map((file) => `<details><summary>${safe(file.name)} <small>${safe(file.version)}</small></summary><pre>${safe(file.terms)}</pre></details>`).join('')}</div></form>`
        dialog.onclose = () => dialog.replaceChildren()
        dialog.showModal()
      })
    if (action === 'browse-voices') return protect(el, library.show)
    if (
      login ||
      el.matches('[data-auth],[data-use],[data-guide],[data-preset],[data-add-account]') ||
      ['models', 'probe'].includes(action)
    ) {
      e.preventDefault()
      return protect(el, () => provider.action(el))
    }
    if (key) return editKey(key)
    if (!login && !permission && !action) return
    e.preventDefault()
    protect(el, async () => {
      if (action === 'discard') {
        render(current(), true)
        provider.update(true)
        await probe()
        notify('Ajustes salvos restaurados')
      }
      if (action === 'reveal-app' && e.isTrusted) await send('reveal_app')
      if (permission) await send('permission', { kind: permission })
      if (action === 'refresh') {
        await send('reload_keys', { expected: current().settings_id })
        await refresh()
        await probe()
        notify('Status das conexões atualizado')
      }
      if (action === 'setup-agent' || action === 'verify-agent') {
        if (action === 'setup-agent') {
          await commit()
          await send('agent_setup')
          await refresh()
          render(current(), true)
        }
        const check = await send('agent_verify', { agent_id: $('#agent_id').value.trim() })
        if (
          !check.duplex ||
          !check.live ||
          !check.private ||
          check.recording !== false ||
          !check.clients ||
          check.tools !== 6
        )
          throw Error('Confira privacidade, gravação, ferramentas e status ao vivo do agente antes de começar.')
        notify('Agente privado pronto · Seis ferramentas · Gravação desligada')
      }
      if (['link', 'config', 'reveal'].includes(action)) return bridge.action(action)
      if (action === 'quit') await send('quit')
    })
  }
  return { render, probe, panel, stopPreview: library.stop, dirty: () => dirty }
}
