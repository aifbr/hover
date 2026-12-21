// A working physical-input listener is required even after a grant. Keep
// unrelated errors out of setup and never submit work from a settings update.
const labels = {
  accessibility: 'Acessibilidade',
  monitor: 'Monitoramento de Entrada',
  capture: 'Gravação de Tela',
  microphone: 'Microfone',
}
// Voice receipts and the native backend may describe the blocked permission
// in English or in Portuguese. Both resolve to the same permission key.
const focusKeys = {
  Accessibility: 'accessibility',
  'Input Monitoring': 'monitor',
  'Screen Recording': 'capture',
  Acessibilidade: 'accessibility',
  'Monitoramento de Entrada': 'monitor',
  'Gravação de Tela': 'capture',
}
const focusPattern =
  /^(?:Check (Accessibility|Input Monitoring|Screen Recording) in Desktop setup|Permita (Acessibilidade|Monitoramento de Entrada|Gravação de Tela) em Configuração do desktop)\.$/

export function desktopAccess(permissions = {}) {
  const missing = []
  if (!permissions.accessibility) missing.push(['accessibility', labels.accessibility])
  if (!permissions.monitor && !permissions.monitor_allowed) missing.push(['monitor', labels.monitor])
  const reconnecting = !permissions.monitor && !!permissions.monitor_allowed
  return { missing, reconnecting, ready: !missing.length && !reconnecting }
}

function focusedPermission(issue) {
  const match = focusPattern.exec(issue)
  return match ? focusKeys[match[1] || match[2]] : undefined
}

export function accessPrompt(state, issue = '', setup = false) {
  const p = state.permissions || {}
  const desktop =
    setup ||
    /screen access|screen context|active window|accessibility|input monitor|desktop (access|control|setup)|acesso à tela|janela ativa|acessibilidade|monitoramento de entrada|configuração do desktop|acesso ao computador|controle do computador|contexto da tela|monitor de entrada|controle do desktop|acesso ao desktop/i.test(
      issue,
    )
  const access = desktopAccess(p)
  const enable = desktop && !state.prefs.screen
  const focus = focusedPermission(issue)
  const steps =
    !desktop || (!setup && focus === 'capture')
      ? []
      : setup || !focus
        ? access.missing
        : access.missing.filter(([key]) => key === focus)
  if (/Screen Recording|Screen capture|Gravação de Tela|captura de tela/i.test(issue) && !p.capture)
    steps.push(['capture', labels.capture])
  if (/microphone|audio input|NotAllowedError|microfone/i.test(issue) && !p.microphone)
    steps.push(['microphone', labels.microphone])
  if (enable)
    return {
      enable,
      steps: [],
      label: 'Ativar computador',
      hint: 'Compartilhe os rótulos da janela ativa com seu modelo para controlar o computador.',
    }
  if (steps.length) {
    const reveal = !!state.can_reveal && steps.some(([key]) => ['accessibility', 'monitor'].includes(key))
    return {
      steps,
      reveal,
      label: 'Permitir ' + steps[0][1],
      hint: reveal
        ? 'Já ativo? Troque a entrada antiga do Ateliê por esta cópia.'
        : 'Permita o acesso nos ajustes do sistema. O Ateliê confere de novo sozinho.',
    }
  }
  if (desktop && access.reconnecting && (setup || !focus || focus === 'monitor'))
    return {
      steps,
      label: 'Reconectando entrada',
      hint: 'O acesso está ativo. Reinicie o Ateliê se o monitor de entrada continuar offline.',
    }
  return { steps, label: '', hint: 'Controle do computador pronto.' }
}
