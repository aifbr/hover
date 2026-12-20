import { voiceLine, voiceToolName, reviseSpeech, finishSpeech } from './voice-receipts.js'
import { tables } from './research.js'
import {
  $,
  all,
  icon,
  safe,
  empty,
  modeName,
  executionChoice,
  executionPrefs,
  clockNames,
  tabs,
  button,
  routeNote,
  modelUse,
  fireIcon,
} from './layout.js'
import { coding } from './coding.js'
import { studio } from './studio.js'
import { connections } from './connections.js'
import { renderMarkdown } from './markdown.js'

const pct = (v) => Math.round((v || 0) * 100) + '%'
const ms = (v) => (v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : String(Math.round(v)))
const plain = (value) => String(value ?? '').replace(/[\u2013\u2014]/g, '-')
const clockTotal = (c) => Object.keys(clockNames).reduce((t, k) => t + (c?.[k] || 0), 0)
const toolIcons = new Map([
  ['save_memory', 'stack'],
  ['recall_memory', 'stack'],
  ['inspect_screen', 'monitor'],
  ['run_desktop_task', 'cursor-click'],
  ['control_app_ui', 'squares-four'],
  ['control_studio', 'sliders-horizontal'],
  ['generate_image', 'image-square'],
])

const phases = {
  verified: 'check-circle',
  blocked: 'shield-warning',
  review: 'shield-check',
  preview: 'crosshair',
  complete: 'check',
  stopped: 'stop-circle',
  routing: 'compass',
  escalated: 'brain',
  research: 'globe',
  observed: 'eye',
  changed: 'cursor-click',
  dispatched: 'arrow-right',
  unverified: 'warning-circle',
}
const phaseNames = {
  verified: 'Verificado',
  blocked: 'Bloqueado',
  review: 'Revisão',
  preview: 'Prévia',
  complete: 'Concluído',
  stopped: 'Parado',
  routing: 'Roteando',
  escalated: 'Escalado',
  research: 'Pesquisa',
  observed: 'Observado',
  changed: 'Alterado',
  dispatched: 'Enviado',
  unverified: 'Não verificado',
}
const phaseName = (phase = '') => phaseNames[phase] || phase.slice(0, 1).toUpperCase() + phase.slice(1)

