/**
 * Shared chart configuration for the analytics charts (#1942).
 *
 * Holds the presentational constants (dimensions, series colours, scales)
 * that were previously duplicated across each chart file. Chart containers
 * import from here; data hooks live in ./useChartData.ts.
 */

/** Height in px of the bar-chart plotting area. */
export const BAR_CHART_HEIGHT = 120

/** Series keys used by the monthly stacked bar chart. */
export type MonthlySeriesKey = 'plastic' | 'metal' | 'glass'

export interface ChartSeries<K extends string = string> {
  key: K
  label: string
  /** Tailwind background class used for bars and legend swatches. */
  barClass: string
}

export const MONTHLY_SERIES: ReadonlyArray<ChartSeries<MonthlySeriesKey>> = [
  { key: 'plastic', label: 'Plastic', barClass: 'bg-blue-500' },
  { key: 'metal', label: 'Metal', barClass: 'bg-green-500' },
  { key: 'glass', label: 'Glass', barClass: 'bg-purple-500' }
]

/** Geometry for the SVG line chart (Recycling Rate). */
export const LINE_CHART = {
  width: 400,
  height: 120,
  padding: 20,
  /** Y-axis domain, in percent. */
  rateDomain: [60, 100] as const,
  /** Horizontal grid line positions, in percent. */
  gridLines: [70, 80, 90] as const
}

/** Geometry for the SVG donut chart (Waste Type Distribution). */
export const DONUT_CHART = {
  size: 160,
  center: 80,
  radius: 60,
  strokeWidth: 28
}

/**
 * Build a linear scale mapping `domain` onto `range`.
 *
 * `createLinearScale([0, 10], [0, 100])(5) === 50`. The range may be inverted
 * (e.g. `[h - pad, pad]` for SVG y-axes).
 */
export function createLinearScale(
  domain: readonly [number, number],
  range: readonly [number, number]
): (value: number) => number {
  const [d0, d1] = domain
  const [r0, r1] = range
  const span = d1 - d0
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0)
}
