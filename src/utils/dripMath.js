export const DROP_FACTORS = [10, 15, 20, 60]
export const WARNING_THRESHOLD_MS = 5 * 60 * 1000

/**
 * Calculate IV flow rate in drops per minute:
 * drops/min = (volume * dropFactor) / time
 */
export function calculateDropsPerMinute(volumeMl, dropFactor, timeMinutes) {
  if (
    !Number.isFinite(volumeMl) ||
    !Number.isFinite(dropFactor) ||
    !Number.isFinite(timeMinutes) ||
    volumeMl <= 0 ||
    dropFactor <= 0 ||
    timeMinutes <= 0
  ) {
    return 0
  }
  return (volumeMl * dropFactor) / timeMinutes
}

export function formatDropsPerMinute(dropsPerMin) {
  if (!Number.isFinite(dropsPerMin) || dropsPerMin <= 0) return '0'
  return Number.isInteger(dropsPerMin)
    ? String(dropsPerMin)
    : dropsPerMin.toFixed(1).replace(/\.0$/, '')
}

/**
 * Validate add-bed form inputs.
 */
export function validateBedInput(values, existingBeds = []) {
  const errors = {}
  const bedNumber = String(values.bedNumber ?? '').trim()
  const fluidName = String(values.fluidName ?? '').trim()
  const volume = Number(values.volume)
  const time = Number(values.time)
  const dropFactor = Number(values.dropFactor)

  if (!bedNumber) {
    errors.bedNumber = 'Bed number is required.'
  } else if (bedNumber.length > 24) {
    errors.bedNumber = 'Bed number must be 24 characters or fewer.'
  } else if (
    existingBeds.some(
      (bed) => bed.bedNumber.trim().toLowerCase() === bedNumber.toLowerCase(),
    )
  ) {
    errors.bedNumber = `Bed "${bedNumber}" is already being monitored.`
  }

  if (!fluidName) {
    errors.fluidName = 'Fluid name is required.'
  } else if (fluidName.length > 60) {
    errors.fluidName = 'Fluid name must be 60 characters or fewer.'
  }

  if (values.volume === '' || values.volume === null || values.volume === undefined) {
    errors.volume = 'Volume (ml) is required.'
  } else if (!Number.isFinite(volume) || volume <= 0) {
    errors.volume = 'Volume must be greater than 0 ml.'
  } else if (volume > 10000) {
    errors.volume = 'Volume cannot exceed 10,000 ml.'
  }

  if (values.time === '' || values.time === null || values.time === undefined) {
    errors.time = 'Infusion time (minutes) is required.'
  } else if (!Number.isFinite(time) || time <= 0) {
    errors.time = 'Time must be greater than 0 minutes.'
  } else if (time > 10080) {
    errors.time = 'Time cannot exceed 10,080 minutes (7 days).'
  }

  if (!DROP_FACTORS.includes(dropFactor)) {
    errors.dropFactor = 'Select a valid drop factor (10, 15, 20, or 60).'
  }

  const isValid = Object.keys(errors).length === 0

  return {
    isValid,
    errors,
    parsed: isValid
      ? {
          bedNumber,
          fluidName,
          volume,
          time,
          dropFactor,
        }
      : null,
  }
}

/**
 * Compute live countdown, status, and remaining fluid volume for a bed.
 */
export function getBedMetrics(bed, nowMs = Date.now()) {
  const totalMs = Math.max(1, bed.durationMs ?? bed.time * 60 * 1000)
  const endTimeMs = bed.endTimeMs ?? bed.startTimeMs + totalMs
  const remainingMs = Math.max(0, endTimeMs - nowMs)
  const progressRatio = Math.min(1, Math.max(0, remainingMs / totalMs))
  const remainingVolumeMl = Math.max(0, bed.volume * progressRatio)
  const dropsPerMin = calculateDropsPerMinute(bed.volume, bed.dropFactor, bed.time)

  let status = 'running'
  let statusLabel = 'Running'

  if (remainingMs <= 0) {
    status = 'finished'
    statusLabel = 'Finished'
  } else if (remainingMs <= WARNING_THRESHOLD_MS) {
    status = 'warning'
    statusLabel = '5 min or less'
  }

  return {
    remainingMs,
    totalMs,
    progressRatio,
    remainingVolumeMl,
    dropsPerMin,
    status,
    statusLabel,
  }
}

/**
 * Format remaining milliseconds as MM:SS or HH:MM:SS.
 */
export function formatCountdown(remainingMs) {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return '00:00'
  }
  const totalSeconds = Math.ceil(remainingMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const pad = (n) => String(n).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

/**
 * Sort beds ascending by time left (finished/urgent beds appear first).
 */
export function sortBedsByTimeLeft(beds, nowMs = Date.now()) {
  return [...beds].sort((a, b) => {
    const remA = getBedMetrics(a, nowMs).remainingMs
    const remB = getBedMetrics(b, nowMs).remainingMs
    if (remA !== remB) return remA - remB
    const endA = a.endTimeMs ?? a.startTimeMs + a.time * 60 * 1000
    const endB = b.endTimeMs ?? b.startTimeMs + b.time * 60 * 1000
    if (endA !== endB) return endA - endB
    return (a.createdAt ?? 0) - (b.createdAt ?? 0)
  })
}
