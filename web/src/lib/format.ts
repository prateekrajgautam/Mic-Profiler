export function formatHz(hz: number): string {
  return hz >= 1000 ? `${trim(hz / 1000)} kHz` : `${trim(hz)} Hz`
}

export function formatDb(db: number, digits = 1): string {
  return `${db > 0 ? '+' : ''}${db.toFixed(digits)} dB`
}

function trim(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '')
}

/** Standard log-axis tick frequencies within [min, max]. */
export function logTicks(min = 20, max = 20000): number[] {
  const all = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
  return all.filter((f) => f >= min && f <= max)
}
