import { Player, bytes64 } from './playout.js'
import { speechAnalyser } from './speech-spectrum.js'
export { LEAD, FADE, pcm } from './playout.js'
export const WARM_MS = 1200
export const TRANSIENT_MS = 300
export const echoSafe = (elapsed, playing) => elapsed >= TRANSIENT_MS && !playing
// Keep a bounded lead-in while Live negotiates. At 20 ms per packet this
// fits the native queue with room for live input, tools and control events.
export class LiveInput {
  pending = []
  connected = false
  constructor(send) {
    this.send = send
  }
  frame(data) {
    if (this.connected) this.send(data)
    else {
      if (this.pending.length === 64) this.pending.shift()
      this.pending.push(data)
    }
  }
  connect() {
    this.connected = true
    for (const data of this.pending.splice(0)) this.send(data)
  }
  clear() {
    this.pending.length = 0
    this.connected = false
  }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)))
// Browsers report microphone failures as terse engine messages that differ
// between WebKit and Chromium. Map them by error name to something a person
// can act on, worded so the interface can offer the right settings button.
export const savedMicMissing = (error) =>
  ['OverconstrainedError', 'NotFoundError', 'DevicesNotFoundError'].includes(error?.name)
export function micError(error) {
  const text =
    {
      NotAllowedError: 'O acesso ao microfone está desligado para o Ateliê. Permita Microfone nos ajustes do sistema e inicie a voz de novo.',
      SecurityError: 'O acesso ao microfone está desligado para o Ateliê. Permita Microfone nos ajustes do sistema e inicie a voz de novo.',
      NotFoundError: 'Nenhum microfone encontrado. Conecte um e inicie a voz de novo.',
      DevicesNotFoundError: 'Nenhum microfone encontrado. Conecte um e inicie a voz de novo.',
      OverconstrainedError: 'O microfone escolhido não está disponível. Escolha outro em Conexões.',
      NotReadableError: 'O microfone está em uso por outro app ou não iniciou. Feche o outro app e inicie a voz de novo.',
      AbortError: 'O microfone não iniciou. Inicie a voz de novo.',
    }[error?.name] || ''
  return text ? Object.assign(Error(text), { name: error.name, cause: error }) : error
}

