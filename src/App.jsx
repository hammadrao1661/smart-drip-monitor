import { useEffect, useMemo, useState } from 'react'
import AlertBanner from './components/AlertBanner'
import BedCard from './components/BedCard'
import BedForm from './components/BedForm'
import {
  WARNING_THRESHOLD_MS,
  getBedMetrics,
  sortBedsByTimeLeft,
} from './utils/dripMath'
import { playAlertChime, unlockAudio } from './utils/soundAlert'
import { loadBeds, saveBeds } from './utils/storage'
import './App.css'

function createBedId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `bed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function evaluateBedAlerts(beds, nowMs) {
  let changed = false
  let triggeredLevel = null

  const nextBeds = beds.map((bed) => {
    const { remainingMs } = getBedMetrics(bed, nowMs)

    if (remainingMs <= 0 && !bed.alertedFinish) {
      changed = true
      triggeredLevel = 'finished'
      return {
        ...bed,
        warned5Min: true,
        alertedFinish: true,
        activeAlertLevel: 'finished',
      }
    }

    if (
      remainingMs > 0 &&
      remainingMs <= WARNING_THRESHOLD_MS &&
      !bed.warned5Min
    ) {
      changed = true
      if (triggeredLevel !== 'finished') {
        triggeredLevel = 'warning'
      }
      return {
        ...bed,
        warned5Min: true,
        activeAlertLevel: 'warning',
      }
    }

    return bed
  })

  return { nextBeds, changed, triggeredLevel }
}

export default function App() {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [beds, setBeds] = useState(() => evaluateBedAlerts(loadBeds(), Date.now()).nextBeds)

  // Keep localStorage synced whenever beds change
  useEffect(() => {
    saveBeds(beds)
  }, [beds])

  // Live 500ms ticker for countdown, animated volume, and threshold alert detection
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now()
      setNowMs(now)
      setBeds((prev) => {
        const { nextBeds, changed } = evaluateBedAlerts(prev, now)
        return changed ? nextBeds : prev
      })
    }, 500)
    return () => window.clearInterval(timer)
  }, [])

  const activeAlerts = useMemo(
    () =>
      beds
        .filter((bed) => bed.activeAlertLevel)
        .map((bed) => ({
          bedId: bed.id,
          bedNumber: bed.bedNumber,
          fluidName: bed.fluidName,
          level: bed.activeAlertLevel,
        })),
    [beds],
  )

  const activeAlertsKey = activeAlerts
    .map((a) => `${a.bedId}:${a.level}`)
    .join('|')

  // Play sound immediately and repeat periodically while any alert is active
  useEffect(() => {
    if (!activeAlertsKey) return undefined

    const highestLevel = activeAlertsKey.includes(':finished')
      ? 'finished'
      : 'warning'

    playAlertChime(highestLevel)

    const interval = window.setInterval(() => {
      playAlertChime(highestLevel)
    }, 2600)

    return () => window.clearInterval(interval)
  }, [activeAlertsKey])

  const sortedBeds = useMemo(
    () => sortBedsByTimeLeft(beds, nowMs),
    [beds, nowMs],
  )

  const summary = useMemo(() => {
    let running = 0
    let warning = 0
    let finished = 0
    for (const bed of beds) {
      const { status } = getBedMetrics(bed, nowMs)
      if (status === 'running') running += 1
      else if (status === 'warning') warning += 1
      else finished += 1
    }
    return {
      total: beds.length,
      running,
      warning,
      finished,
    }
  }, [beds, nowMs])

  const handleAddBed = (parsed) => {
    unlockAudio()
    const startTimeMs = Date.now()
    const durationMs = parsed.time * 60 * 1000
    const endTimeMs = startTimeMs + durationMs

    const newBed = {
      id: createBedId(),
      bedNumber: parsed.bedNumber,
      fluidName: parsed.fluidName,
      volume: parsed.volume,
      time: parsed.time,
      dropFactor: parsed.dropFactor,
      durationMs,
      startTimeMs,
      endTimeMs,
      createdAt: startTimeMs,
      warned5Min: false,
      alertedFinish: false,
      activeAlertLevel: null,
    }

    setNowMs(startTimeMs)
    const { nextBeds } = evaluateBedAlerts([newBed], startTimeMs)
    setBeds((prev) => [...prev, ...nextBeds])
  }

  const handleStopAlert = (bedId) => {
    unlockAudio()
    setBeds((prev) =>
      prev.map((bed) =>
        bed.id === bedId ? { ...bed, activeAlertLevel: null } : bed,
      ),
    )
  }

  const handleStopAllAlerts = () => {
    unlockAudio()
    setBeds((prev) =>
      prev.map((bed) =>
        bed.activeAlertLevel ? { ...bed, activeAlertLevel: null } : bed,
      ),
    )
  }

  const handleRestartBed = (bedId) => {
    unlockAudio()
    const now = Date.now()
    setNowMs(now)
    setBeds((prev) =>
      prev.map((bed) => {
        if (bed.id !== bedId) return bed
        const durationMs = bed.time * 60 * 1000
        return {
          ...bed,
          durationMs,
          startTimeMs: now,
          endTimeMs: now + durationMs,
          warned5Min: false,
          alertedFinish: false,
          activeAlertLevel: null,
        }
      }),
    )
  }

  const handleDeleteBed = (bedId) => {
    unlockAudio()
    setBeds((prev) => prev.filter((bed) => bed.id !== bedId))
  }

  const handleTestSound = () => {
    unlockAudio()
    playAlertChime('warning')
  }

  return (
    <div className="app-shell">
      <header className="hospital-header">
        <div className="container header-inner">
          <div className="brand-block">
            <div className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 32 32" width="26" height="26" fill="none">
                <rect x="7" y="4" width="18" height="20" rx="5" stroke="currentColor" strokeWidth="2.2" />
                <path d="M16 9v8M12 13h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M16 24v4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">Smart Drip Monitor</h1>
              <p className="brand-subtitle">
                Ward IV Infusion Rate &amp; Countdown Station
              </p>
            </div>
          </div>

          <div className="header-actions">
            <div className="summary-pills" aria-label="Ward summary">
              <span className="summary-pill summary-pill-total">
                Total: <strong>{summary.total}</strong>
              </span>
              <span className="summary-pill summary-pill-running">
                Running: <strong>{summary.running}</strong>
              </span>
              <span className="summary-pill summary-pill-warning">
                &le;5m: <strong>{summary.warning}</strong>
              </span>
              <span className="summary-pill summary-pill-finished">
                Done: <strong>{summary.finished}</strong>
              </span>
            </div>

            <button
              type="button"
              className="btn btn-sound-test"
              onClick={handleTestSound}
              title="Enable and test alert sound"
            >
              Test Alert Sound
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <AlertBanner
          activeAlerts={activeAlerts}
          onStopAlert={handleStopAlert}
          onStopAllAlerts={handleStopAllAlerts}
        />

        <div className="dashboard-layout">
          <BedForm existingBeds={beds} onAddBed={handleAddBed} />

          <section className="beds-section" aria-labelledby="active-beds-heading">
            <div className="section-header">
              <div>
                <h2 id="active-beds-heading" className="section-title">
                  Monitored Beds
                </h2>
                <p className="section-subtitle">
                  Automatically sorted by shortest time remaining. Saved locally across refreshes.
                </p>
              </div>
              <div className="legend-row" aria-label="Status legend">
                <span className="legend-item">
                  <span className="legend-dot legend-dot-running" /> Running
                </span>
                <span className="legend-item">
                  <span className="legend-dot legend-dot-warning" /> &le; 5 min
                </span>
                <span className="legend-item">
                  <span className="legend-dot legend-dot-finished" /> Finished
                </span>
              </div>
            </div>

            {sortedBeds.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
                    <rect x="12" y="8" width="24" height="28" rx="6" stroke="#0284c7" strokeWidth="2.4" fill="#e0f2fe" />
                    <path d="M24 16v12M18 22h12" stroke="#0284c7" strokeWidth="2.4" strokeLinecap="round" />
                    <path d="M24 36v6" stroke="#0284c7" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </div>
                <h3>No Active IV Drips</h3>
                <p>
                  Add a bed using the form to calculate drops/min and begin real-time infusion monitoring.
                </p>
              </div>
            ) : (
              <div className="beds-grid">
                {sortedBeds.map((bed) => (
                  <BedCard
                    key={bed.id}
                    bed={bed}
                    nowMs={nowMs}
                    activeAlert={Boolean(bed.activeAlertLevel)}
                    onStopAlert={handleStopAlert}
                    onRestart={handleRestartBed}
                    onDelete={handleDeleteBed}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="hospital-footer">
        <div className="container footer-inner">
          <span>Student demo, not for clinical use.</span>
        </div>
      </footer>
    </div>
  )
}
