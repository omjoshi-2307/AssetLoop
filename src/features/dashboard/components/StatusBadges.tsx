import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { AssetStatus, AssetWorkflow } from '@/features/dashboard/types'

const WORKFLOW_STYLES: Record<AssetWorkflow, string> = {
  RENT: 'border-blue-200 bg-blue-50 text-blue-700',
  SELL: 'border-slate-300 bg-slate-100 text-navy',
  REUSE: 'border-teal-200 bg-teal-50 text-teal',
}

const STATUS_CONFIG: Record<
  AssetStatus,
  { badgeClass: string; dotClass: string }
> = {
  Available: {
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dotClass: 'bg-success',
  },
  Rented: {
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    dotClass: 'bg-primary',
  },
  Pending: {
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-warning',
  },
  Maintenance: {
    badgeClass: 'border-slate-200 bg-slate-100 text-slate-700',
    dotClass: 'bg-slate-500',
  },
}

/**
 * Semantic workflow pill for RENT, SELL, and REUSE flows.
 */
export function WorkflowBadge({
  workflow,
  className,
}: {
  workflow: AssetWorkflow
  className?: string
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-semibold tracking-wide',
        WORKFLOW_STYLES[workflow],
        className,
      )}
    >
      {workflow}
    </Badge>
  )
}

/**
 * Semantic status pill with Sapphire & Slate indicator dot.
 */
export function AssetStatusBadge({
  status,
  className,
}: {
  status: AssetStatus
  className?: string
}) {
  const config = STATUS_CONFIG[status]
  return (
    <Badge
      variant="outline"
      className={cn('gap-1.5 font-medium', config.badgeClass, className)}
    >
      <span
        className={cn('size-1.5 rounded-full', config.dotClass)}
        aria-hidden="true"
      />
      {status}
    </Badge>
  )
}
