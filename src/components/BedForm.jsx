import { useMemo, useState } from 'react'
import {
  DROP_FACTORS,
  calculateDropsPerMinute,
  formatDropsPerMinute,
  validateBedInput,
} from '../utils/dripMath'

const FLUID_PRESETS = [
  'Normal Saline 0.9%',
  "Ringer's Lactate",
  'D5W (Dextrose 5%)',
  '0.45% Half Saline',
]

const INITIAL_FORM = {
  bedNumber: '',
  fluidName: '',
  volume: '',
  time: '',
  dropFactor: 20,
}

export default function BedForm({ existingBeds, onAddBed }) {
  const [values, setValues] = useState(INITIAL_FORM)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)

  const validation = useMemo(
    () => validateBedInput(values, existingBeds),
    [values, existingBeds],
  )

  const previewDropsPerMin = useMemo(() => {
    const vol = Number(values.volume)
    const time = Number(values.time)
    const df = Number(values.dropFactor)
    return calculateDropsPerMinute(vol, df, time)
  }, [values.volume, values.time, values.dropFactor])

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const showError = (field) =>
    (submitted || touched[field]) && validation.errors[field]

  const handleSubmit = (event) => {
    event.preventDefault()
    setSubmitted(true)

    if (!validation.isValid || !validation.parsed) {
      return
    }

    onAddBed(validation.parsed)
    setValues(INITIAL_FORM)
    setTouched({})
    setSubmitted(false)
  }

  return (
    <section className="panel form-panel" aria-labelledby="add-bed-heading">
      <div className="panel-header">
        <div>
          <h2 id="add-bed-heading" className="panel-title">
            Add IV Bed Monitor
          </h2>
          <p className="panel-subtitle">
            Enter patient bed details and infusion parameters to start live tracking.
          </p>
        </div>
      </div>

      <form className="bed-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="field-group">
            <label htmlFor="bed-number" className="field-label">
              Bed Number
            </label>
            <input
              id="bed-number"
              name="bedNumber"
              type="text"
              placeholder="e.g. Bed 101 or ICU-2"
              value={values.bedNumber}
              onChange={(e) => handleChange('bedNumber', e.target.value)}
              onBlur={() => handleBlur('bedNumber')}
              aria-invalid={Boolean(showError('bedNumber'))}
              className={`field-input ${showError('bedNumber') ? 'field-input-error' : ''}`}
            />
            {showError('bedNumber') && (
              <p className="field-error" role="alert">
                {validation.errors.bedNumber}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="fluid-name" className="field-label">
              Fluid Name
            </label>
            <input
              id="fluid-name"
              name="fluidName"
              type="text"
              placeholder="e.g. Normal Saline 0.9%"
              value={values.fluidName}
              onChange={(e) => handleChange('fluidName', e.target.value)}
              onBlur={() => handleBlur('fluidName')}
              aria-invalid={Boolean(showError('fluidName'))}
              className={`field-input ${showError('fluidName') ? 'field-input-error' : ''}`}
            />
            <div className="preset-row" aria-label="Quick fluid presets">
              {FLUID_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`preset-chip ${
                    values.fluidName === preset ? 'preset-chip-active' : ''
                  }`}
                  onClick={() => handleChange('fluidName', preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
            {showError('fluidName') && (
              <p className="field-error" role="alert">
                {validation.errors.fluidName}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="fluid-volume" className="field-label">
              Volume (ml)
            </label>
            <input
              id="fluid-volume"
              name="volume"
              type="number"
              min="1"
              max="10000"
              step="any"
              placeholder="e.g. 500"
              value={values.volume}
              onChange={(e) => handleChange('volume', e.target.value)}
              onBlur={() => handleBlur('volume')}
              aria-invalid={Boolean(showError('volume'))}
              className={`field-input ${showError('volume') ? 'field-input-error' : ''}`}
            />
            {showError('volume') && (
              <p className="field-error" role="alert">
                {validation.errors.volume}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="infusion-time" className="field-label">
              Time (minutes)
            </label>
            <input
              id="infusion-time"
              name="time"
              type="number"
              min="1"
              max="10080"
              step="any"
              placeholder="e.g. 120"
              value={values.time}
              onChange={(e) => handleChange('time', e.target.value)}
              onBlur={() => handleBlur('time')}
              aria-invalid={Boolean(showError('time'))}
              className={`field-input ${showError('time') ? 'field-input-error' : ''}`}
            />
            {showError('time') && (
              <p className="field-error" role="alert">
                {validation.errors.time}
              </p>
            )}
          </div>
        </div>

        <div className="form-bottom-row">
          <div className="field-group drop-factor-group">
            <span className="field-label" id="drop-factor-label">
              Drop Factor (drops/ml)
            </span>
            <div
              className="drop-factor-pills"
              role="group"
              aria-labelledby="drop-factor-label"
            >
              {DROP_FACTORS.map((factor) => {
                const selected = Number(values.dropFactor) === factor
                return (
                  <button
                    key={factor}
                    type="button"
                    aria-pressed={selected}
                    className={`factor-pill ${selected ? 'factor-pill-active' : ''}`}
                    onClick={() => handleChange('dropFactor', factor)}
                  >
                    {factor} gtt/ml
                  </button>
                )
              })}
            </div>
            {showError('dropFactor') && (
              <p className="field-error" role="alert">
                {validation.errors.dropFactor}
              </p>
            )}
          </div>

          <div className="rate-preview-card" aria-live="polite">
            <span className="rate-preview-label">Calculated Drip Rate</span>
            <div className="rate-preview-value">
              {previewDropsPerMin > 0
                ? `${formatDropsPerMinute(previewDropsPerMin)} drops/min`
                : '— drops/min'}
            </div>
            <span className="rate-preview-formula">
              (volume × drop factor ÷ time)
            </span>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-submit">
            + Start Drip Monitor
          </button>
        </div>
      </form>
    </section>
  )
}
