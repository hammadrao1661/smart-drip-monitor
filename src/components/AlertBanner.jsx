export default function AlertBanner({ activeAlerts, onStopAlert, onStopAllAlerts }) {
  if (!activeAlerts || activeAlerts.length === 0) return null

  const hasFinished = activeAlerts.some((alert) => alert.level === 'finished')

  return (
    <div
      className={`alert-banner ${
        hasFinished ? 'alert-banner-finished' : 'alert-banner-warning'
      }`}
      role="alert"
      aria-live="assertive"
    >
      <div className="alert-banner-content">
        <div className="alert-banner-title-row">
          <span className="alert-pulse-dot" aria-hidden="true" />
          <strong>
            {hasFinished ? 'IV Infusion Finished Alert' : '5-Minute Remaining Alert'}
          </strong>
        </div>
        <ul className="alert-banner-list">
          {activeAlerts.map((alert) => (
            <li key={alert.bedId} className="alert-banner-item">
              <span>
                <strong>{alert.bedNumber}</strong> ({alert.fluidName}) —{' '}
                {alert.level === 'finished'
                  ? 'Infusion completed (00:00 left)'
                  : '5 minutes or less remaining'}
              </span>
              {activeAlerts.length > 1 && (
                <button
                  type="button"
                  className="btn btn-stop-inline"
                  onClick={() => onStopAlert(alert.bedId)}
                >
                  Stop
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        className="btn btn-stop-alert"
        onClick={onStopAllAlerts}
      >
        Stop Alert
      </button>
    </div>
  )
}