export function consoleUI(ctx) {
  const { send, notify, protect, current, save } = ctx
  const config = connections(ctx)
  const editor = studio(ctx)
  const handoff = coding(ctx)
  let turnVersion = 0,
    turns = [],
    speechDirty = false,
    speechFrame = 0
  const timeFmt = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' })
  const fullFmt = new Intl.DateTimeFormat()
  let cachedZone = null,
    whenFmt = null
  function mdHtml(item, text) {
    if (item._mdText !== text) {
      item._mdText = text
      item._mdHtml = renderMarkdown(text)
    }
    return item._mdHtml
  }
  function showTurns(saved) {
    ++turnVersion
    turns = saved || []
    $('#conversation').innerHTML = turns.length
      ? turns
          .slice()
          .reverse()
          .map(
            (t) =>
              `<article class="past-turn"><small class="route-note">${safe(fullFmt.format(new Date(t.at)))} · ${safe(t.via)}${modelUse(t.trace) ? ' · ' + safe(modelUse(t.trace)) : ''}</small><b>${safe(t.goal)}</b><div class="markdown-message">${mdHtml(t, t.text)}</div></article>`,
          )
          .join('')
      : empty(
          'chat-circle-text',
          'Nenhum pedido salvo',
          'As trocas digitadas nesta conversa ficam salvas neste dispositivo.',
        )
    activity()
  }
  async function restoreTurns() {
    const version = ++turnVersion
    const saved = await send('conversation')
    if (version === turnVersion) showTurns(saved)
  }
  let entries = [],
    transcript = [],
    inCall = false,
    toolCount = 0,
    callNumber = 0,
    selected = null,
    log = 'actions',
    replay = null,
    findTimer,
    queryId = 0,
    workflowLoad = 0,
    savedWorkflows = null,
    workspaceEnabled,
    workspaceRequest = 0,
    mail = [],
    replyTo = null,
    active = 'session',
    voiceTools = new Map()
  const ask = ctx.ask
  const formatWhen = (t) => {
    const zone = current()?.prefs?.timezone || 'local'
    if (zone !== cachedZone || !whenFmt) {
      cachedZone = zone
      const opts = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      try {
        whenFmt = new Intl.DateTimeFormat([], {
          ...opts,
          timeZone: zone !== 'local' ? zone : undefined,
        })
      } catch {
        whenFmt = new Intl.DateTimeFormat([], opts)
      }
    }
    return whenFmt.format(new Date(t))
  }
  const onConversation = () => active === 'session' || active === 'voice'
  function tab(name, goal = '', panel, proposal) {
    if (!(name in tabs)) return
    if (name !== active) $('#notice').hidden = true
    if ((active === 'voice') !== (name === 'voice'))
      void send('voice_workspace', { active: name === 'voice' }).catch((error) => notify(error, true))
    document.body.dataset.consolePage = name
    if (name !== 'connections') config.stopPreview()
    active = name
    const session = $('#session')
    session.dataset.view = name
    session.setAttribute('aria-label', name === 'voice' ? 'Conversa por voz' : 'Sessão atual')
    all('.page').forEach((x) => {
      x.hidden = x.id !== (name === 'voice' ? 'session' : name)
    })
    all('nav button[data-tab]').forEach((b) => {
      const current = b.dataset.tab === name
      b.classList.toggle('active', current)
      if (current) b.setAttribute('aria-current', 'page')
      else b.removeAttribute('aria-current')
    })
    $('#scroll').scrollTop = 0
    if (name === 'voice') {
      showVoiceTools()
      chooseLog('speech')
      showSpeech()
    } else if (name === 'session' && log === 'speech') showSpeech()
    if (name === 'connections') {
      config.panel(panel || undefined)
      config.probe().catch((e) => notify(e, true))
    }
    if (name === 'code' && proposal) handoff.received(goal, proposal)
    if (goal) {
      const input = {
        workspace: '#mail-search',
        studio: '#prompt',
        memory: '#find-note',
        research: '#query',
      }[name]
      if (input) $(input).value = goal
    }
    if (name === 'memory') {
      refreshWorkflows()
      protect(null, find)
    }
  }
  let visibleError = ''
  function answer(text, extra = {}) {
    const box = $('#answer')
    if (visibleError !== (extra.errorId || '')) {
      visibleError = extra.errorId || ''
      showList()
    }
    if (!text && !extra?.image) {
      box.replaceChildren()
      box.hidden = true
      return
    }
    const parts = []
    if (extra.via) parts.push(routeNote(extra.via, extra.trace))
    if (text) parts.push(`<div class="answer-copy markdown-message">${renderMarkdown(plain(text))}</div>`)
    if (extra.listing)
      parts.push(
        `<button type="button" class="soft" data-action="open-product" data-listing="${safe(extra.listing)}">Abrir anúncio</button>`,
      )
    if (/^data:image\/(?:png|jpeg|webp);base64,/.test(extra?.image || '')) {
      parts.push(
        `<div class="answer-media"><img src="${safe(extra.image)}" alt="Imagem gerada pelo Nano Banana"><button type="button" class="soft" data-action="open-asset">Abrir no Studio</button></div>`,
      )
    }
    box.innerHTML = parts.join('')
    box.hidden = false
  }
  let detailsOpen = false
  $('.inspect-toggle').onclick = () => {
    detailsOpen = !detailsOpen
    inspect(selected)
  }
  function inspect(r) {
    selected = r
    const timed = r && clockTotal(r.clocks)
    $('.inspect-toggle').hidden = !timed
    $('.telemetry').hidden = !timed || !detailsOpen
    $('.inspect-toggle').setAttribute('aria-pressed', String(!$('.telemetry').hidden))
    const c = r?.clocks || {},
      total = r?.elapsed_ms || clockTotal(c)
    $('#total').textContent = total ? ms(total) : '···'
    $('#elapsed-hint').textContent = r
      ? `${phaseName(r.phase)} · ${modeName(r.mode)}${r.step ? ` · Etapa ${r.step}` : ''}`
      : 'Aguardando a primeira ação'
    for (const el of all('.clock')) {
      const v = c[el.dataset.clock] || 0
      el.querySelector('b').textContent = v ? ms(v) + ' ms' : '···'
      el.querySelector('i').style.width =
        total && v ? Math.min(100, Math.max(0.8, (100 * v) / total)) + '%' : '0'
    }
    const detail = $('#detail')
    detail.hidden = !r?.pick
    if (r?.pick) {
      const { confidence, external, injection, model, choice } = r.pick
      detail.innerHTML = `<div class="detail-label">${safe(model === 'gemini-decision-2' ? 'Decision 2' : model || 'Modelo')}<span>${safe(choice)}</span></div>
      <div>Confiança <b>${pct(confidence)}</b></div><div>Efeito externo <b>${pct(external)}</b></div><div>Injeção <b>${pct(injection)}</b></div>
      ${r.preview?.startsWith('data:image/jpeg;base64,') ? `<img class="preview" src="${safe(r.preview)}" alt="Prévia local da etapa">` : ''}`
    } else detail.replaceChildren()
    all('[data-entry]').forEach((b) => b.classList.toggle('selected', entries[Number(b.dataset.entry)] === r))
  }
  function activity() {
    const empty = active !== 'voice' && !inCall && !entries.length && !transcript.length && !turns.length
    $('.timeline').hidden = empty
    $('.starters').hidden = !empty
    if (empty) chooseLog('actions')
  }
  function stepSummary(e) {
    const repeated =
      e.message?.toLowerCase() === e.phase || (visibleError === e.req_id && e.phase === 'stopped')
    return [repeated ? '' : phaseName(e.phase), e.reason].filter(Boolean).join(' · ')
  }
  function showList() {
    activity()
    $('#actions').innerHTML = entries.length
      ? entries
          .map(
            (e, i) =>
              `<button data-entry="${i}" class="entry ${e === selected ? 'selected' : ''}"><span class="phase ${safe(e.phase)}">${icon(phases[e.phase] || 'circle')}</span><span class="entry-label"><b>${safe(visibleError === e.req_id && e.phase === 'stopped' ? 'Tarefa parada' : e.message)}</b><small>${safe(stepSummary(e))}</small></span><span class="entry-time">${clockTotal(e.clocks) ? ms(e.elapsed_ms || clockTotal(e.clocks)) + ' ms' : timeFmt.format(new Date(e.at))}</span>${icon('caret-right')}</button>`,
          )
          .join('')
      : empty('cursor-click', 'Nenhuma etapa ainda', 'Escolha um modo e digite uma tarefa para ver as ações aqui.')
    $('[data-action="replay"]').disabled = !entries.length
    $('[data-action="jsonl"]').disabled = !entries.length
  }
  function showCount() {
    const el = $('#voice-receipts')
    el.hidden = !inCall || log !== 'speech'
    const value =
      toolCount === 0
        ? 'Nenhum resultado de ferramenta ainda'
        : toolCount === 1
          ? '1 resultado de ferramenta'
          : toolCount + ' resultados de ferramenta'
    if (el.textContent !== value) el.textContent = value
  }
  function showSpeechDeferred() {
    if (document.hidden || !onConversation() || log !== 'speech') {
      speechDirty = true
      return
    }
    if (speechFrame) return
    speechFrame = requestAnimationFrame(() => {
      speechFrame = 0
      showSpeech()
    })
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && speechDirty && onConversation() && log === 'speech') showSpeech()
  })
  function showSpeech() {
    activity()
    showCount()
    if (document.hidden || !onConversation() || log !== 'speech') {
      speechDirty = true
      return
    }
    speechDirty = false
    if (speechFrame) {
      cancelAnimationFrame(speechFrame)
      speechFrame = 0
    }
    $('#speech').innerHTML = transcript.length
      ? transcript
          .slice()
          .reverse()
          .map((t, index, rows) => {
            const earlier =
              t.callNumber !== callNumber && (!index || rows[index - 1].callNumber === callNumber)
            const divider = earlier ? '<div class="voice-history">Chamadas anteriores</div>' : ''
            const line =
              t.role === 'tool'
                ? `<div class="speech-line receipt" data-tone="${t.tone}"><span>Ateliê</span><p>${t.firecrawl ? fireIcon : icon(t.glyph)}${safe(t.text)}</p></div>`
                : `<div class="speech-line" data-speaker="${t.role}"><span>${t.role === 'user' ? 'Você' : t.interrupted ? 'Interrompido' : 'Assistente'}</span>${t.role === 'user' ? `<p>${safe(t.text)}</p>` : `<div class="markdown-message">${mdHtml(t, t.text)}</div>`}</div>`
            return divider + line
          })
          .join('')
      : active === 'voice'
        ? `<div class="voice-transcript-empty">${icon('chats-circle')}${inCall ? 'Sua conversa vai aparecer aqui.' : 'Comece uma chamada para ver a transcrição.'}</div>`
        : empty(
            'microphone',
            inCall ? 'Pronto para conversar' : 'Nenhuma conversa ainda',
            inCall
              ? 'Suas falas e as respostas vão aparecer aqui.'
              : 'Comece uma chamada para ver a transcrição nesta janela.',
          )
  }
  function showVoiceTools() {
    if (active !== 'voice') return
    const rows = Array.from(voiceTools.values()).reverse()
    const count = $('#voice-tool-count')
    count.hidden = !rows.length
    count.textContent = rows.length
    $('#voice-tool-list').innerHTML = rows.length
      ? rows.map(({ name, title, status, detail, tone, panel }) => {
          const symbol = name === 'research_with_firecrawl' ? fireIcon : icon(toolIcons.get(name) || 'wrench')
          return `<article class="voice-tool" data-tone="${tone}">
            <span class="tool-symbol">${symbol}</span>
            <div class="tool-summary">
              <div><b>${safe(title)}</b><span>${safe(status)}</span></div>
              ${detail ? `<p>${safe(detail)}</p>` : ''}
              ${panel ? `<button type="button" data-tab="${panel}">Abrir ${panel === 'research' ? 'Pesquisa' : 'Studio'}${icon('arrow-right')}</button>` : ''}
            </div>
          </article>`
        }).join('')
      : `<div class="voice-tools-empty">
          <div class="tool-orbit" aria-hidden="true">
            <img src="./brand.svg" alt="">
            ${['globe', 'image-square', 'cursor-click', 'stack'].map((glyph) => `<span>${icon(glyph)}</span>`).join('')}
          </div>
          <p>Quando o Ateliê usar uma ferramenta, você vê o progresso e os resultados aqui.</p>
        </div>`
  }
  function trackVoiceTool(event) {
    const line = voiceLine(event)
    const key = event.callId || Symbol()
    const title = voiceToolName(event.name)
    const status = event.type === 'tool_started' ? 'Executando'
      : event.type === 'tool_cancelled' ? 'Cancelado'
      : event.ok !== true ? 'Parado'
      : line?.tone === 'success' ? 'Concluído' : 'Retornou'
    const panel = event.ok === true
      ? { research: 'research', studio: 'studio' }[event.receipt]
      : undefined
    voiceTools.set(key, { name: event.name, title, status, detail: line?.text, tone: line?.tone || 'working', panel })
    if (voiceTools.size > 30) voiceTools.delete(voiceTools.keys().next().value)
    showVoiceTools()
  }
  function speech(t) {
    if (inCall && ['tool_started', 'tool', 'tool_cancelled'].includes(t.type)) trackVoiceTool(t)
    if (t.type === 'turn' || t.type === 'interrupt') {
      if (finishSpeech(transcript.at(-1), t.type)) showSpeech()
      return
    }
    t = voiceLine(t)
    if (!t) return
    if (inCall && t.role === 'tool') toolCount++
    if (!transcript.length && !entries.length && !inCall) chooseLog('speech')
    if (reviseSpeech(transcript, t, callNumber)) {
      if (t.final) showSpeech()
      else showSpeechDeferred()
      return
    }
    const prior = transcript.at(-1)
    if (prior && !prior.segment && !t.segment && !prior.final && prior.role === t.role && !t.final) {
      prior.text += t.text
      showSpeechDeferred()
      return
    }
    transcript.push({ ...t, callNumber, session: callNumber })
    transcript = transcript.slice(-120)
    showSpeech()
  }
  function resetConversation() {
    showTurns([])
    transcript = []
    voiceTools.clear()
    showVoiceTools()
    toolCount = 0
    showSpeech()
    answer('')
  }
  function callState(live) {
    if (inCall === !!live) return
    inCall = !!live
    if (live) {
      callNumber++
      voiceTools.clear()
      showVoiceTools()
      toolCount = 0
      if (transcript.length) transcript.at(-1).final = true
      stopReplay()
      chooseLog('speech')
    } else {
      for (const item of voiceTools.values()) {
        if (item.status === 'Executando') {
          item.status = 'Chamada encerrada'
          item.tone = 'note'
        }
      }
      showVoiceTools()
    }
    showSpeech()
  }
  function chooseLog(kind) {
    log = kind
    showCount()
    $('#actions').hidden = kind !== 'actions'
    $('#speech').hidden = kind !== 'speech'
    $('#conversation').hidden = kind !== 'history'
    const clear = $('[data-action="clear"]')
    clear.hidden = kind === 'history'
    for (const key of ['replay', 'jsonl']) $('[data-action="' + key + '"]').hidden = kind !== 'actions'
    all('[data-log]').forEach((b) => b.classList.toggle('active', b.dataset.log === log))
    if (kind === 'speech' && speechDirty) showSpeech()
  }
  function stopReplay() {
    clearInterval(replay)
    replay = null
    const b = $('[data-action="replay"]')
    b.innerHTML = icon('play')
    b.setAttribute('aria-pressed', 'false')
  }
  function step(e) {
    if (e.req_id && entries.some((prior) => prior.req_id === e.req_id && prior.sequence === e.sequence))
      return
    stopReplay()
    entries.unshift(e)
    entries = entries.slice(0, 120)
    showList()
    if (clockTotal(e.clocks) || !selected || e.phase === 'routing') inspect(e)
    if (e.phase === 'routing') {
      answer('')
      $('#plan').hidden = true
    }
  }
  async function history() {
    const [saved] = await Promise.all([send('history'), results.restore(), restoreTurns()])
    entries = [
      ...new Map([...entries, ...saved.reverse()].map((e) => [e.req_id + '|' + e.sequence, e])).values(),
    ].slice(0, 120)
    showList()
    inspect(entries.find((e) => clockTotal(e.clocks) > 0) || entries[0])
  }
  function plan(e) {
    const box = $('#plan')
    box.innerHTML = e.steps
      .map((s, i) => `<div><b>${String(i + 1).padStart(2, '0')}</b>${safe(s)}</div>`)
      .join('')
    box.hidden = !e.steps.length
  }
  const presentResult = (name) => {
    if (active !== 'voice') tab(name)
  }
  const results = tables(ctx, presentResult)
  function renderWorkflows() {
    if (!savedWorkflows) return
    const query = $('#find-note').value.trim().toLowerCase()
    const matches = [...savedWorkflows.entries()].filter(([, workflow]) =>
      [workflow.name, workflow.request].some((text) => text.toLowerCase().includes(query)),
    )
    const list = $('#saved-workflows')
    if (!matches.length) {
      list.innerHTML = query
        ? '<p class="hint">Nenhum fluxo encontrado.</p>'
        : '<p class="hint">Nenhum fluxo salvo ainda. Depois de uma tarefa concluída, peça ao Ateliê para lembrar como fez.</p>'
      return
    }
    const steps = (sequence) =>
      `<ol>${sequence.map((step) => `<li>${safe(step.operation)}${step.check ? `<small>${safe(step.check)}</small>` : ''}</li>`).join('')}</ol>`
    list.innerHTML = matches.map(([index, workflow]) => `<article class="result-row workflow-row">
      <details>
        <summary>${safe(workflow.name)}</summary>
        ${workflow.request === workflow.name ? '' : `<p>${safe(workflow.request)}</p>`}
        ${steps(workflow.steps)}
        ${workflow.follow_up?.length ? `<p><b>Depois</b></p>${steps(workflow.follow_up)}` : ''}
      </details>
      <button type="button" class="soft" data-workflow="${index}" aria-label="Usar o fluxo ${safe(workflow.name)}">Usar</button>
    </article>`).join('')
  }
  function refreshWorkflows() {
    if (active !== 'memory') return
    return protect(null, async () => {
      const id = ++workflowLoad
      try {
        const workflows = await send('workflows')
        if (id !== workflowLoad) return
        savedWorkflows = workflows
        renderWorkflows()
      } catch (error) {
        if (id !== workflowLoad) return
        if (!savedWorkflows) $('#saved-workflows').textContent = 'Não foi possível carregar os fluxos salvos.'
        throw error
      }
    })
  }
  function useWorkflow(index) {
    const workflow = savedWorkflows?.[Number(index)]
    if (!workflow) return
    const input = $('#goal')
    if (input.value.trim()) {
      notify('Termine seu rascunho antes de escolher um fluxo.', true)
      return
    }
    const prefix = `Use workflow ${JSON.stringify(workflow.name)} for `
    tab('session')
    input.value = prefix + workflow.request
    input.focus()
    input.setSelectionRange(prefix.length, input.value.length)
  }
  async function find() {
    const id = ++queryId
    const { matches } = await send('memory', { save: false, query: $('#find-note').value.trim() })
    if (id !== queryId) return
    $('#saved').innerHTML = matches.length
      ? matches
          .map(
            (m) =>
              `<div class="result-row"><div><p>${safe(m.body)}</p><small>${safe(formatWhen(m.at))}</small></div>${button('forget', 'trash', 'Esquecer esta nota', 'forget-' + Number(m.id))}</div>`,
          )
          .join('')
      : $('#find-note').value.trim()
        ? empty('stack', 'Nenhuma nota encontrada', 'Tente outra palavra ou frase.')
        : empty('stack', 'Guarde um detalhe à mão', 'Salve uma preferência ou um fato para achar aqui depois.')
  }
  function workspace(enabled) {
    if (enabled === workspaceEnabled) return
    workspaceEnabled = enabled
    workspaceRequest++
    mail = []
    replyTo = null
    $('#workspace-setup').hidden = enabled
    $('#workspace-search').hidden = !enabled
    $('#draft').hidden = true
    $('#mail-search').value = $('#reply').value = ''
    $('#matches').innerHTML = enabled
      ? empty(
          'lock-key',
          'Encontre uma conversa ou veja sua semana',
          'Busque por assunto ou remetente. Você revisa cada resposta antes de ela ir para Rascunhos.',
        )
      : ''
  }
  async function inbox(kind) {
    if (!workspaceEnabled) return tab('connections', '', 'integrations')
    const req = ++workspaceRequest
    const v = await send('workspace', { kind, query: $('#mail-search').value.trim() })
    if (req !== workspaceRequest || !workspaceEnabled) return
    $('#draft').hidden = true
    mail = v
    $('#matches').innerHTML = mail.length
      ? mail
          .map(
            (m, i) =>
              `<div class="result-row"><div><b>${safe(m.subject || 'Sem título')}</b><p>${safe(m.from || '')}</p><small>${safe(formatWhen(m.when))}</small></div>${kind === 'mail' ? `<button data-reply="${i}" class="soft">Rascunhar resposta</button>` : ''}</div>`,
          )
          .join('')
      : empty('calendar-blank', 'Nenhum resultado', 'Tente outra busca ou data.')
  }
  function submit(form, fn) {
    $(form).onsubmit = (e) => {
      e.preventDefault()
      if (!e.submitter?.disabled) protect(e.submitter, fn)
    }
  }
  $('#research-mode').onchange = (e) => {
    $('#columns-wrap').hidden = ['search', 'scrape'].includes(e.target.value)
  }
  submit('#lookup', async () => {
    const btn = $('#lookup button'),
      old = btn.innerHTML
    btn.textContent = 'Coletando…'
    try {
      await send('research', {
        query: $('#query').value.trim(),
        mode: $('#research-mode').value,
        limit: $('#limit').valueAsNumber,
        columns: $('#columns-wrap').hidden ? '' : $('#columns').value.trim(),
      })
    } finally {
      btn.innerHTML = old
    }
  })
  submit('#notes', async () => {
    await send('memory', { save: true, query: $('#fact').value.trim() })
    $('#fact').value = ''
    $('#find-note').value = ''
    renderWorkflows()
    await find()
    notify('Memória salva')
  })
  $('#find-note').oninput = () => {
    renderWorkflows()
    clearTimeout(findTimer)
    queryId++
    findTimer = setTimeout(() => protect(null, find), 330)
  }
  submit('#inbox', () => inbox('mail'))
  submit('#draft', async () => {
    const dest = replyTo
    const body = $('#reply').value.trim()
    if (
      !workspaceEnabled ||
      !dest ||
      !body ||
      !(await ask('Salvar um rascunho não enviado?', `Resposta para ${dest.to}\n${dest.subject}\n\n${body}`, 'Salvar rascunho'))
    )
      return
    if (!workspaceEnabled || dest !== replyTo) return
    const r = await send('workspace', { kind: 'draft', confirmed: true, id: dest.id, body })
    if (!r.draft) throw Error('Não foi possível confirmar o rascunho.')
    $('#draft').hidden = true
    $('#reply').value = ''
    notify('Resposta salva em Rascunhos')
  })
  $('#vessel').onchange = (e) =>
    protect(e.target, async () => {
      try {
        if (config.dirty()) {
          tab('connections')
          throw Error('Salve ou descarte suas mudanças antes de trocar de modelo.')
        }
        await save(executionPrefs(e.target.value))
        notify('Modelo de execução atualizado')
      } finally {
        e.target.value = executionChoice(current().prefs)
      }
    })
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || b.closest('#connections,#dialog,#studio')) return
    const { action, tab: name, log: kind, entry, reply } = b.dataset
    if (b.dataset.workflow !== undefined && e.isTrusted) return useWorkflow(b.dataset.workflow)
    if (name) return tab(name, '', b.dataset.destination)
    const starter = b.dataset.starter
    if (starter) {
      if (starter === 'research') {
        tab('research')
        $('#research-mode').value = 'dataset'
        $('#research-mode').dispatchEvent(new Event('change', { bubbles: true }))
        return $('#query').focus()
      }
      if (starter === 'memory') {
        tab('memory')
        return $('#fact').focus()
      }
      const input = $('#goal')
      if (!input.value.trim()) input.value = starter
      input.focus()
      if (input.value === starter) input.setSelectionRange(6, input.value.length)
      return
    }
    if (kind) return chooseLog(kind)
    if (entry !== undefined) {
      stopReplay()
      detailsOpen = true
      inspect(entries[Number(entry)])
      return
    }
    if (reply !== undefined) {
      replyTo = mail[Number(reply)]
      $('#recipient').textContent = plain(replyTo.to + ' · ' + replyTo.subject)
      $('#reply').value = ''
      $('#draft').hidden = false
      $('#reply').focus()
      return
    }
    if (!['replay', 'clear', 'jsonl', 'forget', 'calendar', 'skip'].includes(action)) return
    protect(b, async () => {
      if (action === 'skip') {
        if (config.dirty()) return tab('connections')
        await save({ onboarded: true })
        $('#goal').focus()
      }
      if (action === 'calendar') await inbox('calendar')
      if (
        action === 'forget' &&
        (await ask(
          'Esquecer esta memória?',
          'Isso remove a nota e o vetor de busca dela deste dispositivo.',
          'Esquecer',
        ))
      ) {
        const cls = [...b.classList].find((c) => c.startsWith('forget-'))
        if (!cls) return
        const id = Number(cls.slice(7))
        await send('forget', { id })
        await find()
      }
      if (
        action === 'clear' &&
        (await ask(
          'Limpar atividade?',
          'Isso apaga o registro local de ações, as prévias e a transcrição atual. Memórias salvas e totais de uso continuam neste dispositivo.',
          'Limpar',
        ))
      ) {
        await send('clear')
        stopReplay()
        entries = []
        transcript = []
        voiceTools.clear()
        showVoiceTools()
        toolCount = 0
        showList()
        showSpeech()
        inspect(null)
        answer('')
        $('#plan').hidden = true
      }
      if (action === 'jsonl') {
        await send('export', { format: 'jsonl' })
        notify('Registro salvo em Downloads')
      }
      if (action === 'replay') {
        if (replay) {
          stopReplay()
          return
        }
        chooseLog('actions')
        const list = entries.slice().reverse()
        b.innerHTML = icon('pause')
        b.setAttribute('aria-pressed', 'true')
        const tick = () => {
          if (!list.length) return stopReplay()
          inspect(list.shift())
          $('.entry.selected')?.scrollIntoView({ block: 'nearest' })
        }
        replay = setInterval(tick, 950)
        tick()
      }
    })
  })
  tab('session')
  showList()
  showSpeech()
  const handled = new Set()
  async function control({ reqId, control: c }) {
    if (!reqId || handled.has(reqId)) return
    handled.add(reqId)
    if (handled.size > 300) handled.delete(handled.values().next().value)
    let acked = false
    try {
      if (c.action === 'navigate') {
        tab(c.tab)
        acked = active === c.tab
      } else {
        presentResult('studio')
        acked = (await editor.control(c)) === true
      }
    } finally {
      await send('ui_ack', { reqId, acked })
    }
  }
  return {
    tab,
    workspace,
    config,
    control,
    step,
    restoreTurns,
    resetConversation,
    showTurns,
    refreshWorkflows,
    history,
    callState,
    speech,
    answer,
    plan,
    dataset: results.receive,
    researchSummary: results.summarize,
    startImage(payload) {
      presentResult('studio')
      editor.startTask(payload)
    },
    settle(id) {
      editor.settle(id)
    },
    halt() {
      editor.cancel()
      handoff.cancel()
      stopReplay()
    },
    active: () => active,
  }
}
