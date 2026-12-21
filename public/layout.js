export const $ = (s) => document.querySelector(s)
export const all = (s) => [...document.querySelectorAll(s)]
export const safe = (v) =>
  String(v ?? '')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
    .replace(/[\u2013\u2014]/g, '-')
export const icon = (name, cls = '') =>
  `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`
export const button = (id, name, title, cls = '') =>
  `<button type="${id === 'go' ? 'submit' : 'button'}" class="icon-button ${cls}"  data-action="${id}" title="${safe(title)}" aria-label="${safe(title)}">${icon(name)}</button>`
export const option = (k, v) => `<option value="${safe(k)}">${safe(v)}</option>`
export const select = (id, values, title, cls = '') =>
  `<span class="choice ${cls}"><select id="${id}" aria-label="${safe(title)}">${Object.entries(values)
    .map(([k, v]) => option(k, v))
    .join('')}</select>${icon('caret-down')}</span>`
export const sw = (key, title, desc) =>
  `<label class="switch-row"><span><strong>${title}</strong><small>${desc}</small></span><input type="checkbox" id="${key}" role="switch"><span class="switch"></span></label>`
export const providers = {
  gemini: 'Gemini 4 Neon · API',
  carbon: 'Gemini 4 Carbon · API',
  codex: 'Codex · ChatGPT',
  claude: 'Claude · Subscription',
  anthropic: 'Anthropic API',
  openai: 'OpenAI API',
  local: 'Modelo local',
  compatible: 'API compatível',
}
export const codexPresets = {
  standard: 'Padrão · CLI ou modelo próprio',
  astra_fast: 'Astra 6.3 · Rápido',
  sol_ultrafast: 'Sol 6.2 · Ultrarrápido',
}
const executors = {
  ...providers,
  astra_fast: codexPresets.astra_fast,
  sol_ultrafast: codexPresets.sol_ultrafast,
}
export const executionChoice = (prefs) =>
  prefs.vessel === 'codex' && prefs.codex_preset && prefs.codex_preset !== 'standard'
    ? prefs.codex_preset
    : prefs.vessel
export const executionPrefs = (value) =>
  ['astra_fast', 'sol_ultrafast', 'codex'].includes(value)
    ? { vessel: 'codex', codex_preset: value === 'codex' ? 'standard' : value }
    : { vessel: value }
export const voices = {
  fish: 'Fish Audio · Live 3',
  fish_realtime: 'Fish Audio · Realtime',
  gemini: 'Gemini Live 1',
  duplex: 'Gemini Live Duplex 1',
  gemini4: 'Gemini 4 Live',
  text: 'Só texto',
}
export const googleVoice = (service) => ['gemini', 'duplex', 'gemini4'].includes(service)
export const modes = { drive: 'Seguro', yolo: 'YOLO' }
// Preserve historical activity and saved preview-only profiles without
// silently turning a non-driving session into one that controls input.
export const modeName = (mode) =>
  modes[mode] || { dry_run: 'Prévia', guide: 'Prévia', background: 'Só leitura' }[mode] || 'Escolher'
export const clockNames = {
  capture: 'Captura',
  ax_scan: 'Acessibilidade',
  decision: 'Decisão',
  safety: 'Segurança',
  dispatch: 'Envio',
  feedback: 'Retorno',
}
export const tabs = {
  session: ['waveform', 'Sessão'],
  voice: ['microphone', 'Voz'],
  research: ['globe-hemisphere-west', 'Pesquisa'],
  studio: ['image-square', 'Studio'],
  memory: ['stack', 'Memória'],
  workspace: ['briefcase', 'Workspace'],
  code: ['code', 'Código'],
  connections: ['plugs', 'Conexões'],
}

