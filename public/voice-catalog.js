import { previews } from './voice-preview.js'
import { $, icon, safe, select, option, button } from './layout.js'
export const compactVoices =
  'Aoede Kore Puck Charon Fenrir Zephyr Leda Orus Autonoe Callirrhoe Despina Erinome Gacrux Iapetus Laomedeia Achernar Algenib Algieba Alnilam Enceladus Pulcherrima Rasalgethi Sadachbia Sadaltager Schedar Sulafat Umbriel Vindemiatrix Zubenelgenubi Achird'.split(
    ' ',
  )
const names = (list) => Object.fromEntries(list.map((v) => [v, v]))
const lang = new Intl.DisplayNames(['pt-BR'], { type: 'language' })
const describe = (key) => {
  try {
    return lang.of(key) || key
  } catch {
    return key
  }
}
const locales =
  'en-US en-CA en-GB en-AU en-IE en-IN en-NG en-NZ en-SG en-ZA ar-EG de-DE es-ES fr-CA fr-FR hi-IN it-IT ja-JP pt-BR zh-CN'.split(
    ' ',
  )
const languageOptions = (keys) =>
  Object.fromEntries(keys.map((k) => [k, describe(k)]).sort((a, b) => a[1].localeCompare(b[1])))
export const geminiSettings = () => `<div id="gemini-audio" hidden>
  <div class="field-grid" id="regular-voices">
    <label>Voz do Gemini${select('gemini_voice', names(compactVoices), 'Voz do Gemini')}</label>
    <label>Idioma e região${select('gemini_locale', { '': 'Padrão do modelo', ...languageOptions(locales) }, 'Idioma e região')}</label>
  </div>
  <label id="duplex-preset" hidden>Voz do Duplex${select('duplex_voice', names(['Fola', ...compactVoices]), 'Voz do Duplex')}</label>
  <div class="voice-guidance">
    <p class="hint" id="gemini-mode"></p>
    <button class="soft" type="button" data-action="browse-voices">${icon('waveform')} Ver vozes</button>
  </div>
  <div class="voice-key" hidden>Use uma chave do Google AI para iniciar uma chamada. <button type="button" class="quiet" data-panel="keys">Chaves de API ${icon('arrow-right')}</button></div>
</div>`
export const catalogDialog = () => `<dialog id="voice-library" aria-labelledby="library-title">
  <header class="panel-head"><h2 id="library-title">Vozes do Gemini</h2>${button('close-library', 'x', 'Fechar biblioteca de vozes')}</header>
  <p class="hint">Ouça uma saudação ou escolha uma voz e um idioma. As prévias usam seus créditos da API do Google.</p>
  <div class="library-actions"><label>${icon('magnifying-glass')}<input type="search" id="voice-search" aria-label="Buscar vozes" autocomplete="off" placeholder="Busque por voz, tom ou sotaque"></label>
    ${select('voice-filter', { '': 'Todos os idiomas' }, 'Filtrar vozes por idioma')}</div>
  <div id="voice-matches" role="status"></div>
  <div id="voice-results"></div>
  <div class="library-actions pagination"><span id="voice-range"></span>
    <button type="button" data-page="-1" class="soft">${icon('arrow-left')} Anterior</button>
    <button type="button" data-page="1" class="soft">Próxima ${icon('arrow-right')}</button></div>
</dialog>`
function ensureOption(id, key, title) {
  const input = $('#' + id)
  const existing = Array.from(input.options).find((o) => o.value === key)
  if (!existing) input.add(new Option(title, key))
  else existing.textContent = title
}
export function catalog({ send, current, changed }) {
  const dialog = $('#voice-library')
  let items = [],
    matches = [],
    page = 0,
    request = 0
  const size = 20
  let count = ''
  const player = previews(send, (message) => {
    $('#voice-matches').textContent = message || count
  })
  function render() {
    const first = page * size
    const rows = matches.slice(first, first + size)
    player.stop()
    count = $('#voice-matches').textContent = matches.length
      ? matches.length.toLocaleString() + ' ' + (matches.length === 1 ? 'voz' : 'vozes')
      : 'Nenhuma voz encontrada. Tente outra palavra ou idioma.'
    $('#voice-results').innerHTML = rows
      .map(
        (
          row,
          i,
        ) => `<div class="preset-row"><button type="button" class="timbre" data-preview="${first + i}" title="Ouvir ${safe(row.name || row.id)}" aria-label="Ouvir ${safe(row.name || row.id)}" aria-pressed="false">${icon('play')}</button><button type="button" class="voice-result" data-index="${first + i}" aria-pressed="${row.id.toLowerCase() === $('#gemini_voice').value.toLowerCase()}">
      <span class="preset-info"><b>${safe(row.name || row.id)}</b>
      <small>${safe([row.accent, row.gender, row.pitch].filter(Boolean).join(' · '))}</small>
      <span>${safe(row.description)}</span></span>
      <span class="language">${safe(row.locale)}</span>${icon('check')}</button></div>`,
      )
      .join('')
    $('#voice-results').scrollTop = 0
    $('#voice-range').textContent = rows.length
      ? first + 1 + ' a ' + (first + rows.length) + ' de ' + matches.length.toLocaleString()
      : ''
    dialog.querySelector('[data-page="-1"]').disabled = page === 0
    dialog.querySelector('[data-page="1"]').disabled = first + rows.length >= matches.length
  }
  function filter() {
    const words = $('#voice-search').value.toLocaleLowerCase().trim().split(/\s+/)
    const locale = $('#voice-filter').value
    matches = items.filter(
      (row) => (!locale || locale === row.locale) && words.every((w) => row.search.includes(w)),
    )
    page = 0
    render()
  }
  function apply(row) {
    if (
      !row ||
      !dialog.open ||
      $('#local_only').checked ||
      !['gemini', 'gemini4'].includes($('#voice').value)
    )
      return
    ensureOption('gemini_voice', row.id, row.name || row.id)
    ensureOption('gemini_locale', row.locale, describe(row.locale))
    $('#gemini_voice').value = row.id
    $('#gemini_locale').value = row.locale
    changed()
    dialog.close()
    $('#gemini_voice').focus()
  }

  async function show() {
    if ($('#local_only').checked || current().prefs.local_only) throw Error('Só no dispositivo está ativo.')
    const version = ++request
    dialog.showModal()
    $('#voice-results').replaceChildren()
    $('#voice-search').value = ''
    $('#voice-matches').textContent = 'Consultando a biblioteca de vozes do Google…'
    dialog.querySelector('.pagination').hidden = true
    dialog.querySelector('.library-actions').inert = true
    try {
      if (!items.length) {
        const response = await send('list_voices')
        if (!dialog.open || request !== version) return
        items = response.voices.map((row) => ({
          ...row,
          search: [
            row.name,
            row.id,
            row.locale,
            describe(row.locale),
            row.accent,
            row.gender,
            row.pitch,
            row.description,
          ]
            .join(' ')
            .toLocaleLowerCase(),
        }))
      }
      const options = languageOptions([...new Set(items.map((v) => v.locale))])
      $('#voice-filter').innerHTML =
        option('', 'Todos os idiomas') +
        Object.entries(options)
          .map(([k, v]) => option(k, v))
          .join('')
      dialog.querySelector('.pagination').hidden = false
      dialog.querySelector('.library-actions').inert = false
      filter()
      $('#voice-search').focus()
    } catch (error) {
      if (dialog.open && request === version)
        $('#voice-matches').textContent = String(error?.message || error)
    }
  }
  dialog.onclose = () => {
    request++
    player.clear()
  }
  window.addEventListener('pagehide', player.clear)
  $('#voice-filter').onchange = $('#voice-search').oninput = filter
  dialog.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.action === 'close-library') dialog.close()
    if (b.dataset.preview !== undefined) {
      if (!e.isTrusted || !dialog.open || current().prefs.local_only || $('#local_only').checked) return
      return player.play(b, matches[Number(b.dataset.preview)], $('#voice').value)
    }
    if (b.dataset.index !== undefined) apply(matches[Number(b.dataset.index)])
    if (b.dataset.page) {
      page += Number(b.dataset.page)
      render()
    }
  }
  return {
    show,
    stop: () => player.clear(),
    update(service) {
      const duplex = service === 'duplex'
      $('#regular-voices').hidden = duplex
      $('#duplex-preset').hidden = !duplex
      $('[data-action="browse-voices"]').hidden = duplex || !current()?.keys.google
      $('.voice-key').hidden = !!current()?.keys.google
      if ($('#local_only').checked || !current()?.keys.google) {
        items = []
        matches = []
        if (dialog.open) dialog.close()
      }
    },
  }
}
