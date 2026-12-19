import { render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { createLinearScale, DONUT_CHART, LINE_CHART, MONTHLY_SERIES } from './chartConfig'
import { MonthlyTrendsChart } from './MonthlyTrendsChart'
import { RecyclingRateChart } from './RecyclingRateChart'
import {
  MONTHLY_TRENDS,
  monthlyValue,
  RECYCLING_RATE,
  useMonthlyTrends,
  useRecyclingRate,
  useWasteTypeDistribution,
  WASTE_TYPE_DATA
} from './useChartData'
import { WasteTypeChart } from './WasteTypeChart'

describe('createLinearScale', () => {
  it('maps the domain onto the range linearly', () => {
    const scale = createLinearScale([0, 10], [0, 100])
    expect(scale(0)).toBe(0)
    expect(scale(5)).toBe(50)
    expect(scale(10)).toBe(100)
  })

  it('supports inverted ranges (SVG y-axis)', () => {
    const toY = createLinearScale([60, 100], [100, 0])
    expect(toY(60)).toBe(100)
    expect(toY(100)).toBe(0)
  })
})

describe('useMonthlyTrends', () => {
  it('returns the dataset and the maximum value across all series', () => {
    const { result } = renderHook(() => useMonthlyTrends())
    expect(result.current.data).toBe(MONTHLY_TRENDS)
    // Jun plastic (73) is the largest value in the fixture.
    expect(result.current.maxValue).toBe(73)
  })

  it('reads each series by key', () => {
    const jun = MONTHLY_TRENDS.at(-1)
    if (!jun) throw new Error('MONTHLY_TRENDS fixture is empty.')
    expect(MONTHLY_SERIES.map((s) => monthlyValue(jun, s.key))).toEqual([73, 51, 42])
  })
})

describe('useRecyclingRate', () => {
  it('returns the monthly recycling-rate series', () => {
    const { result } = renderHook(() => useRecyclingRate())
    expect(result.current).toBe(RECYCLING_RATE)
    expect(result.current).toHaveLength(6)
  })
})

describe('useWasteTypeDistribution', () => {
  it('sums to 100 and builds contiguous arcs', () => {
    const { result } = renderHook(() => useWasteTypeDistribution())
    const { total, slices } = result.current
    expect(total).toBe(WASTE_TYPE_DATA.reduce((s, d) => s + d.value, 0))
    expect(total).toBe(100)
    expect(slices).toHaveLength(WASTE_TYPE_DATA.length)

    const circumference = 2 * Math.PI * DONUT_CHART.radius
    const dashSum = slices.reduce((s, sl) => s + sl.dash, 0)
    expect(dashSum).toBeCloseTo(circumference, 6)
    expect(slices[0]?.offset).toBeCloseTo(circumference, 6)
  })
})

describe('chart containers', () => {
  it('MonthlyTrendsChart renders one column per month and a legend per series', () => {
    render(<MonthlyTrendsChart />)
    expect(screen.getByRole('img', { name: 'Monthly waste trends bar chart' })).toBeInTheDocument()
    for (const { label } of MONTHLY_SERIES) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    for (const { month } of MONTHLY_TRENDS) {
      expect(screen.getByText(month)).toBeInTheDocument()
    }
  })

  it('RecyclingRateChart plots one point per month with grid labels', () => {
    const { container } = render(<RecyclingRateChart />)
    expect(screen.getByRole('img', { name: 'Recycling rate line chart' })).toBeInTheDocument()
    expect(container.querySelectorAll('circle')).toHaveLength(RECYCLING_RATE.length)
    for (const y of LINE_CHART.gridLines) {
      expect(screen.getByText(`${y}%`)).toBeInTheDocument()
    }
  })

  it('WasteTypeChart renders one arc per slice and the total', () => {
    const { container } = render(<WasteTypeChart />)
    expect(screen.getByLabelText('Waste type donut chart')).toBeInTheDocument()
    expect(container.querySelectorAll('circle')).toHaveLength(WASTE_TYPE_DATA.length)
    expect(screen.getByText('100')).toBeInTheDocument()
    expect(screen.getByText('E-Waste')).toBeInTheDocument()
  })
})