const mark = `<img class="brand" src="./brand.svg" alt="">`
const modeHint = {
  drive: 'Pergunta antes de ações sensíveis',
  yolo: 'Executa sem perguntar, inclusive compras e edições',
}
const mode = `<div class="modes" role="group" aria-label="Modo de controle">${Object.entries(modes)
  .map(
    ([k, v]) =>
      `<button type="button" data-mode="${k}" title="${modeHint[k]}" aria-pressed="${k === 'drive'}">${v}</button>`,
  )
  .join('')}</div>`
const stop = `<button hidden type="button" class="stop" data-action="stop" title="Parar agora. Aperte Esc duas vezes." aria-label="Parar Esc ×2">${icon('stop-circle')}Parar <kbd>Esc ×2</kbd></button>`
const mic = button('mic', 'microphone', 'Iniciar voz', 'mic')
const mute = `<button type="button" class="icon-button mute" data-action="mute" aria-label="Silenciar microfone" title="Silenciar microfone" hidden>${icon('microphone')}</button>`
const status = `<span class="led" aria-hidden="true"></span><span class="status" role="status">Pronto</span>`
const voiceTime = `<span role="timer" class="call-time" hidden aria-label="Duração da chamada"></span>`
const wave = `<canvas class="wave" aria-hidden="true"></canvas>`
const voiceMenu = `<button type="button" class="voice-menu" data-action="choose-voice" aria-haspopup="dialog" title="Trocar voz"><span class="voice-label">Só texto</span>${icon('caret-down')}</button>`
const clocks = `<div class="clock-board">${Object.entries(clockNames)
  .map(
    ([k, v]) =>
      `<div class="clock" data-clock="${k}"><div class="clock-meta"><span>${v}</span><b>···</b></div><div class="rail"><i></i></div></div>`,
  )
  .join('')}</div>`
const barro = {
  database: 'cocando-cabeca',
  stack: 'tijolo-asa',
  'lock-key': 'pesando-tijolos',
  'image-square': 'assentando-tijolo',
  'chat-circle-text': 'neutro',
  microphone: 'convite',
  'cursor-click': 'neutro',
}
const empty = (symbol, title, body) => {
  const pose = barro[symbol]
  const art = pose ? `<img src="./barro-${pose}.webp" loading="lazy" alt="" class="sketch barro">` : icon(symbol)
  return `<div class="empty">${art}<b>${title}</b><p>${body}</p></div>`
}
const field = (prompt) =>
  `<input id="goal" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" maxlength="4000" aria-label="Comando" placeholder="${prompt}" required>`
