let context: AudioContext | undefined,
  bus: GainNode,
  wind: GainNode,
  station = 0,
  sequence = 0
export const settings = {
  volume: Number(localStorage.getItem('lw-volume') ?? 32),
  lines: localStorage.getItem('lw-lines') !== '0',
  amber: localStorage.getItem('lw-amber') === '1',
}
export function apply() {
  localStorage.setItem('lw-volume', String(settings.volume))
  localStorage.setItem('lw-lines', settings.lines ? '1' : '0')
  localStorage.setItem('lw-amber', settings.amber ? '1' : '0')
  document.documentElement.classList.toggle('no-lines', !settings.lines)
  document.documentElement.classList.toggle('amber', settings.amber)
  if (context) bus.gain.setTargetAtTime(settings.volume / 100, context.currentTime, 0.02)
}
apply()
export function awaken() {
  if (!window.AudioContext) return
  if (context) {
    if (context.state === 'suspended') void context.resume()
    return
  }
  context = new AudioContext()
  bus = context.createGain()
  bus.connect(context.destination)
  apply()
  const buffer = context.createBuffer(1, context.sampleRate * 5, context.sampleRate)
  const wave = buffer.getChannelData(0)
  for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1
  const noise = context.createBufferSource(),
    filter = context.createBiquadFilter()
  noise.buffer = buffer
  noise.loop = true
  filter.type = 'lowpass'
  filter.frequency.value = 350
  wind = context.createGain()
  wind.gain.value = 0.18
  noise.connect(filter).connect(wind).connect(bus)
  noise.start()
  const lfo = context.createOscillator(),
    gain = context.createGain()
  lfo.frequency.value = 0.13
  gain.gain.value = 110
  lfo.connect(gain).connect(filter.frequency)
  lfo.start()
  setInterval(() => {
    if (!station || document.hidden) return
    const scores = [
      [0, 7, 10, 14, 17, 14, 10, 7, 3, 7, 12, 15, 19, 15, 12, 7],
      [3, 7, 10, 12, 10, 7, 3, -2, 0, 3, 5, 7, 5, 3, 0, -5],
      [0, 3, 5, 6, 7, 10, 9, 7, 5, 3, 2, 0, 5, 3, -2, 0],
      [12, 7, 15, 7, 14, 7, 12, 3, 10, 3, 7, -2, 2, 3, 7, 10],
      [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, 4, 7, 11, 16, 11, 7, 0, 4, 7, 12, 7, 4],
      [0, 0, 5, 7, 9, 7, 5, 2, 0, 0, 7, 5, 3, 0, -2, -5],
    ]
    const notes = scores[station - 1]
    const i = sequence++ % notes.length
    const base = [146.83, 155.56, 130.81, 164.81, 196, 110][station - 1]
    const phrase = Math.floor(sequence / notes.length) % 4
    const hz = base * 2 ** ((notes[i] + [0, 0, 5, -2][phrase]) / 12)
    tone(hz, station === 4 ? 1.7 : 0.85, 0.11, station === 3 ? 'sine' : 'triangle')
    if (i % (station === 5 ? 3 : 4) === 0) tone(i < 8 ? base / 2 : base * 0.445, 1.9, 0.18)
    if (phrase % 2 || station > 2) tone(hz * 1.5, 0.4, 0.042)
    if (station === 6 || station === 3) tone(i % 2 ? 70 : 52, 0.145, 0.16, 'triangle')
  }, 405)
}
export function tone(hz = 730, duration = 0.06, gain = 0.1, type: OscillatorType = 'sine') {
  if (!context || !settings.volume) return
  const src = context.createOscillator(),
    vol = context.createGain(),
    t = context.currentTime
  src.frequency.value = hz
  src.type = type
  vol.gain.setValueAtTime(0.0001, t)
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.012)
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  src.connect(vol).connect(bus)
  src.start()
  src.stop(t + duration + 0.01)
}
export function radio(n?: number) {
  if (n !== undefined) {
    awaken()
    station = n
    sequence = 0
    tone(355, 0.22)
  }
  return station
}
export function soundEvents() {
  document.addEventListener('pointerdown', awaken)
  document.addEventListener('keydown', awaken)
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) tone(480, 0.095, 0.15, 'triangle')
  })
}
