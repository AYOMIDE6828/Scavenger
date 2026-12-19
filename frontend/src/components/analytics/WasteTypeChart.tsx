import { PieChart } from 'lucide-react'
import { memo } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

import { DONUT_CHART } from './chartConfig'
import { useWasteTypeDistribution } from './useChartData'

/** Container: owns the card chrome; slice maths comes from useWasteTypeDistribution. */
function WasteTypeChartComponent() {
  const { total, slices } = useWasteTypeDistribution()
  const { size, center, radius, strokeWidth } = DONUT_CHART
  const circumference = 2 * Math.PI * radius

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <PieChart className="h-4 w-4" />
          Waste Type Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            aria-label="Waste type donut chart"
          >
            {slices.map((s) => (
              <circle
                key={s.label}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${s.dash} ${circumference - s.dash}`}
                strokeDashoffset={s.offset}
                transform={`rotate(-90 ${center} ${center})`}
              />
            ))}
            <text
              x={center}
              y={center - 6}
              textAnchor="middle"
              className="fill-foreground text-sm font-bold"
              fontSize="14"
            >
              {total}
            </text>
            <text
              x={center}
              y={center + 12}
              textAnchor="middle"
              className="fill-muted-foreground"
              fontSize="10"
            >
              total
            </text>
          </svg>
          <div className="flex-1 space-y-2">
            {slices.map((d) => (
              <div key={d.label} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                  <span>{d.label}</span>
                </div>
                <span className="font-medium">{d.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Memoize component to prevent re-renders when parent re-renders with same props
export const WasteTypeChart = memo(WasteTypeChartComponent)