const widgetField = `<textarea id="goal" rows="1" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" maxlength="4000" aria-label="Comando" placeholder="Peça qualquer coisa" required></textarea>`
const resume = `<button type="button" data-action="resume" class="resume" hidden>Retomar</button>`
const chatModel = `<button class="chat-model" data-action="codex-model" type="button" aria-haspopup="dialog" hidden><span>Codex</span>${icon('caret-down')}</button>`
const chatToolbar = `<div class="chat-toolbar">
  <button type="button" class="new-chat" data-action="new-chat">${icon('plus')}<span>Nova conversa</span></button>
  ${select('chat-picker', { '': 'Conversa atual' }, 'Histórico de conversas')}
  ${button('clear-chat', 'trash', 'Limpar esta conversa', 'clear-chat')}
</div>`
// The same small mark opens the conversation at rest and the controls during a call.
const iris = `<span class="iris" aria-hidden="true"><i></i><i></i><i></i><svg viewBox="0 0 24 24"><path d="M5.3 3.4 20 9.6a1.7 1.7 0 0 1 .1 3.1l-5.4 2.1-2.2 5.4a1.7 1.7 0 0 1-3.1-.1L3.2 5.4a1.6 1.6 0 0 1 2.1-2Z"/></svg></span>`
export function widget() {
  return `<div class="instrument bar">
  <h1 class="screen-reader">Controles flutuantes</h1>
  <form id="composer" class="composer">
    <button type="button" class="bar-only cursor-button" data-grab data-action="fold" title="Arraste para mover · Clique para recolher" aria-label="Recolher no cursor">${iris}</button>
    ${widgetField}
    ${button('history', 'chat-circle-text', 'Abrir conversa', 'bar-only bar-history')}
    <button class="bar-only quick-model" type="button" data-action="model-controls"><span>Modelo</span><small></small></button>
    <button class="bar-only quick-mode" type="button" data-action="controls" title="Trocar modo, modelo ou voz"><span>Seguro</span>${icon('caret-down')}</button>
    ${mic}${button('go', 'arrow-up', 'Executar tarefa', 'go')}</form>
  <button class="rest-entry" type="button" data-grab data-action="compose" aria-label="Controlar o computador" title="Digite um comando ou arraste para mover">Controlar o computador</button>
  <button class="rest-mic" type="button" data-action="rest-mic" aria-label="Falar agora">${icon('microphone')}</button>
  <button class="rest-fold" type="button" data-action="fold-rest" aria-label="Minimizar no cursor">${icon('x')}</button>
  <div class="welcome-line" hidden>
    <div><b>Como o Ateliê deve agir?</b><p>Seguro pergunta antes de ações sensíveis. YOLO compartilha os rótulos da janela com seu modelo e não pede aprovação, nem para compras.</p></div>
    <div><button type="button" data-action="start-yolo">Usar YOLO</button><button type="button" data-action="keep-drive">Usar Seguro</button></div>
  </div>
  <div id="widget-banner" class="widget-banner" hidden></div>
  <div id="widget-drawer" class="widget-drawer" hidden>
    ${chatToolbar}
    <div id="widget-feed" class="widget-feed" role="log" aria-live="polite" aria-label="Conversa e ações" tabindex="0"></div>
  </div>
  <div class="widget-options">
    ${mode}
    <div class="model-line">
      <div><small>Modelo de execução</small>${select('widget-planner', executors, 'Modelo de execução')}</div>
      <div><small>Voz</small>${select('widget-voice', voices, 'Serviço de voz')}</div>
    </div>
    <div class="width-setting"><label for="bar-width">Largura da barra</label><input id="bar-width" type="range" min="316" max="640" step="4" value="424"><output for="bar-width">424</output><button type="button" data-action="reset-place">Restaurar posição e tamanho</button></div>
  </div>
  <button type="button" class="task-mark" data-grab data-action="task-controls" title="Mostrar controles" aria-label="Mostrar controles">${iris}<img class="live-fire" alt="" src="./firecrawl.png"></button>
  <div class="widget-strip lower">
    <span class="handle panel-only" data-grab title="Arraste para mover">${icon('dots-six-vertical')}</span>
    <button class="panel-only console-link" data-action="console" title="Abrir console" aria-label="Abrir console">${icon('squares-four')}<span>Console</span></button>
    <div class="mini-status"><span class="live-service" hidden></span>${status}${voiceTime}<button class="summary-open" data-grab type="button" data-action="show-conversation" aria-label="Mostrar conversa"></button></div>
    ${chatModel}
    ${wave}<div class="compact-timing" hidden></div><button class="latency panel-only" type="button" title="Ver tempos desta etapa" disabled><span>Pronto</span><span class="segments" hidden></span></button>
    ${mute + button('toggle-feed', 'chat-circle-text', 'Mostrar ou ocultar conversa e ações', 'panel-only feed-toggle') + button('desktop-access', 'monitor', 'Configuração do desktop', 'panel-only widget-access') + button('connections', 'plugs-connected', 'Conexões', 'panel-only widget-connections') + button('minimize', 'caret-down', 'Minimizar controles', 'panel-only') + button('hide', 'x', 'Ocultar controles', 'panel-only')}
    ${resume}${stop}
    ${button('mic', 'phone-disconnect', 'Encerrar sessão de voz', 'mini-only mini-end')}
    ${button('compose', 'plus', 'Novo pedido', 'mini-only new-request')}
  </div>
  <div id="notice" role="status" hidden></div>
  <dialog id="dialog"></dialog>
</div>`
}
export function overlay() {
  return `<h1 class="screen-reader">Alvo atual</h1><div class="reticle"><i></i><i></i><i></i><i></i><span></span></div><div class="label" hidden></div>`
}
export function confirm() {
  return `<section class="confirm-card" role="alertdialog" aria-labelledby="action-title" aria-describedby="review-context reason risk-score">
  <div class="review-heading">${icon('shield-warning')} Revisar ação <button data-action="details" type="button" class="details" aria-expanded="false" aria-controls="review-context">Detalhes</button><span class="timer" role="timer"></span></div>
  <h1 id="action-title">Aguardando um alvo</h1>
  <div id="review-context" role="region" aria-label="Detalhes da ação"></div>
  <div class="risk"><span id="reason">Confira o pedido antes de continuar.</span><b id="risk-score"></b></div>
  <div class="review-actions"><button data-action="cancel" class="soft" disabled>Cancelar</button><button data-action="approve" class="primary" disabled>Aprovar uma vez ${icon('arrow-right')}</button></div>
</section>`
}
export const fireIcon = '<img class="fire-icon" src="./firecrawl.png" alt="">'
const times = (n) => (n === 1 ? '1 vez' : n + ' vezes')
// Which models actually answered this request, from the backend's own record.
export const modelUse = (trace) => {
  if (!trace || typeof trace !== 'object') return ''
  const decision = trace.decision_calls
    ? `Decision 2 consultado ${times(trace.decision_calls)}, ${Math.round(trace.decision_ms || 0)} ms`
    : 'Decision 2 não consultado'
  const main = trace.executor_calls ? `modelo principal consultado ${times(trace.executor_calls)}` : 'modelo principal não consultado'
  return decision + ' · ' + main
}
const modelUseDetail = (trace) =>
  [...(trace?.skipped || []).map((s) => 'Pulado: ' + s), ...(trace?.fallbacks || []).map((s) => 'Alternativa: ' + s), ...(trace?.blocked || []).map((s) => 'Recusado: ' + s)]
    .slice(0, 6)
    .join('. ')
