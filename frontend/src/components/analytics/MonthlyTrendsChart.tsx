import { BarChart3 } from 'lucide-react'
import { memo } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

import { BAR_CHART_HEIGHT, MONTHLY_SERIES } from './chartConfig'
import { monthlyValue, useMonthlyTrends } from './useChartData'

/** Container: owns the card chrome; data comes from useMonthlyTrends. */
function MonthlyTrendsChartComponent() {
  const { data, maxValue } = useMonthlyTrends()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4" />
          Monthly Trends
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="flex items-end gap-2 h-[120px]"
          role="img"
          aria-label="Monthly waste trends bar chart"
        >
          {data.map((d) => (
            <div key={d.month} className="flex flex-1 flex-col items-center gap-0.5">
              <div className="flex w-full items-end gap-0.5" style={{ height: BAR_CHART_HEIGHT }}>
                {MONTHLY_SERIES.map((series) => {
                  const val = monthlyValue(d, series.key)
                  return (
                    <div
                      key={series.key}
                      className={`flex-1 rounded-t ${series.barClass} transition-all duration-500`}
                      style={{ height: `${(val / maxValue) * BAR_CHART_HEIGHT}px` }}
                      title={`${val}`}
                    />
                  )
                })}
              </div>
              <span className="text-[10px] text-muted-foreground">{d.month}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-4 text-xs">
          {MONTHLY_SERIES.map(({ key, label, barClass }) => (
            <div key={key} className="flex items-center gap-1.5">
              <div className={`h-3 w-3 rounded ${barClass}`} />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// Memoize component to prevent re-renders when parent re-renders with same props
export const MonthlyTrendsChart = memo(MonthlyTrendsChartComponent)