export class Conversation {
  constructor(send, update, capture = (constraints) => navigator.mediaDevices.getUserMedia(constraints)) {
    this.capture = capture
    this.send = send
    this.update = update
    this.epoch = 0
    this.level = 0
  }
  async start(prefs, nativeMic = false, muted = false) {
    if (this.open || prefs.voice === 'text') return
    this.open = true
    this.muted = muted
    const epoch = ++this.epoch
    const realtime = prefs.voice === 'fish_realtime'
    this.update('Calibrando microfone')
    try {
      const useInterface = nativeMic && prefs.direct_mic === true && !prefs.mic
      if (useInterface) {
        // No call timer or provider charges while macOS asks the first time.
        const granted = await this.send('direct_permission', {})
        if (epoch !== this.epoch) return
        if (granted !== true) throw Error('Permita o acesso ao Microfone para o Ateliê e inicie a voz de novo.')
      }
      const constraints = (device) => ({
        audio: {
          ...(device ? { deviceId: { exact: device } } : {}),
          // Keep speaker protection on unless the user has an isolated
          // studio feed. macOS can suppress an entire external mix as echo.
          echoCancellation: prefs.direct_mic === true ? { exact: false } : true,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      })
      let media = null
      if (!useInterface) {
        try {
          media = await this.capture(constraints(prefs.mic))
        } catch (error) {
          // A saved microphone that is unplugged must not block every call.
          if (!prefs.mic || !savedMicMissing(error)) throw micError(error)
          try {
            media = await this.capture(constraints(''))
          } catch (again) {
            throw micError(again)
          }
          this.update('Microfone salvo não encontrado. Usando o padrão.')
        }
      }
      if (epoch !== this.epoch) {
        media?.getTracks().forEach((t) => t.stop())
        return
      }
      this.media = media
      if (muted) media?.getAudioTracks().forEach((track) => { track.enabled = false })
      media?.getAudioTracks?.()[0]?.addEventListener(
        'ended',
        () => {
          if (epoch === this.epoch) this.end('Microfone desconectado')
        },
        { once: true },
      )
      const warmAt = performance.now()
      // A stalled handshake or silent worklet must never retain the microphone.
      this.setupTimer = setTimeout(() => {
        if (epoch !== this.epoch || this.ready) return
        this.end('A voz demorou demais para iniciar')
      }, 32_000)
      const request = crypto.randomUUID()
      this.id = request
      const joining = this.send('voice_open', { id: request, service: prefs.voice }).then(async (info) => {
        if (epoch !== this.epoch) {
          await this.send('voice_close', { id: info.id }).catch(() => {})
          return
        }
        this.id = info.id
        return info
      })
      // Device or worklet setup can fail before Promise.all takes ownership.
      joining.catch(() => {})
      if (prefs.direct_mic === true) {
        if (useInterface) await joining
        if (epoch !== this.epoch) return
        media = await this.studioSource(media, epoch, prefs.voice !== 'duplex')
        if (epoch !== this.epoch) return
      }
      if (prefs.voice === 'duplex') media.getAudioTracks()[0].enabled = false
      if (prefs.voice === 'fish') {
        const [{ startFish }, info] = await Promise.all([import('./fish-client.js'), joining])
        if (epoch !== this.epoch) return
        this.update('Conectando ao Fish')
        const session = await startFish({
          sessionToken: info.token,
          deviceId: prefs.mic,
          microphone: false,
          invoke: (name, args, callId) => {
            if (epoch !== this.epoch) throw Error('Sessão de voz encerrada')
            return this.send('voice_tool', { id: info.id, callId, name, args })
          },
          update: (event) => {
            if (epoch === this.epoch) this.receive(event)
          },
        })
        if (epoch !== this.epoch) {
          await session.end()
          return
        }
        this.fish = session
        await wait(WARM_MS - (performance.now() - warmAt))
        if (epoch !== this.epoch) return
        this.update('Ligando microfone')
        // The SDK's first unmute otherwise opens a second device, which may
        // have different processing or permissions. Own this exact track until Stop.
        const input = media.getAudioTracks()[0]
        const room = session.getRoom()
        const participant = room?.localParticipant
        if (!participant || input.readyState !== 'live') throw Error('Entrada de voz desconectada')
        input.enabled = !this.muted
        // Observe the exact published mic and subscribed reply tracks.
        // When direct_mic is active on the same AudioContext, tap the leveler
        // node directly instead of looping through MediaStreamDestination.
        const context = (this.context = this.direct?.context || new AudioContext())
        void context.resume().catch(() => {})
        const inputSource =
          this.direct?.leveler && this.direct.context === context
            ? this.direct.leveler
            : (this.source = context.createMediaStreamSource(new MediaStream([input])))
        this.observeInput(context, inputSource)
        this.monitorReply(room, epoch, context)
        await participant.publishTrack(input, { source: 'microphone' })
        if (epoch !== this.epoch) return
        await session.setMicMuted(this.muted)
        if (epoch !== this.epoch) return
        this.meter = setInterval(() => {
          this.level = Math.max(this.inputLevel?.() || 0, Math.min(1, session.getInputVolume() * 4))
          this.outputLevel = Math.max(this.outputLevelRead?.() || 0, Math.min(1, session.getOutputVolume() * 4))
        }, 48)
      } else if (prefs.voice === 'duplex') {
        const [{ DuplexPeer }, info] = await Promise.all([import('./duplex.js'), joining])
        if (epoch !== this.epoch) return
        const peer = (this.duplex = new DuplexPeer({
          media,
          send: this.send,
          id: info.id,
          receive: (event) => {
            if (epoch === this.epoch) this.receive(event)
          },
        }))
        await Promise.all([peer.start(), wait(WARM_MS - (performance.now() - warmAt))])
        if (epoch !== this.epoch) return
        peer.setMuted(this.muted)
        this.meter = setInterval(() => {
          this.level = peer.sampleLevels()
        }, 48)
      } else {
        const context = (this.context = this.direct?.context || new AudioContext())
        await Promise.all([context.audioWorklet.addModule('./input-worklet.js'), context.resume()])
        if (epoch !== this.epoch) return
        // Standard Gemini waits for playback even on a direct input. A
        // loud monitor can trigger a false interruption on its first word.
        // Duplex and Fish keep their independent barge-in paths.
        this.player = new Player(context, realtime, this.direct?.leveler)
        const source =
          this.direct?.leveler && this.direct.context === context
            ? this.direct.leveler
            : context.createMediaStreamSource(media)
        this.observeInput(context, source)
        const node = new AudioWorkletNode(context, 'desktop-input', { numberOfOutputs: 0 })
        this.node = node
        const stream = (this.stream = new LiveInput((data) => {
          if (epoch !== this.epoch || this.muted) return
          this.send('voice_input', { id: this.id, kind: 'audio', value: bytes64(data) }).catch(() => {
            if (epoch === this.epoch) this.end('Canal de áudio fechado')
          })
        }))
        node.port.onmessage = ({ data }) => {
          if (epoch !== this.epoch || this.muted || this.workflowReceipt) return
          const elapsed = performance.now() - warmAt
          if (!echoSafe(elapsed, !realtime && this.player.active())) return
          this.level = Math.min(1, Math.sqrt(data.reduce((sum, n) => sum + n * n, 0) / data.length) / 6000)
          stream.frame(data)
          if (!this.ready && stream.connected && elapsed >= (realtime ? TRANSIENT_MS : WARM_MS)) {
            clearTimeout(this.setupTimer)
            this.ready = true
            this.update('Pronto · pode falar')
          }
        }
        source.connect(node)
        if (source !== this.direct?.leveler) this.source = source
        await joining
        if (epoch === this.epoch) {
          stream.connect()
          if (muted) {
            clearTimeout(this.setupTimer)
            this.ready = true
            this.update('Mudo')
          }
        }
        return
      }
      if (epoch === this.epoch) {
        clearTimeout(this.setupTimer)
        this.ready = true
        this.update(muted ? 'Mudo' : 'Ouvindo')
      }
    } catch (error) {
      if (epoch === this.epoch) {
        await this.end()
        throw error
      }
    }
  }
  observeInput(context, source) {
    this.inputMeter?.disconnect()
    const meter = speechAnalyser(context, 12)
    source.connect(meter.node)
    this.inputMeter = meter
    this.inputSpectrum = meter.read
    this.inputLevel = meter.level
  }
  monitorReply(room, epoch, context = this.context ?? this.direct?.context) {
    const reference = this.direct?.leveler
    this.outputMeter?.disconnect()
    const meter = context.createAnalyser ? speechAnalyser(context, 7) : null
    this.outputMeter = meter
    this.outputSpectrum = meter?.read
    this.outputLevelRead = meter?.level
    // LiveKit can publish backchannels as another track. Keep every
    // subscribed speaker attached, including across a reconnect.
    const sources = new Map()
    const detach = (track) => {
      sources.get(track)?.disconnect()
      sources.delete(track)
    }
    const attach = (track) => {
      if (
        epoch !== this.epoch ||
        track?.kind !== 'audio' ||
        sources.has(track) ||
        track.source === 'screen_share_audio' ||
        !track.mediaStreamTrack
      )
        return
      const source = context.createMediaStreamSource(new MediaStream([track.mediaStreamTrack]))
      sources.set(track, source)
      if (meter) source.connect(meter.node)
      // Web Audio sums the actual playback on this local echo reference.
      if (reference) source.connect(reference, 0, 1)
    }
    room.on('trackSubscribed', attach)
    room.on('trackUnsubscribed', detach)
    this.detachReply = () => {
      room.off('trackSubscribed', attach)
      room.off('trackUnsubscribed', detach)
      for (const track of sources.keys()) detach(track)
    }
    for (const participant of room.remoteParticipants.values())
      for (const publication of participant.audioTrackPublications.values()) attach(publication.track)
  }
  async studioSource(raw, epoch, guard = false) {
    const id = this.id
    const inputRate = raw ? null : (await this.send('direct_start', { id })).rate
    if (epoch !== this.epoch) return
    const context = new AudioContext({
      latencyHint: 'interactive',
      ...(raw ? {} : { sampleRate: inputRate }),
    })
    const direct = (this.direct = { raw, context })
    await Promise.all([context.resume(), context.audioWorklet.addModule('./studio-input.js')])
    if (epoch !== this.epoch) return
    if (!raw && inputRate !== context.sampleRate) throw Error('Taxa do microfone não suportada')
    const leveler = (direct.leveler = new AudioWorkletNode(context, 'studio-input', {
      numberOfInputs: guard ? 2 : raw ? 1 : 0,
      outputChannelCount: [1],
      processorOptions: { native: !raw, guard },
    }))
    const output = context.createMediaStreamDestination()
    const lost = (reason) => {
      if (epoch === this.epoch) this.end(reason)
    }
    leveler.onprocessorerror = () => lost('Confira seu microfone')
    if (raw) context.createMediaStreamSource(raw).connect(leveler)
    else {
      let last = performance.now()
      let pulling = false
      let lastPull = 0
      const pump = async () => {
        if (pulling || epoch !== this.epoch) return
        pulling = true
        clearTimeout(direct.timer)
        direct.timer = null
        lastPull = performance.now()
        const muted = !!(this.muted || this.changingMute)
        try {
          const block = await this.send('direct_pull', { id, muted })
          if (epoch !== this.epoch) return
          if (block && !muted && !this.muted && !this.changingMute) {
            const data = Uint8Array.from(atob(block), (c) => c.charCodeAt(0))
            leveler.port.postMessage(new Int16Array(data.buffer), [data.buffer])
          }
          if (block || muted) last = performance.now()
          if (performance.now() - last > 2200) return lost('Sem som da interface de áudio')
          direct.timer = setTimeout(pump, 20)
        } catch {
          lost('Entrada do microfone fechada')
        } finally {
          pulling = false
        }
      }
      direct.nudge = () => {
        if (!pulling && performance.now() - lastPull >= 18) void pump()
      }
      void pump()
    }
    leveler.connect(output)
    this.media = output.stream
    return this.media
  }
  nudgeDirect() {
    this.direct?.nudge?.()
  }
  visualSpectra() {
    if (!this.open) return {}
    const listening = !this.muted && !this.changingMute && !this.workflowReceipt
    if (this.duplex) return this.duplex.meterSpectra(listening)
    return {
      mic: listening ? this.inputSpectrum?.() : undefined,
      reply: this.player ? this.player.sampleSpectrum() : this.outputSpectrum?.(),
    }
  }
  visualLevels() {
    if (!this.open) return { input: 0, output: 0 }
    if (this.duplex) return this.duplex.meterLevels()
    const inputLive = this.muted || this.changingMute || this.workflowReceipt
      ? 0
      : Math.max(this.level || 0, this.inputLevel?.() || 0)
    const outputLive = this.player
      ? this.player.sampleLevel()
      : Math.max(this.outputLevel || 0, this.outputLevelRead?.() || 0)
    return {
      input: inputLive,
      output: outputLive,
    }
  }
  receive(e) {
    if (!this.open || (e.id && e.id !== this.id)) return
    switch (e.type) {
      case 'duplex_event':
        this.duplex?.bridge(e.event)
        break
      case 'mode':
        if (this.ready && !this.muted)
          this.update(
            { speaking: 'Falando', thinking: 'Pensando', reconnecting: 'Reconectando' }[e.mode] ||
              'Ouvindo',
          )
        break
      case 'audio':
        if (this.player && !this.workflowReceipt) {
          this.player.push(e.data)
          if (!this.muted) this.update('Falando')
        }
        break
      case 'workflow_receipt':
      case 'task_receipt':
        this.playWorkflowReceipt(e)
        break
      case 'interrupt':
        this.cancelWorkflowReceipt()
        this.player?.stop()
        if (!this.muted) this.update('Ouvindo')
        break
      case 'requested_stop':
        if (!this.interrupt()) this.toggleMute().catch(() => {})
        break
      case 'turn': {
        if (this.workflowReceipt) break
        // A provider can finish transmitting while the last sentence is
        // still audible. Signal the handoff when its last sample plays.
        const player = this.player
        const listen = () => {
          if (this.open && !this.muted && this.player === player) this.update('Ouvindo')
        }
        if (player) player.afterPlayback(listen)
        else listen()
        break
      }
      case 'ended':
        this.end(e.message || 'Chamada encerrada')
        break
      case 'error':
        this.update(e.message)
        break
      case 'text':
        if (e.final || e.segmentId)
          this.update(null, {
            id: this.id,
            role: e.role,
            text: e.text,
            final: !!e.final,
            ...(e.segmentId ? { segmentId: e.segmentId } : {}),
          })
        break
    }
  }
  playWorkflowReceipt({ data }) {
    if (this.workflowReceipt) return
    if (!data || !this.player) {
      if (!this.muted) this.update('Ouvindo')
      return
    }
    const receipt = (this.workflowReceipt = {})
    if (!this.muted) this.update('Falando')
    this.player.push(data, true)
    this.player.afterPlayback(() => {
      if (this.workflowReceipt !== receipt) return
      this.workflowReceipt = null
      if (this.open && !this.muted) this.update('Ouvindo')
    })
  }
  cancelWorkflowReceipt() {
    this.workflowReceipt = null
  }
  interrupt() {
    if (this.workflowReceipt) {
      this.cancelWorkflowReceipt()
      this.player?.stop()
      if (!this.muted) this.update('Ouvindo')
      return true
    }
    if (this.fish?.isSpeaking) {
      this.fish.interrupt()
      return true
    }
    if (this.player?.active()) {
      this.player.stop()
      if (!this.muted) this.update('Ouvindo')
      this.send('voice_input', { id: this.id, kind: 'end', value: '' }).catch(() => {})
      return true
    }
    return false
  }
  async toggleMute() {
    if (!this.open || !this.ready) return
    if (this.changingMute) return
    const epoch = this.epoch
    this.changingMute = true
    const muted = !this.muted
    const raw = this.direct?.raw?.getAudioTracks()[0]
    try {
      if (raw && muted) raw.enabled = false
      if (muted) this.direct?.leveler?.port.postMessage(null)
      if (this.fish) {
        // Silence before awaiting the remote publication state.
        const input = this.media?.getAudioTracks?.()[0]
        if (input && muted) input.enabled = false
        await this.fish.setMicMuted(muted)
        if (epoch !== this.epoch) return
        if (input) input.enabled = !muted
      } else if (this.duplex) this.duplex.setMuted(muted)
      else for (const track of this.media?.getAudioTracks?.() || []) track.enabled = !muted
      if (epoch !== this.epoch) return
      if (raw) raw.enabled = !muted
      this.muted = muted
      this.update(muted ? 'Mudo' : 'Ouvindo')
    } catch (error) {
      // If a mute request fails, stop sending microphone audio.
      if (epoch === this.epoch && muted) await this.end('Microfone parado')
      throw error
    } finally {
      if (epoch === this.epoch) this.changingMute = false
    }
  }
  async end(reason = 'Voz desligada') {
    if (!this.open) return
    this.open = false
    this.epoch++
    this.ready = false
    this.muted = false
    this.changingMute = false
    const id = this.id
    this.id = null
    const peer = this.duplex
    this.duplex = null
    const fish = this.fish
    this.fish = null
    clearTimeout(this.setupTimer)
    clearInterval(this.meter)
    this.detachReply?.()
    this.inputMeter?.disconnect()
    this.outputMeter?.disconnect()
    this.inputMeter = this.outputMeter = null
    this.detachReply = this.inputSpectrum = this.outputSpectrum = this.inputLevel = this.outputLevelRead = null
    if (this.direct) {
      clearTimeout(this.direct.timer)
      if (this.direct.raw !== this.media) this.direct.raw?.getTracks().forEach((t) => t.stop())
      if (this.direct.context !== this.context) this.direct.context.close().catch(() => {})
      this.direct = null
    }
    this.media?.getTracks().forEach((t) => t.stop())
    this.media = null
    this.cancelWorkflowReceipt()
    this.player?.stop()
    this.player = null
    if (this.node) {
      this.node.port.onmessage = null
      this.node.disconnect()
      this.node = null
    }
    this.stream?.clear()
    this.stream = null
    this.source?.disconnect()
    this.source = null
    this.context?.close().catch(() => {})
    this.context = null
    this.level = this.outputLevel = 0
    this.update(reason)
    await Promise.allSettled([id && this.send('voice_close', { id }), fish?.end(), peer?.end()])
  }
}
