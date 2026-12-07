import { useState } from 'react'
import { ArrowRight, History } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { WorkflowBadge } from '@/features/dashboard/components/StatusBadges'
import type { AssetWorkflow, RecentActivityItem } from '@/features/dashboard/types'
import { cn } from '@/lib/utils'

interface RecentActivityFeedProps {
  items: readonly RecentActivityItem[]
  searchQuery: string
}

type WorkflowFilter = 'ALL' | AssetWorkflow

const TONE_INDICATOR: Record<RecentActivityItem['statusTone'], string> = {
  primary: 'bg-primary',
  teal: 'bg-teal',
  success: 'bg-success',
  warning: 'bg-warning',
}

/**
 * Filterable timeline of recent demo asset lifecycle events across RENT, SELL, and REUSE.
 */
export function RecentActivityFeed({
  items,
  searchQuery,
}: RecentActivityFeedProps) {
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowFilter>('ALL')

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredItems = items.filter((item) => {
    const matchesWorkflow =
      workflowFilter === 'ALL' || item.workflow === workflowFilter
    if (!matchesWorkflow) return false
    if (!normalizedQuery) return true
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.detail.toLowerCase().includes(normalizedQuery) ||
      item.actor.toLowerCase().includes(normalizedQuery) ||
      item.sku.toLowerCase().includes(normalizedQuery)
    )
  })

  return (
    <Card className="flex flex-col border border-border bg-card shadow-xs ring-0">
      <CardHeader className="border-b border-border pb-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold text-foreground">
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest operational events across workflows
            </CardDescription>
          </div>
          <History className="mt-0.5 size-4 text-muted-foreground" aria-hidden="true" />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(['ALL', 'RENT', 'SELL', 'REUSE'] as const).map((filter) => (
            <Button
              key={filter}
              type="button"
              size="xs"
              variant={workflowFilter === filter ? 'default' : 'outline'}
              onClick={() => setWorkflowFilter(filter)}
              className="rounded-md"
            >
              {filter === 'ALL' ? 'All' : filter}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between pt-4">
        {filteredItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching activity
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Clear your search or workflow filter to view recent events.
            </p>
            {workflowFilter !== 'ALL' && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setWorkflowFilter('ALL')}
                className="mt-3"
              >
                Show all workflows
              </Button>
            )}
          </div>
        ) : (
          <ol className="space-y-4">
            {filteredItems.map((item, idx) => (
              <li
                key={item.id}
                className={cn(
                  'relative flex gap-3 pb-4',
                  idx !== filteredItems.length - 1 && 'border-b border-border',
                )}
              >
                <span
                  className={cn(
                    'mt-1.5 size-2.5 shrink-0 rounded-full ring-4 ring-background',
                    TONE_INDICATOR[item.statusTone],
                  )}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <span className="text-[11px] text-muted-foreground">
                      {item.timestamp}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <WorkflowBadge
                      workflow={item.workflow}
                      className="h-4 px-1.5 text-[10px]"
                    />
                    <Badge
                      variant="outline"
                      className="h-4 border-border px-1.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {item.sku}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {item.actor} ·{' '}
                      <span className="font-medium text-foreground">
                        {item.statusLabel}
                      </span>
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
          <span className="text-muted-foreground">
            Showing {filteredItems.length} of {items.length} demo events
          </span>
          <Link
            to="/app/requests"
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Open Requests
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
