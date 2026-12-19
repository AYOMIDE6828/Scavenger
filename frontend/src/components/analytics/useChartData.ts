/**
 * Data hooks for the analytics charts (#1942).
 *
 * Each hook owns the dataset and the derived values a chart needs, so the
 * chart containers only render. Datasets are currently static fixtures; when a
 * real source is wired in, only these hooks change.
 */
import { useMemo } from 'react'

import { DONUT_CHART, type MonthlySeriesKey } from './chartConfig'

/* ── Monthly trends ─────────────────────────────────────────── */

export interface MonthlyTrendPoint {
  month: string
  plastic: number
  metal: number
  glass: number
}

export const MONTHLY_TRENDS: MonthlyTrendPoint[] = [
  { month: 'Jan', plastic: 45, metal: 30, glass: 25 },
  { month: 'Feb', plastic: 52, metal: 35, glass: 28 },
  { month: 'Mar', plastic: 61, metal: 42, glass: 33 },
  { month: 'Apr', plastic: 58, metal: 38, glass: 31 },
  { month: 'May', plastic: 67, metal: 45, glass: 36 },
  { month: 'Jun', plastic: 73, metal: 51, glass: 42 }
]

export function useMonthlyTrends(): { data: MonthlyTrendPoint[]; maxValue: number } {
  return useMemo(
    () => ({
      data: MONTHLY_TRENDS,
      maxValue: Math.max(...MONTHLY_TRENDS.flatMap((d) => [d.plastic, d.metal, d.glass]))
    }),
    []
  )
}

/** Value of one series for one month. */
export function monthlyValue(point: MonthlyTrendPoint, key: MonthlySeriesKey): number {
  return point[key]
}

/* ── Recycling rate ─────────────────────────────────────────── */

export interface RecyclingRatePoint {
  month: string
  rate: number
}

export const RECYCLING_RATE: RecyclingRatePoint[] = [
  { month: 'Jan', rate: 72 },
  { month: 'Feb', rate: 75 },
  { month: 'Mar', rate: 78 },
  { month: 'Apr', rate: 76 },
  { month: 'May', rate: 82 },
  { month: 'Jun', rate: 87 }
]

export function useRecyclingRate(): RecyclingRatePoint[] {
  return RECYCLING_RATE
}

/* ── Waste type distribution ────────────────────────────────── */

export interface WasteTypeSlice {
  label: string
  value: number
  color: string
  /** stroke-dasharray length for this slice's arc. */
  dash: number
  /** stroke-dashoffset for this slice's arc. */
  offset: number
}

export const WASTE_TYPE_DATA: Array<{ label: string; value: number; color: string }> = [
  { label: 'Plastic', value: 35, color: '#3b82f6' },
  { label: 'Metal', value: 25, color: '#22c55e' },
  { label: 'Glass', value: 20, color: '#a855f7' },
  { label: 'Paper', value: 12, color: '#f97316' },
  { label: 'E-Waste', value: 8, color: '#ef4444' }
]

export function useWasteTypeDistribution(): { total: number; slices: WasteTypeSlice[] } {
  return useMemo(() => {
    const total = WASTE_TYPE_DATA.reduce((sum, d) => sum + d.value, 0)
    const circumference = 2 * Math.PI * DONUT_CHART.radius

    let cumulative = 0
    const slices = WASTE_TYPE_DATA.map((d) => {
      const offset = circumference * (1 - cumulative / total)
      const dash = (d.value / total) * circumference
      cumulative += d.value
      return { ...d, offset, dash }
    })

    return { total, slices }
  }, [])
}
