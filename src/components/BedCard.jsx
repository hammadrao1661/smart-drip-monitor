import {
  formatCountdown,
  formatDropsPerMinute,
  getBedMetrics,
} from '../utils/dripMath'
import IVBottleGraphic from './IVBottleGraphic'

export default function BedCard({
  bed,
  nowMs,
  activeAlert,
  onStopAlert,
  onRestart,
  onDelete,
}) {
  const metrics = getBedMetrics(bed, nowMs)
  const countdownText = formatCountdown(metrics.remainingMs)
  const remainingMlText =
    metrics.remainingVolumeMl >= 10
      ? Math.round(metrics.remainingVolumeMl)
      : metrics.remainingVolumeMl.toFixed(1).replace(/\.0$/, '')

  return (
    <article
      className={`bed-card bed-card-${metrics.status} ${
        activeAlert ? 'bed-card-alerting' : ''
      }`}
      aria-label={`Bed ${bed.bedNumber}, ${metrics.statusLabel}`}
    >
      <header className="bed-card-header">
        <div>
          <span className="bed-number-tag">{bed.bedNumber}</span>
          <h3 className="bed-fluid-name">{bed.fluidName}</h3>
        </div>
        <span className={`status-badge status-badge-${metrics.status}`}>
          <span className="status-dot" aria-hidden="true" />
          {metrics.statusLabel}
        </span>
      </header>

      <div className="bed-card-body">
        <IVBottleGraphic
          progressRatio={metrics.progressRatio}
          status={metrics.status}
          dropsPerMin={metrics.dropsPerMin}
          bedNumber={bed.bedNumber}
        />

        <div className="bed-metrics-col">
          <div className="countdown-box">
            <span className="metric-label">Time Remaining</span>
            <div className={`countdown-value countdown-${metrics.status}`}>
              {countdownText}
            </div>
          </div>

          <div className="metric-grid">
            <div className="metric-tile">
              <span className="metric-label">Drip Rate</span>
              <strong className="metric-value">
                {formatDropsPerMinute(metrics.dropsPerMin)} drops/min
              </strong>
            </div>

            <div className="metric-tile">
              <span className="metric-label">Est. Remaining</span>
              <strong className="metric-value">
                {remainingMlText} / {bed.volume} ml
              </strong>
            </div>
          </div>

          <div className="bed-meta-line">
            <span>Duration: {bed.time} min</span>
            <span>Drop factor: {bed.dropFactor} gtt/ml</span>
          </div>
        </div>
      </div>

      <footer className="bed-card-actions">
        {activeAlert && (
          <button
            type="button"
            className="btn btn-stop-alert btn-card-stop"
            onClick={() => onStopAlert(bed.id)}
          >
            Stop Alert
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onRestart(bed.id)}
        >
          Restart
        </button>
        <button
          type="button"
          className="btn btn-danger-outline"
          onClick={() => onDelete(bed.id)}
        >
          Delete
        </button>
      </footer>
    </article>
  )
}
