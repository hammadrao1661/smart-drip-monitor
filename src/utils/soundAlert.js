let sharedAudioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx()
  }
  return sharedAudioCtx
}

export function unlockAudio() {
  try {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  } catch {
    // AudioContext unavailable in restricted environment
  }
}

function playBeep(ctx, startOffset, frequency, duration, gainPeak = 0.16, type = 'sine') {
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(frequency, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration + 0.02)
}

/**
 * Play clinical alert chime using Web Audio API.
 * @param {'warning' | 'finished'} level
 */
export function playAlertChime(level = 'warning') {
  try {
    const ctx = getAudioContext()
    if (!ctx) return false

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    if (level === 'finished') {
      // Urgent 3-pulse clinical alarm
      playBeep(ctx, 0.0, 987.77, 0.16, 0.2, 'triangle')
      playBeep(ctx, 0.2, 987.77, 0.16, 0.2, 'triangle')
      playBeep(ctx, 0.4, 1174.66, 0.26, 0.22, 'triangle')
    } else {
      // Gentle 2-tone 5-minute warning chime
      playBeep(ctx, 0.0, 659.25, 0.18, 0.14, 'sine')
      playBeep(ctx, 0.22, 783.99, 0.24, 0.14, 'sine')
    }
    return true
  } catch {
    return false
  }
}
