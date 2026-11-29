import { logTicks, formatHz } from '../lib/format'

export interface Series {
  label: string
  freq: number[]
  values: number[]
  /** Distinguish lines by dash pattern as well as colour (colour-blind safe). */
  dash?: string
  className?: 's1' | 's2' | 's3' | 's4'
}

interface Props {
  series: Series[]
  title: string
  yMin?: number
  yMax?: number
  width?: number
  height?: number
}

const M = { left: 44, right: 12, top: 12, bottom: 28 }

export function FrequencyChart({ series, title, yMin = -15, yMax = 15, width = 720, height = 320 }: Props) {
  const fMin = 20
  const fMax = 20000
  const w = width - M.left - M.right
  const h = height - M.top - M.bottom
  const x = (f: number) => M.left + (Math.log10(f / fMin) / Math.log10(fMax / fMin)) * w
  const y = (db: number) => M.top + (1 - (Math.max(yMin, Math.min(yMax, db)) - yMin) / (yMax - yMin)) * h

  const yTicks: number[] = []
  for (let v = Math.ceil(yMin / 5) * 5; v <= yMax; v += 5) yTicks.push(v)

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
        {yTicks.map((v) => (
          <g key={v}>
            <line className="grid" x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} />
            <text className="tick" x={M.left - 6} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        {logTicks(fMin, fMax).map((f) => (
          <g key={f}>
            <line className="grid" x1={x(f)} x2={x(f)} y1={M.top} y2={M.top + h} />
            <text className="tick" x={x(f)} y={height - 8} textAnchor="middle">{formatHz(f)}</text>
          </g>
        ))}
        <line className="zero" x1={M.left} x2={width - M.right} y1={y(0)} y2={y(0)} />
        {series.map((s) => (
          <polyline
            key={s.label}
            className={`line ${s.className ?? 's1'}`}
            strokeDasharray={s.dash}
            fill="none"
            points={s.freq.map((f, i) => `${x(f).toFixed(1)},${y(s.values[i]).toFixed(1)}`).join(' ')}
          />
        ))}
        <text className="tick" x={12} y={M.top + h / 2} transform={`rotate(-90 12 ${M.top + h / 2})`} textAnchor="middle">dB</text>
      </svg>
      <figcaption className="legend">
        {series.map((s) => (
          <span key={s.label}>
            <svg width="28" height="10" aria-hidden="true">
              <line x1="0" x2="28" y1="5" y2="5" className={`line ${s.className ?? 's1'}`} strokeDasharray={s.dash} />
            </svg>{' '}
            {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
