import { $, select, icon, sw } from './layout.js'
import { clientConfig } from './client-config.js'

export const bridgeForm = () => `<div class="group" id="client-access">
  <div class="panel-head"><h2>Ponte local</h2><span class="hint" id="bridge-status" role="status">Desligada</span></div>
  <p class="hint">Conecte clientes MCP locais confiáveis e o Browser Guard nesta sessão. Os clientes podem ver o status e parar o trabalho. Mude o acesso com a ponte desligada.</p>
  ${sw('client-desktop', 'Pedidos no computador', 'No modo Seguro, você aprova cada entrada do cliente. Clientes não aprovam ações nem leem memórias salvas.')}
  ${sw('client-research', 'Pesquisa na web pública', 'Permite buscas no Firecrawl de até cinco páginas cada. Usa seus créditos e devolve resultados públicos ao cliente.')}
  <div class="button-row"><button type="button" class="soft" data-action="link" id="bridge-button">Ligar ponte</button><button type="button" class="quiet" data-action="config">${icon('plugs-connected')} Conectar um cliente MCP</button></div>
  <div id="pairing" hidden><label>Código de pareamento do Browser Guard<input id="pair" type="password" readonly autocomplete="off"></label><button type="button" class="quiet" data-action="reveal">Mostrar código</button></div>
  <p class="hint" id="guard-hint" hidden>Pareie o Browser Guard na aba que você quer inspecionar. Ele aponta instruções ocultas e pode parar o trabalho.</p>
</div>`
export function bridgePanel({ send, current, notify, protect }) {
  let active = false,
    revision = 0
  $('#client-desktop').checked = true
  function state(data) {
    if (data.access) {
      $('#client-desktop').checked = data.access.desktop
      $('#client-research').checked = data.access.research
    }
    active = !!data.active
    const noWeb = !!current().prefs.local_only || !current().keys.firecrawl
    $('#bridge-button').textContent = active ? 'Desligar ponte' : 'Ligar ponte'
    $('#bridge-status').textContent = active ? 'Ouvindo em 127.0.0.1 · ' + data.port : 'Desligada'
    $('#bridge-status').classList.toggle('active', active)
    $('#client-desktop').disabled = active
    $('#client-research').disabled = active || noWeb
    if (!active && noWeb) $('#client-research').checked = false
    $('#pairing').hidden = $('#guard-hint').hidden = !active
    $('#pair').value = data.pair || ''
    conceal()
  }
  function conceal() {
    $('#pair').type = 'password'
    $('[data-action="reveal"]').textContent = 'Mostrar código'
  }
  async function sync(toggle = false) {
    const version = ++revision
    const settings = toggle
      ? {
          enabled: !active,
          access: { desktop: $('#client-desktop').checked, research: $('#client-research').checked },
        }
      : {}
    const status = await send('bridge', settings)
    if (version === revision) state(status)
  }
  async function config() {
    const launch = await send('client_command')
    const dialog = $('#dialog')
    dialog.innerHTML = `<form id="client-config"><div class="panel-head"><h2>Conectar um cliente MCP</h2><button type="button" class="quiet" id="close-config">Concluir</button></div>
      <p class="hint">Ligue a ponte local e adicione esta entrada no seu cliente. Reinicie o cliente depois de mudar o acesso. Mantenha o app no lugar definitivo.</p>
      <label>Formato${select('format-choice', { desktop: 'JSON de cliente desktop', toml: 'Codex TOML', editor: 'VS Code JSON', antigravity: 'Comando do Antigravity CLI', command: 'Caminho do executável' }, 'Formato do cliente')}</label>
      <label>Configuração local<textarea id="config-text" rows="8" readonly autocomplete="off" spellcheck="false"></textarea></label>
      <div class="button-row"><span class="hint" id="config-note">Sem credenciais.</span><button type="button" id="copy-config" class="soft push">${icon('copy')} Copiar</button></div>
    </form>`
    const area = $('#config-text')
    const refresh = () => {
      const style = $('#format-choice').value
      area.value = clientConfig(style, launch)
      $('#config-note').textContent =
        style === 'command' ? 'Use mcp como único argumento.' : 'Sem credenciais.'
    }
    $('#format-choice').onchange = refresh
    $('#close-config').onclick = () => dialog.close()
    $('#copy-config').onclick = (e) =>
      protect(e.currentTarget, async () => {
        area.focus()
        area.select()
        let success = false
        try {
          await navigator.clipboard.writeText(area.value)
          success = true
        } catch {
          try {
            success = document.execCommand('copy')
          } catch {}
        }
        $('#config-note').textContent = success
          ? 'Copiado para a área de transferência.'
          : 'Selecionado. Use o atalho de copiar do sistema.'
      })
    dialog.onclose = () => dialog.replaceChildren()
    refresh()
    dialog.showModal()
  }
  async function action(kind) {
    if (kind === 'link') {
      await sync(true)
      notify(active ? 'Ponte local ligada' : 'Ponte local desligada')
    }
    if (kind === 'config') await config()
    if (kind === 'reveal') {
      if ($('#pair').type === 'text') conceal()
      else {
        $('#pair').type = 'text'
        $('[data-action="reveal"]').textContent = 'Ocultar código'
      }
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) conceal()
  })
  window.addEventListener('blur', conceal)
  return { sync, action, conceal }
}
