import { DROP_FACTORS } from './dripMath'

export const STORAGE_KEY = 'smart_drip_monitor_beds_v1'

function isValidStoredBed(item) {
  return (
    item &&
    typeof item === 'object' &&
    typeof item.id === 'string' &&
    typeof item.bedNumber === 'string' &&
    typeof item.fluidName === 'string' &&
    Number.isFinite(item.volume) &&
    item.volume > 0 &&
    Number.isFinite(item.time) &&
    item.time > 0 &&
    DROP_FACTORS.includes(item.dropFactor) &&
    Number.isFinite(item.startTimeMs) &&
    Number.isFinite(item.endTimeMs) &&
    Number.isFinite(item.durationMs)
  )
}

export function loadBeds() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isValidStoredBed)
  } catch {
    return []
  }
}

export function saveBeds(beds) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(beds))
  } catch {
    // Ignore storage quota or private mode errors cleanly
  }
}