export const routeNote = (via, trace) => {
  const use = modelUse(trace)
  const detail = use ? modelUseDetail(trace) : ''
  return `<small class="route-note"${detail ? ` title="${safe(detail)}"` : ''}>${via.startsWith('Firecrawl') ? fireIcon : ''}${safe(via)}${use ? `<span class="model-use"> · ${safe(use)}</span>` : ''}</small>`
}
const nav = (id) =>
  `<button data-tab="${id}">${id === 'research' ? fireIcon : icon(tabs[id][0])}<span>${tabs[id][1]}</span></button>`
const header = (label, hint, extra = '') =>
  `<header class="section-head"><div><h1>${label}</h1><p>${hint}</p></div>${extra}</header>`

const setup = `<section class="intro" id="setup" hidden>
    <img class="barro-guide" src="./barro-convite.webp" alt="" width="132" height="132">
    <div class="intro-head"><h2>Configuração rápida</h2><button class="quiet" data-tab="connections">Escolher um modelo ${icon('arrow-right')}</button><button data-action="skip" class="quiet">Pular por agora</button></div>
    <div class="intro-row">${icon('monitor')}<div><strong>Controlar este computador</strong><p id="access-hint"></p></div><div class="button-row" id="access-steps"></div></div>
    <div class="intro-row">${icon('lightning')}<div><strong>Executar sem perguntar</strong><p>Executa ações digitadas e por voz sem perguntar, inclusive compras. Compartilha os rótulos da janela ativa com seu modelo.</p></div><button class="primary" data-action="start-yolo">Usar YOLO</button></div>
</section>`
const starters = `<div class="starters">
  <h2>Experimente uma tarefa</h2>
  <button data-starter="Abra o YouTube e pesquise agentes de IA"><span>${icon('cursor-click')}</span><b>Controlar o navegador ou apps</b><small>Computador</small>${icon('arrow-up-left')}</button>
  <button data-starter="Crie uma imagem Nano Banana de uma mesa minimalista de obsidiana na hora dourada"><span>${icon('image-square')}</span><b>Criar uma imagem Nano Banana no Studio</b><small>Studio</small>${icon('arrow-up-left')}</button>
  <button data-starter="label Olá"><span>${icon('lightning')}</span><b>Mostrar um rótulo na tela</b><small>Funciona offline</small>${icon('arrow-up-left')}</button>
  <button data-starter="research"><span>${icon('globe-hemisphere-west')}</span><b>Transformar uma página em tabela</b><small>Pesquisa</small>${icon('arrow-right')}</button>
  <button data-starter="memory"><span>${icon('notebook')}</span><b>Salvar uma nota para depois</b><small>Memória</small>${icon('arrow-right')}</button>
</div>`
function session() {
  return `<section class="page" id="session" aria-label="Sessão atual">
  <div class="voice-stage">
    <div class="welcome">
      <div class="state">${status}${voiceTime}</div>
      <h1 id="session-name">Boas-vindas.</h1>
      <h1 class="voice-room-title">Sessão de <em>voz</em></h1>
      <button type="button" class="voice-screen-link screen-link" data-tab="connections" data-destination="permissions">${icon('monitor')}<span></span></button>
      <div id="mode-hint">Vou perguntar antes de ações sensíveis.</div>
    </div>
    <div class="sound">${wave}
      <div class="voice-channel voice-input"><span>${icon('microphone')}Entrada do microfone</span><canvas class="input-wave" aria-hidden="true"></canvas></div>
      <div class="voice-switch"><div class="talk">${mic}${mute}</div>
        ${voiceMenu}<span class="billing" hidden>Cobrado mesmo no mudo</span></div>
      <div class="voice-channel voice-output"><span>${icon('speaker-high')}Saída do Ateliê</span><canvas class="output-wave" aria-hidden="true"></canvas></div>
    </div>
  </div>
  <aside class="voice-tools" aria-labelledby="voice-tools-title">
    <header>${icon('wrench')}<h2 id="voice-tools-title">Chamadas de ferramenta</h2><span id="voice-tool-count" hidden></span></header>
    <div id="voice-tool-list" role="log" aria-label="Chamadas de ferramenta da voz"></div>
  </aside>
  <div class="session-chat">${chatToolbar}${chatModel}</div>
  <form id="composer" class="composer">
     ${field('O que você quer fazer?')}
     <div class="command-footer">${mode}<button type="button" data-tab="connections" data-destination="permissions" class="screen-link">${icon('monitor')}<span id="model-state">Tela desligada</span></button>${resume}</div>
     <button class="go" title="Executar tarefa" data-action="go" aria-label="Executar tarefa">${icon('arrow-up')}</button>
  </form>
  <div class="inline-answer" id="answer" hidden></div>
  <div id="plan" hidden></div>
  ${setup}
  <div class="desk-grid">
   <div class="primary-column">
    ${starters}
    <div class="timeline" hidden>
      <div class="log-head"><div class="log-tabs"><button class="tab active" data-log="actions">Atividade</button><button class="tab" data-log="history">Histórico</button><button class="tab" data-log="speech">Transcrição</button></div>
      <span id="voice-receipts" role="status" hidden></span>
      <div class="button-row">${button('details-pane', 'pulse', 'Detalhes da etapa', 'inspect-toggle') + button('replay', 'play', 'Repetir as etapas visíveis sem controlar o computador') + button('jsonl', 'download-simple', 'Exportar registro de ações') + button('clear', 'trash', 'Limpar atividade local')}</div></div>
      <div id="actions"></div><div id="conversation" hidden></div><div id="speech" hidden></div>
    </div>
   </div>
   <aside class="telemetry" hidden>
     <div class="panel-head"><h2>Tempo da etapa</h2><div class="meter"><b id="total">···</b><span>ms</span></div></div>
     <div class="meter-caption" id="elapsed-hint"></div>
     ${clocks}
     <div id="detail" hidden></div>
     <div class="cost"><div>Decision 2 hoje <span id="price">$0.00</span></div><small id="usage">Nenhuma chamada registrada</small></div>
   </aside>
  </div>
</section>`
}
function research() {
  return `<section class="page" id="research" hidden>
  ${header('Pesquisa', 'Pesquise na web ou colete linhas estruturadas de páginas públicas.', `<button type="button" class="badge" data-tab="connections" data-destination="keys" title="Gerenciar acesso ao Firecrawl">${fireIcon}<span id="fire-status">Firecrawl</span>${icon('caret-right')}</button>`)}
  <section id="research-summary" class="panel form-panel" aria-labelledby="research-summary-heading" hidden>
    <h2 id="research-summary-heading">Resumo do Firecrawl</h2><p></p>
  </section>
  <form id="lookup" class="panel form-panel"><label for="query">Busca ou URL pública</label>
   <textarea id="query" rows="3" maxlength="4000" placeholder="Compare os planos de preço de um site público" required></textarea>
   <label id="columns-wrap">Colunas <span class="hint">Opcional · Separe os campos com vírgulas. A fonte sempre entra.</span><input id="columns" placeholder="Plano, preço mensal, minutos incluídos" maxlength="640" autocomplete="off" spellcheck="false"></label>
   <div class="button-row">${select('research-mode', { auto: 'Automático', search: 'Buscar', scrape: 'Ler página', extract: 'Extrair campos', dataset: 'Montar dataset' }, 'Modo de pesquisa')}
   <label for="limit" class="inline">Limite de páginas</label><input type="number" id="limit" min="1" max="20" value="5">
   <button class="primary push" type="submit">${icon('magnifying-glass')} Pesquisar</button></div></form>
  <div id="results">${empty('database', 'Junte algumas fontes', 'Digite um tema ou URL. Você pode exportar os resultados como planilha ou JSON.')}</div>
</section>`
}
function studio() {
  return `<section class="page" id="studio" hidden>
  ${header('Studio', 'Gere uma imagem nova ou edite um arquivo local.', `<div class="button-row"><button class="soft" data-action="import">${icon('upload-simple')} Importar</button><input hidden type="file" id="image-file" accept="image/png,image/jpeg,image/webp"><button class="primary" data-action="save-png">${icon('download-simple')} PNG</button></div>`)}
  <div class="studio-grid"><div class="studio-left">
   <div class="stage"><canvas id="canvas" width="1280" height="720"></canvas><div id="stage-empty">${empty('image-square', 'Tela em branco', 'Importe uma foto ou descreva uma imagem para começar.')}</div><div id="busy" hidden><div class="render-progress"><span class="render-orbit" aria-hidden="true"></span><strong>Nano Banana 3</strong><span id="render-clock"></span></div></div></div>
   <div class="tools"><div class="button-row">${button('pin', 'map-pin', 'Marcar um ponto') + button('circle', 'circle', 'Circular uma área') + button('undo', 'arrow-counter-clockwise', 'Desfazer última mudança') + button('compare', 'circle-half', 'Comparar duas versões') + button('reset', 'trash', 'Limpar tela')}</div><div id="versions"></div></div>
   <form id="render" class="panel form-panel"><label for="prompt">Nano Banana 3</label>
     <textarea required id="prompt" rows="3" maxlength="5000" placeholder="Descreva uma imagem ou uma edição nesta tela"></textarea>
     <div class="button-row">${select('ratio', { '16:9': '16:9', '1:1': '1:1', '9:16': '9:16', '4:5': '4:5' }, 'Proporção') + select('resolution', { '1K': '1K', '4K': '4K' }, 'Resolução')}
       <button class="primary push" type="submit">Gerar ${icon('arrow-right')}</button></div>
   </form>
   </div><aside class="panel adjustments"><h2>Ajustes</h2>
    ${Object.entries({ exposure: 'Exposição', contrast: 'Contraste', saturation: 'Saturação', warmth: 'Temperatura', vignette: 'Vinheta' }).map(([key, name]) => `<label>${name}<output>0</output><input aria-label="${name}" class="grade" type="range" min="-75" max="75" value="0" data-filter="${key}"></label>`).join('')}
    <label for="title-text">Camada de texto</label><input id="title-text" placeholder="Adicione um título" maxlength="100">
    <button class="soft" data-action="add-title">${icon('plus')} Adicionar texto</button><p class="hint">Clique na tela para mover a última camada de texto.</p>
   </aside>
  </div>
</section>`
}
function memory() {
  return `<section class="page" id="memory" hidden>
  ${header('Memória', 'Fluxos e notas salvos neste dispositivo.')}
  <div class="search-row">${icon('magnifying-glass')}<input id="find-note" placeholder="Buscar fluxos e notas" aria-label="Buscar fluxos e notas"></div>
  <section class="workflow-library" aria-labelledby="workflows-heading">
    <h2 id="workflows-heading">Fluxos salvos</h2>
    <div id="saved-workflows" aria-live="polite"><p class="hint">Carregando fluxos…</p></div>
  </section>
  <form class="panel form-panel" id="notes"><label for="fact">Guardar um fato</label><textarea rows="2" id="fact" placeholder="O que você quer guardar?" required></textarea>
    <div class="button-row"><span class="hint" id="memory-mode">Salvo neste dispositivo</span><button class="primary push">Salvar memória</button></div></form>
  <div id="saved"></div>
</section>`
}
function workspace() {
  return `<section class="page" id="workspace" hidden>
  ${header('Workspace', 'Veja os próximos sete dias ou encontre uma mensagem para responder.')}
  <div id="workspace-search" class="panel form-panel" hidden><form class="button-row" id="inbox"><input id="mail-search" placeholder="Buscar no Gmail" aria-label="Buscar no Gmail"><button class="soft">${icon('envelope-simple')} Buscar e-mail</button><button class="primary" data-action="calendar" type="button">${icon('calendar-blank')} Próximos 7 dias</button></form></div>
  <div id="workspace-setup">${empty('lock-key', 'E-mail e agenda', 'Ative o Workspace para buscar no Gmail, ver sua semana e preparar uma resposta para revisar.')}<button class="soft" data-tab="connections" data-destination="integrations">Conectar Workspace ${icon('arrow-right')}</button></div>
  <div id="matches" aria-live="polite"></div>
  <form class="panel form-panel" id="draft" hidden><h2>Revise sua resposta</h2><p id="recipient"></p><textarea id="reply" rows="7" required placeholder="Escreva sua resposta"></textarea>
    <div class="button-row"><span class="hint">Salva um rascunho não enviado do Gmail nesta conversa.</span><button class="primary push">Salvar rascunho</button></div></form>
</section>`
}
function codePanel() {
  return `<section class="page" id="code" hidden>
  ${header('Código', 'Proponha uma mudança com seu modelo. O arquivo original fica intacto.', `<button class="soft" data-action="open-code">${icon('folder-open')} Abrir arquivo</button><input hidden type="file" id="source-file">`)}
  <form id="code-job" class="panel form-panel">
    <div class="button-row"><label for="source-code" id="source-name">Trecho de código</label><span class="hint push" id="source-size">Opcional · limite de 24 KB</span></div>
    <textarea id="source-code" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" rows="6" placeholder="Cole uma função ou escolha um arquivo de texto"></textarea>
    <label for="code-goal">Mudança pedida</label>
    <textarea id="code-goal" rows="2" maxlength="4000" placeholder="Adicione validação de entrada e mostre o que mudou" required></textarea>
    <div class="button-row"><span class="hint" id="code-provider"></span><button type="button" data-action="clear-code" class="quiet push">Limpar</button><button class="primary" id="propose">Propor mudança ${icon('arrow-right')}</button></div>
  </form>
  <div class="panel code-result" hidden>
    <div class="panel-head"><h2 id="proposal-heading">Mudança proposta</h2><div class="button-row"><button class="soft" data-action="toggle-diff">Ver diff</button><button class="soft" data-action="export-code">${icon('download-simple')} Salvar cópia</button></div></div>
    <pre id="proposal" tabindex="0"></pre>
  </div>
</section>`
}

