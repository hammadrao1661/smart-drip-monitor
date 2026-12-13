import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import {
  calculateDropsPerMinute,
  formatCountdown,
  getBedMetrics,
  sortBedsByTimeLeft,
  validateBedInput,
} from './utils/dripMath'
import * as soundAlert from './utils/soundAlert'
import { STORAGE_KEY } from './utils/storage'

describe('dripMath utilities', () => {
  it('calculates drops/min = volume * dropFactor / time', () => {
    expect(calculateDropsPerMinute(500, 20, 100)).toBe(100)
    expect(calculateDropsPerMinute(1000, 15, 300)).toBe(50)
    expect(calculateDropsPerMinute(0, 20, 100)).toBe(0)
  })

  it('validates bed inputs and drop factors (10, 15, 20, 60)', () => {
    const invalid = validateBedInput(
      { bedNumber: '', fluidName: '', volume: '-5', time: '0', dropFactor: 30 },
      [],
    )
    expect(invalid.isValid).toBe(false)
    expect(invalid.errors.bedNumber).toBeTruthy()
    expect(invalid.errors.fluidName).toBeTruthy()
    expect(invalid.errors.volume).toBeTruthy()
    expect(invalid.errors.time).toBeTruthy()
    expect(invalid.errors.dropFactor).toBeTruthy()

    const valid = validateBedInput(
      {
        bedNumber: 'Bed 101',
        fluidName: 'Normal Saline 0.9%',
        volume: '500',
        time: '120',
        dropFactor: 20,
      },
      [],
    )
    expect(valid.isValid).toBe(true)
    expect(valid.parsed).toEqual({
      bedNumber: 'Bed 101',
      fluidName: 'Normal Saline 0.9%',
      volume: 500,
      time: 120,
      dropFactor: 20,
    })

    const duplicate = validateBedInput(
      {
        bedNumber: 'bed 101',
        fluidName: 'D5W',
        volume: '250',
        time: '60',
        dropFactor: 15,
      },
      [{ bedNumber: 'Bed 101' }],
    )
    expect(duplicate.isValid).toBe(false)
    expect(duplicate.errors.bedNumber).toMatch(/already/i)
  })

  it('computes status colors (green > 5m, yellow <= 5m, red = 0) and sorts by time left', () => {
    const now = 1_000_000
    const bedRunning = {
      id: '1',
      bedNumber: 'Bed 1',
      fluidName: 'NS',
      volume: 500,
      time: 10,
      dropFactor: 20,
      durationMs: 600_000,
      startTimeMs: now,
      endTimeMs: now + 600_000,
    }
    const bedWarning = {
      id: '2',
      bedNumber: 'Bed 2',
      fluidName: 'RL',
      volume: 500,
      time: 10,
      dropFactor: 20,
      durationMs: 600_000,
      startTimeMs: now - 360_000,
      endTimeMs: now + 240_000,
    }
    const bedFinished = {
      id: '3',
      bedNumber: 'Bed 3',
      fluidName: 'D5W',
      volume: 500,
      time: 10,
      dropFactor: 20,
      durationMs: 600_000,
      startTimeMs: now - 600_000,
      endTimeMs: now,
    }

    expect(getBedMetrics(bedRunning, now).status).toBe('running')
    expect(getBedMetrics(bedWarning, now).status).toBe('warning')
    expect(getBedMetrics(bedFinished, now).status).toBe('finished')

    const sorted = sortBedsByTimeLeft([bedRunning, bedFinished, bedWarning], now)
    expect(sorted.map((b) => b.id)).toEqual(['3', '2', '1'])
    expect(formatCountdown(240_000)).toBe('04:00')
    expect(formatCountdown(3_661_000)).toBe('01:01:01')
  })
})

describe('Smart Drip Monitor App integration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'))
    vi.spyOn(soundAlert, 'playAlertChime').mockReturnValue(true)
    vi.spyOn(soundAlert, 'unlockAudio').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('adds a bed, validates inputs, triggers 5-min & finish alerts with Stop Alert, restarts, deletes, and persists across refresh', () => {
    const { unmount } = render(<App />)

    expect(screen.getByText('Student demo, not for clinical use.')).toBeInTheDocument()

    // Submit empty form -> shows validation errors
    fireEvent.click(screen.getByRole('button', { name: /start drip monitor/i }))
    expect(screen.getByText(/bed number is required/i)).toBeInTheDocument()
    expect(screen.getByText(/fluid name is required/i)).toBeInTheDocument()

    // Fill valid bed for 10 minutes (500 ml, drop factor 20 => 1000 drops/min)
    fireEvent.change(screen.getByLabelText(/bed number/i), {
      target: { value: 'ICU-1' },
    })
    fireEvent.change(screen.getByLabelText(/fluid name/i), {
      target: { value: 'Normal Saline 0.9%' },
    })
    fireEvent.change(screen.getByLabelText(/volume/i), {
      target: { value: '500' },
    })
    fireEvent.change(screen.getByLabelText(/time/i), {
      target: { value: '10' },
    })
    fireEvent.click(screen.getByRole('button', { name: '20 gtt/ml' }))

    expect(screen.getByText('1000 drops/min')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /start drip monitor/i }))

    expect(screen.getByText('ICU-1')).toBeInTheDocument()
    const runningCard = screen.getByLabelText(/bed icu-1, running/i)
    expect(within(runningCard).getByText('Running')).toBeInTheDocument()
    expect(within(runningCard).getByText('10:00')).toBeInTheDocument()

    // Advance 5 minutes -> enters <= 5 min warning state + sound & visual alert
    act(() => {
      vi.advanceTimersByTime(5 * 60 * 1000)
    })

    const warningCard = screen.getByLabelText(/bed icu-1, 5 min or less/i)
    expect(within(warningCard).getByText('5 min or less')).toBeInTheDocument()
    expect(screen.getByText(/5-minute remaining alert/i)).toBeInTheDocument()
    expect(soundAlert.playAlertChime).toHaveBeenCalledWith('warning')

    // Stop the 5-minute alert
    fireEvent.click(screen.getAllByRole('button', { name: /stop alert/i })[0])
    expect(screen.queryByText(/5-minute remaining alert/i)).not.toBeInTheDocument()

    // Advance 2 more minutes -> simulate page refresh and check countdown stays accurate (3:00 left)
    act(() => {
      vi.advanceTimersByTime(2 * 60 * 1000)
    })
    unmount()

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY))
    expect(saved).toHaveLength(1)

    render(<App />)
    expect(screen.getByText('03:00')).toBeInTheDocument()

    // Advance remaining 3 minutes -> finished alert
    act(() => {
      vi.advanceTimersByTime(3 * 60 * 1000)
    })

    const finishedCard = screen.getByLabelText(/bed icu-1, finished/i)
    expect(within(finishedCard).getByText('Finished')).toBeInTheDocument()
    expect(within(finishedCard).getByText('00:00')).toBeInTheDocument()
    expect(screen.getByText(/iv infusion finished alert/i)).toBeInTheDocument()
    expect(soundAlert.playAlertChime).toHaveBeenCalledWith('finished')

    // Restart resets countdown to 10:00 and clears alert
    fireEvent.click(screen.getByRole('button', { name: /restart/i }))
    const restartedCard = screen.getByLabelText(/bed icu-1, running/i)
    expect(within(restartedCard).getByText('10:00')).toBeInTheDocument()
    expect(within(restartedCard).getByText('Running')).toBeInTheDocument()

    // Delete removes the bed
    fireEvent.click(screen.getByRole('button', { name: /delete/i }))
    expect(screen.getByText(/no active iv drips/i)).toBeInTheDocument()
  })
})
