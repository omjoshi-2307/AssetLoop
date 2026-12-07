import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { WorkflowBadge } from '@/features/dashboard/components/StatusBadges'
import type {
  CategoryUtilization,
  UtilizationPoint,
  UtilizationRange,
} from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

interface AssetUtilizationChartProps {
  seriesByRange: Record<UtilizationRange, readonly UtilizationPoint[]>
  categories: readonly CategoryUtilization[]
}

const RANGE_LABELS: Record<UtilizationRange, string> = {
  '7d': '7D',
  '30d': '30D',
  '90d': '90D',
}

/**
 * Interactive asset utilization visualization pairing period trend bars with category breakdown.
 */
export function AssetUtilizationChart({
  seriesByRange,
  categories,
}: AssetUtilizationChartProps) {
  const [range, setRange] = useState<UtilizationRange>('7d')
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const points = seriesByRange[range]
  const safeIndex =
    selectedIndex !== null && selectedIndex < points.length
      ? selectedIndex
      : points.length - 1
  const focusedPoint = points[safeIndex]
  const combinedUtilization = focusedPoint.activePct + focusedPoint.reusePct

  const avgCombined = Math.round(
    points.reduce((sum, point) => sum + point.activePct + point.reusePct, 0) /
      points.length,
  )

  function handleRangeChange(value: string) {
    if (value === '7d' || value === '30d' || value === '90d') {
      setRange(value)
      setSelectedIndex(null)
    }
  }

  return (
    <Card className="border border-border bg-card shadow-xs ring-0">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="text-base font-semibold text-foreground">
              Asset Utilization &amp; Circular Reuse
            </CardTitle>
            <CardDescription>
              Active rental deployment vs. internal REUSE across 148 demo units
            </CardDescription>
          </div>

          <Tabs value={range} onValueChange={handleRangeChange}>
            <TabsList className="bg-muted">
              {(Object.keys(RANGE_LABELS) as UtilizationRange[]).map((key) => (
                <TabsTrigger key={key} value={key} className="px-3 text-xs">
                  {RANGE_LABELS[key]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {/* Highlighted period summary */}
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-3.5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Selected Period
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {focusedPoint.label}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Total Utilized
            </p>
            <p className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
              {combinedUtilization}%{' '}
              <span className="text-xs font-normal text-muted-foreground">
                (avg {avgCombined}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Active Fleet
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {focusedPoint.activeUnits} / 148 units
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Demo Value Captured
            </p>
            <p className="mt-0.5 text-sm font-semibold text-teal tabular-nums">
              {focusedPoint.recoveredDisplay}
            </p>
          </div>
        </div>

        {/* Stacked Column Chart */}
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-primary" aria-hidden="true" />
                Active Rentals ({focusedPoint.activePct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-teal" aria-hidden="true" />
                REUSE Redeployed ({focusedPoint.reusePct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-xs bg-[#2b2b2b]/[0.08]"
                  aria-hidden="true"
                />
                Idle / Ready ({focusedPoint.idlePct}%)
              </span>
            </div>
            <span className="text-[11px]">Click or hover bar to inspect</span>
          </div>

          <div
            role="list"
            aria-label="Utilization trend bars"
            className="grid h-48 items-end gap-2 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
            }}
          >
            {points.map((point, index) => {
              const isSelected = index === safeIndex
              const totalActive = point.activePct + point.reusePct

              return (
                <button
                  key={point.label}
                  type="button"
                  role="listitem"
                  onClick={() => setSelectedIndex(index)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  aria-label={`${point.label}: ${totalActive}% combined utilization (${point.activePct}% active rental, ${point.reusePct}% reuse)`}
                  className={cn(
                    'group flex h-full flex-col items-center justify-end gap-2 rounded-lg p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                    isSelected ? 'bg-accent/70' : 'hover:bg-muted/60',
                  )}
                >
                  <span
                    className={cn(
                      'text-[11px] font-semibold tabular-nums',
                      isSelected ? 'text-primary' : 'text-muted-foreground',
                    )}
                  >
                    {totalActive}%
                  </span>
                  <div className="flex h-32 w-full max-w-11 flex-col justify-end overflow-hidden rounded-md bg-[#2b2b2b]/[0.08]">
                    <div
                      className="w-full bg-teal transition-all duration-300"
                      style={{ height: `${point.reusePct}%` }}
                    />
                    <div
                      className="w-full bg-primary transition-all duration-300"
                      style={{ height: `${point.activePct}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[11px] font-medium',
                      isSelected ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {point.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wide text-foreground uppercase">
              Utilization by Asset Category
            </h3>
            <span className="text-xs text-muted-foreground">Active / Fleet</span>
          </div>

          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-medium text-foreground">
                      {cat.category}
                    </span>
                    <WorkflowBadge
                      workflow={cat.primaryWorkflow}
                      className="h-4 px-1.5 text-[10px]"
                    />
                  </div>
                  <span className="shrink-0 font-medium text-muted-foreground tabular-nums">
                    {cat.activeUnits}/{cat.totalUnits} ({cat.utilizationPct}%)
                  </span>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[#2b2b2b]/[0.08]">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-300',
                      cat.primaryWorkflow === 'REUSE'
                        ? 'bg-teal'
                        : cat.primaryWorkflow === 'SELL'
                          ? 'bg-navy'
                          : 'bg-primary',
                    )}
                    style={{ width: `${cat.utilizationPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