function voiceChooser() {
  const descriptions = {
    fish: 'Full duplex com seu agente privado',
    fish_realtime: 'Fala para fala direto. Cobrado mesmo no mudo.',
    gemini: 'Conversa multilíngue e ferramentas locais',
    duplex: 'Falem ao mesmo tempo. Cobrado mesmo no mudo.',
    gemini4: 'Voz clássica com toque para interromper',
    text: 'Mantém o microfone desligado',
  }
  return `<dialog id="voice-chooser" aria-labelledby="chooser-title">
    <div class="panel-head"><h2 id="chooser-title">Escolha um serviço de voz</h2>${button('dismiss-voice', 'x', 'Fechar opções de voz')}</div>
    <section id="output-voice-picker" hidden>
      <label for="output-voice">Voz de fala</label>
      ${select('output-voice', {}, 'Voz de fala')}
      <form id="custom-output-voice" hidden>
        <label for="custom-fish-id">ID de voz do Fish Audio</label>
        <div><input id="custom-fish-id" type="text" placeholder="ID de voz com 32 caracteres" autocomplete="off" spellcheck="false" maxlength="32" required>
          <button type="submit" class="soft">Salvar voz</button></div>
      </form>
      <p id="output-voice-status" class="hint" role="status"></p>
    </section>
    <div class="voice-list">${Object.entries(voices)
      .map(
        ([id, name]) =>
          `<button data-service="${id}" aria-pressed="false">${id === 'text' ? icon('keyboard', 'station-print') : `<img alt="" class="station-print" loading="lazy" width="46" height="46" src="./instrument-${id === 'fish_realtime' ? 'fish' : id}.svg">`}<span><b>${name}</b><small>${descriptions[id]}</small></span>${icon('check')}</button>`,
      )
      .join('')}</div>
    <button class="quiet" data-action="voice-settings">${icon('sliders-horizontal')} Ajustes de voz</button>
  </dialog>`
}
export function consoleView() {
  return `<div class="desktop">
  <nav aria-label="Área de trabalho"><div class="logo">${mark}<b>Ateliê</b></div><div class="nav-items">
    ${nav('session')}
    ${nav('voice')}
    <div class="nav-group">Ferramentas</div>
    ${['research', 'studio', 'code', 'memory', 'workspace'].map(nav).join('')}</div>
    <div class="aside-foot">${nav('connections')}</div>
  </nav>
  <article>
    <header class="app-head">
      <div class="voice-brand">${mark}<b>Ateliê</b></div>
      <div class="vessel">${icon('stack-simple')}${select('vessel', executors, 'Modelo de execução ativo', 'bare')}</div><span class="divider"></span><button class="reflex-link" data-tab="connections" data-destination="planner">${icon('lightning')}<span id="reflex-label"></span></button><span class="push"></span><button class="link float-launch" data-action="widget">${icon('cursor')} Barra de comando <kbd id="hotkey" aria-hidden="true">⌥ Space</kbd></button>${stop}
      <div class="voice-window-controls">
        <button type="button" data-action="minimize-voice">${icon('minus')}Minimizar</button>
        <button type="button" data-tab="session">${icon('arrow-left')}Voltar à Sessão</button>
      </div>
    </header>
    <div id="scroll">${session() + research() + studio() + memory() + workspace() + codePanel()}<section id="connections" class="page" hidden></section></div>
  </article>
  <div id="notice" role="status" hidden></div>
  <dialog id="dialog"></dialog>
  ${voiceChooser()}
</div>`
}
export { empty, header }
