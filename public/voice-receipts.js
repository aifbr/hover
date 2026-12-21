// Model text cannot supply a receipt, an icon or a displayed action name.
const outcomes = {
  saved: 'Salvo na Memória',
  searched: 'Memória consultada',
  opened: 'Painel aberto',
  studio: 'Studio atualizado',
  generated: 'Imagem pronta. Importação no Studio não confirmada.',
  unconfirmed: 'Ação enviada. Resultado não confirmado.',
  preview: 'Só prévia. Nenhuma entrada enviada.',
  checked: 'Etapas no computador conferidas',
  inspected: 'Tela inspecionada',
  research: 'Fontes do Firecrawl prontas',
  indexed: 'Só busca no Firecrawl · Avaliações não confirmadas',
  blocked: 'Loja indisponível',
}
const names = {
  save_memory: 'Salvar na Memória',
  recall_memory: 'Buscar na Memória',
  inspect_screen: 'Ler a tela',
  run_desktop_task: 'Agir no computador',
  research_with_firecrawl: 'Pesquisar',
  control_app_ui: 'Abrir painel',
  control_studio: 'Editar no Studio',
  generate_image: 'Gerar imagem',
}

const accessMessages = {
  accessibility: 'Permita Acessibilidade em Configuração do desktop.',
  input_monitoring: 'Permita Monitoramento de Entrada em Configuração do desktop.',
  screen_context: 'Ative o acesso à tela em Configuração do desktop.',
  screen_recording: 'Permita Gravação de Tela em Configuração do desktop.',
  browser_source: 'Traga a janela original do navegador para a frente e tente de novo.',
  desktop_busy: 'A tarefa anterior ainda está fechando.',
  desktop_target: 'Diga quais abas ou janelas você quer.',
  tool_input: 'A ferramenta precisa de argumentos corrigidos.',
}

export const voiceToolName = (name) => Object.hasOwn(names, name) ? names[name] : 'Usar ferramenta'

export function voiceLine(event) {
  if (event.type === 'text' && typeof event.text === 'string' && event.text) {
    const segment =
      typeof event.segmentId === 'string' && event.segmentId.length <= 180 ? event.segmentId : ''
    return {
      role: event.role === 'user' ? 'user' : 'agent',
      text: event.text,
      final: event.final === true,
      ...(segment ? { segment } : {}),
    }
  }
  if (!['tool', 'tool_cancelled'].includes(event.type)) return null
  const item = { role: 'tool', final: true }
  const label = voiceToolName(event.name)
  if (event.type === 'tool_cancelled' || event.ok !== true) {
    const cancelled = event.type === 'tool_cancelled'
    const access =
      !cancelled &&
      ['inspect_screen', 'run_desktop_task'].includes(event.name) &&
      Object.hasOwn(accessMessages, event.receipt) &&
      accessMessages[event.receipt]
    return {
      ...item,
      tone: cancelled ? 'note' : 'stopped',
      glyph: cancelled ? 'stop-circle' : 'warning-circle',
      text: access || label + (cancelled ? ' cancelado' : ' interrompido'),
      ...(access ? { access: true } : {}),
    }
  }
  const code = event.receipt
  const known = typeof code === 'string' && Object.hasOwn(outcomes, code) && Object.hasOwn(names, event.name)
  const note = !known || ['preview', 'generated', 'unconfirmed', 'indexed', 'blocked'].includes(code)
  return {
    ...item,
    tone: note ? 'note' : 'success',
    glyph: note ? 'eye' : 'check-circle',
    firecrawl:
      known &&
      ((code === 'research' && event.name === 'research_with_firecrawl') ||
        (code === 'indexed' && event.name === 'run_desktop_task')),
    text: known ? outcomes[code] : 'A ferramenta retornou um resultado',
  }
}

// Realtime transcripts can run a whole sentence ahead of playback.
// If a caller takes the floor, mark that unfinished segment. Its late
// final transcript must not look like another answer that played in full.
export function finishSpeech(line, event) {
  if (!line) return false
  const interrupted = event === 'interrupt' && line.role === 'agent' && line.segment && !line.final
  line.final = true
  if (!interrupted) return false
  line.interrupted = true
  return true
}

// Fish sends the whole phrase as it is refined. A receipt or the start of
// a new sentence can arrive before the tail of the previous one. Gemini
// Live sends deltas instead and may have no segment identifier.
export function reviseSpeech(items, line, session) {
  if (!line.segment || line.role === 'tool') return false
  const prior = items.findLast(
    (item) => item.segment === line.segment && item.session === session && item.role === line.role,
  )
  if (!prior) return false
  // A tool or end-of-turn event may arrive before the caller's ASR.
  if (!prior.final || (prior.role === 'user' && prior.text === '…' && line.final)) {
    prior.text = line.text
    prior.final = line.final
  }
  return true
}
