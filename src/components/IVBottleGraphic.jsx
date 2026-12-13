import { useId } from 'react'

const STATUS_PALETTE = {
  running: {
    fluidTop: '#34d399',
    fluidBottom: '#059669',
    stroke: '#10b981',
    droplet: '#059669',
    bgTint: '#ecfdf5',
  },
  warning: {
    fluidTop: '#fbbf24',
    fluidBottom: '#d97706',
    stroke: '#f59e0b',
    droplet: '#d97706',
    bgTint: '#fffbeb',
  },
  finished: {
    fluidTop: '#f87171',
    fluidBottom: '#dc2626',
    stroke: '#ef4444',
    droplet: '#dc2626',
    bgTint: '#fef2f2',
  },
}

export default function IVBottleGraphic({
  progressRatio,
  status,
  dropsPerMin,
  bedNumber,
}) {
  const uid = useId().replace(/:/g, '')
  const palette = STATUS_PALETTE[status] ?? STATUS_PALETTE.running

  const clampedRatio = Math.min(1, Math.max(0, progressRatio))
  const chamberTop = 34
  const chamberHeight = 76
  const fillHeight = clampedRatio * chamberHeight
  const fillY = chamberTop + (chamberHeight - fillHeight)

  // Faster visual drip cadence for higher drops/min, bounded for pleasant animation
  const dripDurationSec =
    dropsPerMin > 0 ? Math.max(0.55, Math.min(2.2, 60 / dropsPerMin)) : 1.4

  return (
    <div
      className={`iv-bottle-wrap iv-bottle-${status}`}
      aria-label={`IV bottle for ${bedNumber}, ${Math.round(clampedRatio * 100)}% fluid remaining`}
    >
      <svg
        viewBox="0 0 96 156"
        className="iv-bottle-svg"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`bag-clip-${uid}`}>
            <rect x="20" y="34" width="56" height="76" rx="12" />
          </clipPath>
          <linearGradient id={`fluid-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.fluidTop} stopOpacity="0.92" />
            <stop offset="100%" stopColor={palette.fluidBottom} stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* IV Pole Hook Ring */}
        <path
          d="M48 8a7 7 0 0 1 7 7v4H41v-4a7 7 0 0 1 7-7z"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2.5"
        />

        {/* Bag Top Shoulder */}
        <path
          d="M36 19h24l12 11a6 6 0 0 1 4 5v75a12 12 0 0 1-12 12H32a12 12 0 0 1-12-12V35a6 6 0 0 1 4-5l12-11z"
          fill={palette.bgTint}
          stroke="#cbd5e1"
          strokeWidth="2"
        />

        {/* Liquid Fill inside Bag */}
        <g clipPath={`url(#bag-clip-${uid})`}>
          {fillHeight > 0.5 && (
            <>
              <rect
                x="18"
                y={fillY}
                width="60"
                height={fillHeight + 6}
                fill={`url(#fluid-grad-${uid})`}
                className="iv-fluid-rect"
              />
              {/* Animated surface wave */}
              <path
                d={`M 16 ${fillY} Q 32 ${fillY - 3} 48 ${fillY} T 80 ${fillY} L 80 ${fillY + 8} L 16 ${fillY + 8} Z`}
                fill={palette.fluidTop}
                opacity="0.7"
                className={status !== 'finished' ? 'iv-wave-active' : ''}
              />
            </>
          )}
        </g>

        {/* Bag Outline & Graduation Marks */}
        <rect
          x="20"
          y="34"
          width="56"
          height="76"
          rx="12"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="2.2"
        />
        <line x1="25" y1="53" x2="34" y2="53" stroke="#64748b" strokeWidth="1.4" opacity="0.65" />
        <line x1="25" y1="72" x2="37" y2="72" stroke="#64748b" strokeWidth="1.4" opacity="0.75" />
        <line x1="25" y1="91" x2="34" y2="91" stroke="#64748b" strokeWidth="1.4" opacity="0.65" />

        {/* Drip Chamber Neck & Tube */}
        <rect x="44" y="122" width="8" height="7" rx="1.5" fill="#cbd5e1" />
        <rect
          x="41"
          y="129"
          width="14"
          height="20"
          rx="5"
          fill="#ffffff"
          stroke="#94a3b8"
          strokeWidth="1.8"
        />
        <line x1="48" y1="149" x2="48" y2="156" stroke="#94a3b8" strokeWidth="2.5" />

        {/* Falling Drop Animation inside Drip Chamber */}
        {status !== 'finished' ? (
          <path
            d="M48 131c1.8 2.4 2.7 4 2.7 5.2a2.7 2.7 0 1 1-5.4 0c0-1.2.9-2.8 2.7-5.2z"
            fill={palette.droplet}
            className="iv-droplet-fall"
            style={{ animationDuration: `${dripDurationSec}s` }}
          />
        ) : (
          <circle cx="48" cy="144" r="2.2" fill={palette.droplet} opacity="0.45" />
        )}
      </svg>

      <span className="iv-percent-badge">{Math.round(clampedRatio * 100)}%</span>
    </div>
  )
}
